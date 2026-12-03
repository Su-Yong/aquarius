import { execFile } from "node:child_process";
import { existsSync } from "node:fs";
import { mkdir, mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { promisify } from "node:util";

export const pins = {
  c12: "43fe2faef19c9db47379d1045622db932266ac93",
  ufo: "f06c800d0c59f2a4a1b9ba65eb6cb61a84419be6",
} as const;
export type Repo = keyof typeof pins;
const reposDir = resolve(import.meta.dirname, "../.cache/repos");
const exec = promisify(execFile);

export async function nativeCommand(cwd: string, program: string, args: string[]) {
  const start = performance.now();
  const command = [program, ...args].join(" ");
  try {
    const { stdout, stderr } = await exec(program, args, {
      cwd,
      timeout: 300_000,
      maxBuffer: 16 * 1024 * 1024,
      encoding: "utf8",
      env: { ...process.env, CI: "1", NO_COLOR: "1" },
    });
    return {
      command,
      exitCode: 0,
      stdout,
      stderr,
      elapsedMs: Math.round(performance.now() - start),
    };
  } catch (error) {
    const err = error as Error & { code?: unknown; stdout?: string; stderr?: string };
    return {
      command,
      exitCode: typeof err.code === "number" ? err.code : null,
      stdout: err.stdout || "",
      stderr: err.stderr || err.message,
      elapsedMs: Math.round(performance.now() - start),
    };
  }
}
type Step = Awaited<ReturnType<typeof nativeCommand>>;

async function must(cwd: string, program: string, args: string[], steps: Step[]) {
  const result = await nativeCommand(cwd, program, args);
  steps.push(result);
  if (result.exitCode !== 0)
    throw Error(`${result.command} failed (${result.exitCode}). ${result.stderr.slice(-1200)}`);
  return result.stdout;
}

// A nested checkout changes c12's workspace-root detection. Run the baseline and
// the post-format checks in the same layout, outside the Aquarius workspace.
export async function withRepo<T>(
  repo: Repo,
  task: (cwd: string, steps: Step[]) => Promise<T>,
  steps: Step[] = [],
) {
  const cache = join(reposDir, repo);
  await mkdir(reposDir, { recursive: true });
  if (!existsSync(join(cache, ".git"))) {
    await must(
      reposDir,
      "git",
      ["clone", "--no-checkout", "--depth", "1", `https://github.com/unjs/${repo}.git`, cache],
      steps,
    );
  }
  const pin = pins[repo];
  if ((await nativeCommand(cache, "git", ["cat-file", "-e", `${pin}^{commit}`])).exitCode !== 0) {
    await must(cache, "git", ["fetch", "--depth", "1", "origin", pin], steps);
  }
  const cwd = await mkdtemp(join(tmpdir(), `aquarius-oss-${repo}-`));
  try {
    // A no-checkout clone can omit a pinned commit not referenced by a local ref.
    await must(cwd, "git", ["init", "-q"], steps);
    await must(cwd, "git", ["fetch", "-q", "--depth", "1", cache, pin], steps);
    await must(cwd, "git", ["checkout", "--detach", "-q", pin], steps);
    await must(cwd, "pnpm", ["install", "--frozen-lockfile"], steps);
    return await task(cwd, steps);
  } finally {
    await rm(cwd, { recursive: true, force: true });
  }
}

export async function nativeChecks(cwd: string, repo: Repo, steps: Step[]) {
  if (repo === "c12") await must(cwd, "pnpm", ["run", "build"], steps);
  const tsc = await nativeCommand(cwd, "node_modules/.bin/tsc", ["--noEmit"]);
  steps.push(tsc);
  const reporter = ".aquarius-vitest-results.json";
  const vitestStep = await nativeCommand(cwd, "node_modules/.bin/vitest", [
    "run",
    repo === "c12" ? "--coverage" : "--typecheck",
    "--reporter=json",
    `--outputFile=${reporter}`,
  ]);
  steps.push(vitestStep);
  const testReport = existsSync(join(cwd, reporter))
    ? JSON.parse(await readFile(join(cwd, reporter), "utf8"))
    : undefined;
  const vitest = testReport && {
    passed: testReport.numPassedTests as number,
    failed: testReport.numFailedTests as number,
    skipped: (testReport.numPendingTests ?? 0) + (testReport.numTodoTests ?? 0),
    total: testReport.numTotalTests as number,
  };
  return {
    tscPassed: tsc.exitCode === 0,
    vitestPassed:
      vitestStep.exitCode === 0 && !!vitest && vitest.total > 0 && vitest.total === vitest.passed,
    vitest,
    testFailures: testReport?.testResults?.filter(
      (suite: { status: string }) => suite.status === "failed",
    ),
  };
}

export async function sourcePaths(cwd: string) {
  const result = await nativeCommand(cwd, "git", ["ls-files", "-z", "--", "src"]);
  if (result.exitCode !== 0) throw Error(result.stderr);
  return result.stdout.split("\0").filter((path) => path.endsWith(".ts"));
}

export async function probeOss() {
  const entries = await Promise.all(
    (Object.keys(pins) as Repo[]).map(async (repo) => {
      const steps: Step[] = [];
      const base = { repo: `unjs/${repo}`, commit: pins[repo], steps };
      try {
        const result = await withRepo(
          repo,
          async (cwd) => {
            const sourceFiles = await sourcePaths(cwd);
            const checks = await nativeChecks(cwd, repo, steps);
            const passed = sourceFiles.length > 0 && checks.tscPassed && checks.vitestPassed;
            return {
              ...base,
              ...checks,
              passed,
              sourceFiles,
              ...(passed ? {} : { reason: "Original tsc or complete Vitest suite failed" }),
            };
          },
          steps,
        );
        return [repo, result] as const;
      } catch (error) {
        return [repo, { ...base, passed: false, sourceFiles: [], reason: String(error) }] as const;
      }
    }),
  );
  return Object.fromEntries(entries);
}
