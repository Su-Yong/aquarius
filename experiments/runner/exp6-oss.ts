import { readFile, symlink, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { loadConfig } from "@aqtools/core/runtime";
import { runParameters } from "./config.ts";
import type { Evidence, RunContext, Unit } from "./engine.ts";
import {
  nativeChecks,
  nativeCommand,
  pins,
  sourcePaths,
  withRepo,
  type Repo,
} from "./oss-probe.ts";
import { command, experimentRoot, productConfig, runAquarius } from "./product.ts";

const lintRules = [
  "contracts/no-input-mutation",
  "resource/release-on-exit",
  "error/no-failure-as-success",
  "architecture/no-dependency-cycles",
  "architecture/use-public-entry",
  "module/explicit-public-api",
  "function/explicit-input-output",
  "async/await-owned-work",
];
const conditions = ["lint", "format", "extract"] as const;
type Condition = (typeof conditions)[number];
const files = ["src/**/*.ts"];
const requestTimeout = runParameters.largeTimeoutMs;
// The configured timeout applies to each model request. Extraction may issue several waves.
const processTimeout = 6 * requestTimeout;

async function snapshot(cwd: string, paths: string[]) {
  return Object.fromEntries(
    await Promise.all(paths.map(async (path) => [path, await readFile(join(cwd, path), "utf8")])),
  );
}

type Product = Awaited<ReturnType<typeof runAquarius>>;
function ranOnFiles(result: Product, paths: string[]) {
  const output = result.output;
  if (!output || result.code === null || result.code > 1 || output.errors?.length) return false;
  return (
    output.summary?.totalFiles === paths.length &&
    paths.every((path) =>
      output.fileResults?.some((file) => file.path === path && file.status === "completed"),
    )
  );
}

async function runObservation(
  ctx: RunContext,
  repo: Repo,
  condition: Condition,
): Promise<Evidence> {
  const data: Record<string, unknown> = { repo: `unjs/${repo}`, commit: pins[repo] };
  const baseline = ctx.probe.oss?.[repo];
  if (!baseline?.passed || baseline.commit !== pins[repo]) {
    return { status: "blocked", reason: "Pinned upstream type and test baseline required", data };
  }
  const steps: Awaited<ReturnType<typeof nativeCommand>>[] = [];
  data.steps = steps;
  try {
    return await withRepo(
      repo,
      async (cwd): Promise<Evidence> => {
        const paths = await sourcePaths(cwd);
        if (!paths.length || JSON.stringify(paths) !== JSON.stringify(baseline.sourceFiles))
          throw Error("Source inventory differs from pinned baseline");
        data.sourceFiles = paths;
        data.beforeFiles = await snapshot(cwd, paths);
        await symlink(
          join(experimentRoot, "node_modules/@aqtools"),
          join(cwd, "node_modules/@aqtools"),
          "dir",
        );
        const rules =
          condition === "lint"
            ? Object.fromEntries(lintRules.map((id) => [`aquarius/${id}`, "warn"]))
            : {};
        const config = {
          ...productConfig("codex-medium", files, rules, requestTimeout),
          preset: condition === "format" ? ["aquarius/format-recommended"] : [],
        };
        data.config = config;
        if (condition === "extract") {
          const configPath = ".evaluation-extract-input.json";
          const extractedPath = ".evaluation-extracted.json";
          await writeFile(join(cwd, configPath), JSON.stringify(config));
          const args = [
            resolve(experimentRoot, "../packages/aqfmt/dist/cli.mjs"),
            "extract-config",
            "--config",
            configPath,
            "--format",
            "json",
            "--output",
            extractedPath,
            "--max-concurrency",
            String(runParameters.maxConcurrency),
            ...paths,
          ];
          const extraction = await command(cwd, process.execPath, args, processTimeout);
          data.extraction = { ...extraction, args };
          data.schemaValid = false;
          if (extraction.code !== 0)
            throw Error(`extract-config failed (${extraction.code}). ${extraction.stderr}`);
          // Validate the saved file with the same public schema loader used by aqfmt.
          await loadConfig("format", { cwd, configPath: extractedPath });
          data.schemaValid = true;
          const output = JSON.parse(extraction.stdout);
          if (output.report?.sampledCount !== paths.length)
            throw Error("extract-config did not sample the complete src inventory");
          const extracted = JSON.parse(await readFile(join(cwd, extractedPath), "utf8"));
          data.extractedConfig = extracted;
          const check = await runAquarius(
            cwd,
            "format",
            extracted,
            ["--check", ...paths],
            processTimeout,
          );
          data.check = check;
          // A valid empty rule selection intentionally skips all targets and proposes no changes.
          const inactive =
            check.output?.summary?.activeRules === 0 &&
            check.code === 0 &&
            check.output.summary.totalFiles === paths.length &&
            !check.output.errors?.length;
          const checkCompleted = ranOnFiles(check, paths) || inactive;
          data.checkCompleted = checkCompleted;
          if (!checkCompleted)
            throw Error(`Extracted configuration --check incomplete (${check.code})`);
          data.checkProposedFiles = check.output?.wouldChangeFiles ?? [];
        } else {
          const product = await runAquarius(cwd, condition, config, paths, processTimeout);
          data.product = product;
          const completed = ranOnFiles(product, paths);
          const expectedRules = condition === "format" ? 21 : lintRules.length;
          if (condition === "lint") {
            if (Array.isArray(product.output?.diagnostics))
              data.diagnostics = product.output.diagnostics;
          } else {
            const afterFiles = await snapshot(cwd, paths);
            data.afterFiles = afterFiles;
            const diff = await nativeCommand(cwd, "git", [
              "diff",
              "--no-color",
              "HEAD",
              "--",
              "src",
            ]);
            const counts = await nativeCommand(cwd, "git", [
              "diff",
              "--numstat",
              "HEAD",
              "--",
              "src",
            ]);
            if (diff.exitCode !== 0 || counts.exitCode !== 0)
              throw Error("Unable to inspect changed source files");
            const rows = counts.stdout
              .trimEnd()
              .split("\n")
              .filter(Boolean)
              .map((line) => line.split("\t"));
            data.diff = diff.stdout;
            data.changedFiles = rows.map((row) => row[2]);
            data.addedLines = rows.reduce((sum, row) => sum + Number(row[0]), 0);
            data.deletedLines = rows.reduce((sum, row) => sum + Number(row[1]), 0);
            if (completed || rows.length) Object.assign(data, await nativeChecks(cwd, repo, steps));
          }
          if (product.output?.summary?.activeRules !== expectedRules || !completed) {
            throw Error(
              `Incomplete ${condition} observation. Expected ${expectedRules} rules and ${paths.length} completed files. See product output.`,
            );
          }
        }
        return { status: "ok", data };
      },
      steps,
    );
  } catch (error) {
    return { status: "failed", reason: String(error), data };
  }
}

export function units(ctx: RunContext): Unit[] {
  return (Object.keys(pins) as Repo[]).flatMap((repo) =>
    conditions.map((condition) => ({
      id: `e6-${repo}-${condition}`,
      exp: 6,
      caseId: repo,
      condition,
      round: 1,
      profile: "codex-medium",
      run: () => runObservation(ctx, repo, condition),
    })),
  );
}
