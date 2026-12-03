import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { aquariusRules } from "@aqtools/rules";

import { runParameters, type Profile } from "./config.ts";
import { experimentsDir, type Evidence, type RunContext, type Unit } from "./engine.ts";
import { generateScalingRepo, scalingSizes, type ScalingSize } from "./generate-scaling-repo.ts";
import {
  command,
  executeCase,
  productConfig,
  readCases,
  runAquarius,
  withProject,
} from "./product.ts";
import { staticCommand } from "./static-gate.ts";

const sampleIds = ["lint-01", "lint-09", "lint-12", "fmt-01", "fmt-03", "fmt-04"];
const profiles: Profile[] = ["codex-low", "codex-medium", "agy-low"];
const staticTools = ["oxlint", "eslint", "biome", "oxfmt", "prettier"] as const;
type StaticTool = (typeof staticTools)[number];
type Tool = StaticTool | "aqlint" | "aqfmt";
type Axis = "axisA" | "axisB" | "stress";

function rotate<T>(items: readonly T[], round: number) {
  const offset = (round - 1) % items.length;
  return [...items.slice(offset), ...items.slice(0, offset)];
}

function ruleSettings() {
  const plugin = aquariusRules;
  const fmtRules = plugin.presets?.["format-recommended"] ?? {};
  const fileRules = new Set(
    plugin.formatRules
      ?.filter((rule) => rule.scope === "file")
      .map((rule) => `aquarius/${rule.id}`),
  );
  if (
    Object.keys(fmtRules).length !== 21 ||
    !Object.keys(fmtRules).every((id) => fileRules.has(id))
  ) {
    throw new Error("The scaling protocol requires 21 file-scoped format-recommended rules.");
  }

  const lintRules = plugin.lintRules ?? [];
  if (lintRules.length !== 377 || lintRules.some((rule) => rule.scope === "file")) {
    throw new Error("The scaling protocol requires the 377 module/project rule catalog.");
  }
  const lintSettings = Object.fromEntries(
    lintRules.map(({ id }) => {
      const key = `aquarius/${id}`;
      return [key, plugin.presets?.all?.[key] ?? "warn"];
    }),
  );
  // This rule requires a concrete dependency policy, including in the all-rules run.
  lintSettings["aquarius/architecture/enforce-layer-direction"] = [
    "warn",
    {
      layers: {
        foundation: ["src/stage-00.ts"],
        stages: ["src/stage-0[1-9].ts", "src/stage-[1-9]*.ts"],
      },
      allowedDependencies: { foundation: [], stages: ["foundation", "stages"] },
    },
  ];
  return { aqlint: Object.entries(lintSettings), aqfmt: Object.entries(fmtRules) };
}

type RuleSettings = ReturnType<typeof ruleSettings>;
type Sample = Awaited<ReturnType<typeof readCases>>[number];
type Diagnostic = {
  rules: { rule: string; severity: string }[];
  locations: { path: string; line: number; column: number }[];
};

async function repeatSample(sample: Sample, profile: Profile): Promise<Evidence> {
  const evidence = await executeCase(sample, profile);
  const data = { ...evidence.data, kind: sample.kind };
  if (evidence.status !== "ok") return { ...evidence, data };

  const output = evidence.data.output as { diagnostics: Diagnostic[] };
  const files = evidence.data.afterFiles as Record<string, string>;
  const signatures =
    sample.kind === "lint"
      ? output.diagnostics.flatMap((diagnostic) =>
          diagnostic.rules.flatMap(({ rule, severity }) =>
            diagnostic.locations.map(({ path, line, column }) =>
              JSON.stringify([rule, severity, path, line, column]),
            ),
          ),
        )
      : Object.keys(files).map((path) => JSON.stringify([path, files[path]]));
  const key = createHash("sha256")
    .update(JSON.stringify([...new Set(signatures)].sort()))
    .digest("hex");
  return { ...evidence, data: { ...data, consistencyKey: key } };
}

function inputCheck(size: ScalingSize): Unit {
  return {
    id: `e3-input-${size}`,
    exp: 3,
    caseId: `${size}f`,
    condition: "input-check",
    round: 1,
    run: () =>
      withProject(undefined, async (cwd) => {
        const input = await generateScalingRepo(cwd, size);
        const tsc = join(experimentsDir, "node_modules/.bin/tsc");
        const result = await command(cwd, tsc, ["--noEmit", "-p", "tsconfig.json"]);
        return {
          status: result.code === 0 ? "ok" : "failed",
          ...(result.code === 0
            ? {}
            : { reason: "Generated scaling project failed type checking." }),
          data: { ...input, fileCount: size, tsc: result },
        };
      }),
  };
}

interface ProductOutput {
  summary: { totalFiles: number; activeRules: number };
  fileResults: { path: string; status: string }[];
  errors: { code: string; message: string; ruleIds: string[] }[];
}

function incompleteRuleCount(output: ProductOutput | null, ok: boolean) {
  if (ok) return 0;
  if (!output?.errors?.length) return null;
  // A project-wide failure does not identify unfinished individual rule reviews.
  const incomplete = output.errors.filter((error) => error.code === "INCOMPLETE_AI_RESPONSE");
  if (!incomplete.length || output.errors.some((error) => !error.ruleIds.length)) return null;
  return new Set(incomplete.flatMap((error) => error.ruleIds)).size;
}

async function measureScale(
  ctx: RunContext,
  settings: RuleSettings,
  size: ScalingSize,
  tool: Tool,
  count: number,
): Promise<Evidence> {
  const check = await ctx.read(`e3-input-${size}`);
  if (check?.status !== "ok")
    return { status: "blocked", reason: "Scaling input has not passed tsc.", data: {} };

  return withProject(undefined, async (cwd) => {
    const input = await generateScalingRepo(cwd, size);
    if (check.data.sourceDigest !== input.sourceDigest)
      throw new Error("Generated input digest differs from the checked input.");
    const details = { tool, fileCount: size, ruleCount: count, ...input };

    if (tool !== "aqlint" && tool !== "aqfmt") {
      const { bin, args } = staticCommand(tool === "biome" ? "biome-lint" : tool, cwd, input.files);
      const result = await command(cwd, bin, args);
      return {
        status: result.code === 0 ? "ok" : "failed",
        ...(result.code === 0 ? {} : { reason: `${tool} exited with ${result.code}.` }),
        data: { ...details, args, ...result },
      };
    }

    const rules = Object.fromEntries(settings[tool].slice(0, count));
    const timeoutMs =
      (tool === "aqlint" && size === 32) || count === 377
        ? runParameters.largeTimeoutMs
        : runParameters.timeoutMs;
    const config = productConfig("codex-medium", ["src/**/*.ts"], rules, timeoutMs);
    const baseline = await command(cwd, "git", ["add", "--", "src"]);
    if (baseline.code !== 0) throw new Error(baseline.stderr);
    const snapshot = async () =>
      Object.fromEntries(
        await Promise.all(
          input.files.map(async (file) => [file, await readFile(join(cwd, file), "utf8")]),
        ),
      );
    const beforeFiles = await snapshot();
    const kind = tool === "aqlint" ? "lint" : "format";
    // aqfmt may retry a group once, then repair each file in that group.
    const { fileBatchSize, maxConcurrency } = runParameters;
    const waves = Math.ceil(size / (fileBatchSize * maxConcurrency));
    const requestBudget = kind === "lint" ? 1 : waves * (2 + Math.min(size, fileBatchSize));
    const processTimeoutMs = requestBudget * timeoutMs + 30_000;
    const result = await runAquarius(cwd, kind, config, [], processTimeoutMs);
    const output = result.output as ProductOutput | null;
    const normalExit = result.code === 0 || (tool === "aqlint" && result.code === 1);
    const ok =
      normalExit &&
      !result.timedOut &&
      output?.summary?.totalFiles === size &&
      output.summary.activeRules === count &&
      output.errors.length === 0 &&
      output.fileResults.length === size &&
      output.fileResults.every((file) => file.status === "completed" || file.status === "skipped");
    const diff = await command(cwd, "git", ["diff", "--", "src"]);
    if (diff.code !== 0) throw new Error(diff.stderr);
    return {
      status: ok ? "ok" : "failed",
      ...(ok
        ? {}
        : {
            reason:
              output?.errors?.[0]?.message ??
              (result.stderr || "The run did not account for the expected files and rules."),
          }),
      data: {
        ...details,
        config,
        processTimeoutMs,
        code: result.code,
        elapsedMs: result.elapsedMs,
        timedOut: result.timedOut,
        output,
        stderr: result.stderr,
        ...(output ? {} : { stdout: result.stdout }),
        unknownCount: incompleteRuleCount(output, ok),
        unknownDefinition:
          "Distinct unfinished rule IDs in INCOMPLETE_AI_RESPONSE. Null when the failure does not identify the rules.",
        beforeFiles,
        afterFiles: await snapshot(),
        diff: diff.stdout,
      },
    };
  });
}

export async function units(ctx: RunContext): Promise<Unit[]> {
  const cases = await readCases();
  const samples = sampleIds.map((id) => {
    const match = cases.find((c) => c.caseId === id);
    if (!match) throw new Error(`Missing representative case ${id}`);
    return match;
  });
  const settings = ruleSettings();
  const result: Unit[] = scalingSizes.map(inputCheck);
  for (let round = 1; round <= 5; round++) {
    for (const sample of samples) {
      for (const profile of rotate(profiles, round)) {
        result.push({
          id: `e3-rep-${sample.caseId}-${profile}-${round}`,
          exp: 3,
          caseId: sample.caseId,
          condition: "representative",
          profile,
          round,
          cooldown: true,
          run: () => repeatSample(sample, profile),
        });
      }
    }
  }

  function add(axis: Axis, size: ScalingSize, tool: Tool, count: number, round: number) {
    const ai = tool === "aqfmt" || tool === "aqlint";
    result.push({
      id: `e3-${axis}-${size}-${tool}-${count}-${round}`,
      exp: 3,
      caseId: `${size}f-${tool}-${count}r`,
      condition: axis,
      round,
      ...(ai ? { profile: "codex-medium", cooldown: true } : {}),
      run: () => measureScale(ctx, settings, size, tool, count),
    });
  }
  const axisATools: Tool[] = ["aqfmt", "aqlint", ...staticTools];
  const axisB: [Tool, number][] = [
    ["aqfmt", 1],
    ["aqlint", 1],
    ["aqfmt", 10],
    ["aqlint", 10],
    ["aqfmt", 21],
    ["aqlint", 50],
  ];
  for (let round = 1; round <= 3; round++) {
    for (const size of rotate([3, 12, 32] as const, round)) {
      for (const tool of rotate(axisATools, round)) {
        const count = tool === "aqfmt" ? 4 : tool === "aqlint" ? 5 : 0;
        if (size !== 32 || round <= 2 || count === 0) add("axisA", size, tool, count, round);
      }
    }
    for (const [tool, count] of rotate(axisB, round)) add("axisB", 8, tool, count, round);
  }
  add("stress", 8, "aqlint", 377, 1);
  return result;
}
