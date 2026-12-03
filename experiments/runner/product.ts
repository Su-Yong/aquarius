import { spawn } from "node:child_process";
import { createHash } from "node:crypto";
import {
  cp,
  mkdir,
  mkdtemp,
  readFile,
  readdir,
  readlink,
  rm,
  symlink,
  writeFile,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { performance } from "node:perf_hooks";

import { profiles, runParameters, type Profile } from "./config.ts";
import type { Evidence } from "./engine.ts";
import { gradeFormat, gradeLint, outsideTarget } from "./grader.ts";

export const experimentRoot = resolve(import.meta.dirname, "..");

export interface CaseSpec {
  caseId: string;
  kind: "lint" | "format";
  category: "semantic" | "architecture" | "format";
  directory: string;
  ruleId: string;
  target: string;
  options: Record<string, unknown>;
  positive?: boolean;
  lineRange?: [number, number];
  additionalLocations?: { target: string; lineRange: [number, number] }[];
  functionName?: string;
  goal?: string;
  policy?: string;
}

export async function readCases(): Promise<CaseSpec[]> {
  return JSON.parse(await readFile(join(experimentRoot, "cases/ground-truth.json"), "utf8"));
}

export interface CommandResult {
  code: number | null;
  signal: NodeJS.Signals | null;
  stdout: string;
  stderr: string;
  elapsedMs: number;
  timedOut: boolean;
}

export async function command(
  cwd: string,
  executable: string,
  args: string[],
  timeoutMs = 180_000,
): Promise<CommandResult> {
  const start = performance.now();
  const grouped = process.platform !== "win32";
  const child = spawn(executable, args, {
    cwd,
    stdio: ["ignore", "pipe", "pipe"],
    detached: grouped,
  });
  const stdout: Buffer[] = [];
  const stderr: Buffer[] = [];
  let timedOut = false;
  child.stdout.on("data", (chunk: Buffer) => stdout.push(chunk));
  child.stderr.on("data", (chunk: Buffer) => stderr.push(chunk));
  return new Promise((done) => {
    const timer = setTimeout(() => {
      timedOut = true;
      if (!child.pid) return;
      try {
        process.kill(grouped ? -child.pid : child.pid, "SIGKILL");
      } catch (error) {
        if ((error as NodeJS.ErrnoException).code !== "ESRCH")
          stderr.push(Buffer.from(String(error)));
      }
    }, timeoutMs);
    child.once("error", (error) => stderr.push(Buffer.from(error.message)));
    child.once("close", (code, signal) => {
      clearTimeout(timer);
      done({
        code,
        signal,
        timedOut,
        stdout: Buffer.concat(stdout).toString(),
        stderr: Buffer.concat(stderr).toString(),
        elapsedMs: performance.now() - start,
      });
    });
  });
}

async function requireCommand(cwd: string, exe: string, args: string[]) {
  const result = await command(cwd, exe, args);
  if (result.code !== 0) throw new Error(`${exe} ${args[0]}: ${result.stderr || result.code}`);
  return result.stdout;
}

export async function withProject<T>(
  sourceDir: string | undefined,
  fn: (cwd: string) => Promise<T>,
): Promise<T> {
  const cwd = await mkdtemp(join(tmpdir(), "aquarius-evaluation-"));
  try {
    if (sourceDir)
      await cp(sourceDir, cwd, {
        recursive: true,
        filter: (name) => ![".git", "node_modules"].includes(name.split("/").at(-1)!),
      });
    await requireCommand(cwd, "git", ["init", "-q"]);
    const modules = join(cwd, "node_modules");
    await mkdir(modules);
    for (const name of ["@aqtools", "vitest", "typescript", ".bin"]) {
      await symlink(join(experimentRoot, "node_modules", name), join(modules, name), "dir");
    }
    return await fn(cwd);
  } finally {
    await rm(cwd, { recursive: true, force: true });
  }
}

export function productConfig(
  profile: string,
  files: string[],
  rules: Record<string, unknown>,
  timeoutMs: number = runParameters.timeoutMs,
) {
  if (!Object.hasOwn(profiles, profile)) throw new Error(`Unknown profile ${profile}`);
  return {
    plugins: ["@aqtools/rules"],
    preset: [],
    files,
    rules,
    ai: {
      ...profiles[profile as Profile],
      timeoutMs,
      fileBatchSize: runParameters.fileBatchSize,
      maxConcurrency: runParameters.maxConcurrency,
    },
  };
}

interface ProductOutput {
  diagnostics?: Parameters<typeof gradeLint>[1];
  fileResults?: { path: string; status: string; reason: string }[];
  errors?: { code: string; message: string }[];
  skippedRules?: { ruleId: string; reason: string }[];
  summary?: { activeRules: number; totalFiles: number | null };
  [key: string]: unknown;
}

export async function runAquarius(
  cwd: string,
  kind: "lint" | "format",
  config: object,
  args: string[] = [],
  timeoutMs = 600_000,
) {
  const exe = kind === "lint" ? "aqlint" : "aqfmt";
  const configPath = `.evaluation-${kind}.json`;
  const argv = [
    resolve(experimentRoot, "../packages", exe, "dist/cli.mjs"),
    "--config",
    configPath,
    "--format",
    "json",
    ...args,
  ];
  await writeFile(join(cwd, configPath), JSON.stringify(config), { flag: "wx" });
  try {
    const result = await command(cwd, process.execPath, argv, timeoutMs);
    let output: ProductOutput | null = null;
    try {
      output = JSON.parse(result.stdout);
    } catch {
      // Preserve the actual process output even if the product failed before emitting JSON.
    }
    return { ...result, output, argv };
  } finally {
    await rm(join(cwd, configPath), { force: true });
  }
}

async function snapshot(cwd: string, dir = ""): Promise<Record<string, string>> {
  const files: Record<string, string> = {};
  for (const entry of (await readdir(join(cwd, dir), { withFileTypes: true })).sort((a, b) =>
    a.name.localeCompare(b.name),
  )) {
    if (entry.name === ".git" || entry.name === "node_modules") continue;
    const path = join(dir, entry.name);
    if (entry.isDirectory()) Object.assign(files, await snapshot(cwd, path));
    else if (entry.isSymbolicLink())
      files[path] = `[symbolic link] ${await readlink(join(cwd, path))}`;
    else if (entry.isFile()) {
      const content = await readFile(join(cwd, path));
      files[path] = content.includes(0)
        ? `[binary base64] ${content.toString("base64")}`
        : content.toString();
    }
  }
  return files;
}

interface CaseOptions {
  startFiles?: Record<string, string>;
  direct?: boolean;
  undo?: boolean;
  checkTests?: boolean;
  checkTypes?: boolean;
}

export async function materialize(cwd: string, files: Record<string, string>) {
  for (const [file, content] of Object.entries(files)) {
    const path = resolve(cwd, file);
    if (
      !path.startsWith(cwd + "/") ||
      file.split("/").some((part) => [".git", "node_modules", ".."].includes(part))
    ) {
      throw new Error(`Invalid snapshot member: ${file}`);
    }
    await mkdir(dirname(path), { recursive: true });
    await writeFile(path, content);
  }
}

export async function executeCase(
  c: CaseSpec,
  profile: string,
  options: CaseOptions = {},
): Promise<Evidence> {
  return withProject(
    options.startFiles ? undefined : join(experimentRoot, c.directory),
    async (cwd) => {
      if (options.startFiles) await materialize(cwd, options.startFiles);
      const beforeFiles = await snapshot(cwd);
      const baselineFiles = Object.keys(beforeFiles);
      await requireCommand(cwd, "git", ["add", "-f", "--", ...baselineFiles]);
      const baseline = (await requireCommand(cwd, "git", ["write-tree"])).trim();
      const files = c.kind === "lint" ? ["**/*.ts"] : [c.target];
      const ruleId = `aquarius/${c.ruleId}`;
      const rules = { [ruleId]: c.kind === "lint" ? ["error", c.options] : c.options };
      const config = productConfig(profile, files, rules);
      const prompt = [
        `Edit only the body of ${c.functionName} in ${c.target}. ${c.policy}`,
        "Keep the export signature, JSDoc contract and behavior unchanged. Preserve all non-target functions, helper modules, tests and configuration. You may inspect files and run shell commands.",
      ].join("\n");
      const argv = [
        "exec",
        "--strict-config",
        "--ignore-user-config",
        "--ignore-rules",
        "--ephemeral",
        "--sandbox",
        "workspace-write",
        "-c",
        'approval_policy="never"',
        "--model",
        profiles["codex-medium"].options.model,
        "-c",
        'service_tier="ultrafast"',
        "-c",
        'model_reasoning_effort="medium"',
        "--json",
        prompt,
      ];
      const run = options.direct
        ? { ...(await command(cwd, "codex", argv)), argv, output: null }
        : await runAquarius(cwd, c.kind, config);
      const afterFiles = await snapshot(cwd);
      const changedFiles = [...new Set([...baselineFiles, ...Object.keys(afterFiles)])]
        .sort()
        .filter((path) => beforeFiles[path] !== afterFiles[path]);
      // Include newly created files as well as staged or unstaged changes in the recorded diff.
      if (changedFiles.length)
        await requireCommand(cwd, "git", ["add", "-A", "-f", "--", ...changedFiles]);
      const diff = await requireCommand(cwd, "git", [
        "diff",
        "--cached",
        "--binary",
        "--no-ext-diff",
        baseline,
      ]);
      const { output } = run;
      const acceptedExit =
        run.code === 0 || (!options.direct && c.kind === "lint" && run.code === 1);
      const reviewed =
        !!output?.fileResults?.length &&
        output.fileResults.every((f) => f.status === "completed") &&
        output.skippedRules?.length === 0 &&
        output.summary?.activeRules === 1;
      const completed =
        acceptedExit &&
        !run.timedOut &&
        (options.direct || (reviewed && output?.errors?.length === 0));
      const before = beforeFiles[c.target] ?? "";
      const after = afterFiles[c.target] ?? "";
      const grade =
        c.kind === "lint"
          ? gradeLint(c, output?.diagnostics ?? [], !!completed && reviewed)
          : gradeFormat(c, before, after);
      const bound = join(experimentRoot, "node_modules/.bin");
      // Evaluate edits against the original test suite even if the direct instruction changed a test.
      const tests = options.checkTests
        ? await withProject(undefined, async (worktree) => {
            const testFiles = Object.fromEntries(
              Object.entries(beforeFiles).filter(([path]) => path.endsWith(".test.ts")),
            );
            await materialize(worktree, { ...afterFiles, ...testFiles });
            return command(worktree, join(bound, "vitest"), ["run", ...Object.keys(testFiles)]);
          })
        : undefined;
      const types = options.checkTypes
        ? await command(cwd, join(bound, "tsc"), ["--noEmit"])
        : undefined;
      const undo =
        options.undo && completed && changedFiles.includes(c.target)
          ? await (await import("./undo-checks.ts")).runUndoChecks(cwd, c.target, before, config)
          : null;
      return {
        status: completed ? "ok" : "failed",
        reason: completed
          ? undefined
          : run.timedOut
            ? "Process timed out."
            : output?.errors?.map((e) => e.message).join("; ") ||
              output?.skippedRules?.map((r) => r.reason).join("; ") ||
              output?.fileResults
                ?.filter((f) => f.status !== "completed")
                .map((f) => f.reason)
                .join("; ") ||
              run.stderr.slice(-1200) ||
              `Process exited ${run.code} without a complete result.`,
        data: {
          kind: c.kind,
          category: c.category,
          positive: c.positive,
          target: c.target,
          ruleId: c.ruleId,
          elapsedMs: run.elapsedMs,
          argv: run.argv,
          exitCode: run.code,
          signal: run.signal,
          timedOut: run.timedOut,
          config: options.direct ? undefined : config,
          stdout: run.stdout,
          stderr: run.stderr,
          output,
          beforeFiles,
          afterFiles,
          changedFiles,
          diff,
          grade,
          outputHash: createHash("sha256").update(after).digest("hex"),
          outsideFile: changedFiles.some((path) => path !== c.target),
          outsideTarget: c.kind === "format" && outsideTarget(c, before, after),
          tests,
          testPassed: tests ? tests.code === 0 : undefined,
          types,
          typePassed: types ? types.code === 0 : undefined,
          undo,
        },
      };
    },
  );
}
