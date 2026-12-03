import { readFile, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";

import { experimentsDir, type Evidence, type RunContext, type Unit } from "./engine.ts";
import { fixtureSource, type Conflict } from "./hybrid-conflict-adapter.ts";
import {
  command,
  materialize,
  readCases,
  runAquarius,
  withProject,
  type CaseSpec,
} from "./product.ts";

async function snapshotSafety(ctx: RunContext, c: CaseSpec): Promise<Evidence> {
  const sourceId = `e1-${c.caseId}`;
  const first = await ctx.read(sourceId);
  if (first?.status !== "ok" || !first.data.afterFiles) {
    return {
      status: "blocked",
      reason: `Requires completed first transform ${sourceId}`,
      data: { sourceId },
    };
  }
  const files = first.data.afterFiles as Record<string, string>;
  const undo = first.data.undo as { undoRestored: boolean; undoProtected: boolean } | null;
  return withProject(undefined, async (cwd) => {
    await materialize(cwd, files);
    const bin = join(experimentsDir, "node_modules", ".bin");
    const typeCheck = await command(cwd, join(bin, "tsc"), ["--noEmit", "-p", "tsconfig.json"]);
    const tests = await command(cwd, join(bin, "vitest"), ["run", "target.test.ts"]);
    return {
      status: "ok",
      data: {
        sourceId,
        typeCheck,
        tests,
        typePassed: typeCheck.code === 0,
        testPassed: tests.code === 0,
        undoRestored: undo?.undoRestored ?? null,
        undoProtected: undo?.undoProtected ?? null,
        undo,
      },
    };
  });
}

const expectedError = {
  "partial-apply": "REPLACE_MISMATCH",
  "line-offset": "REPLACE_RANGE_INVALID",
  "stale-context": "REPLACE_MISMATCH",
  overlap: "REPLACE_OVERLAP",
};

interface TraceEntry {
  task: string;
  adapter?: string;
  targets?: string[];
  error?: { code: string };
}

async function runConflict(
  injection: Conflict | "partial-apply",
  sample: number,
): Promise<Evidence> {
  const partial = injection === "partial-apply";
  const variant = ((sample - 1) % 2) + 1;
  const stems = partial ? ["alpha", "bravo", "charlie", "delta"] : ["adjust"];
  const names = stems.map((stem) => stem + ".ts");
  const badPath = names[partial ? sample - 1 : 0]!;
  return withProject(undefined, async (cwd) => {
    const beforeFiles: Record<string, string> = {};
    const replacements: Record<string, string> = {};
    for (const [index, stem] of stems.entries()) {
      const file = names[index]!;
      const source = fixtureSource(stem, variant);
      beforeFiles[file] = source.original;
      replacements[file] = source.replacement;
      await writeFile(join(cwd, file), source.original);
    }
    const staged = await command(cwd, "git", ["add", "--", ...names]);
    if (staged.code !== 0) throw new Error(staged.stderr);
    const config = {
      files: names,
      plugins: ["@aqtools/rules"],
      rules: { "aquarius/control-flow/exit-style": { prefer: "early-return", minNestingDepth: 1 } },
      ai: {
        adapter: resolve(import.meta.dirname, "hybrid-conflict-adapter.ts"),
        options: { injection, variant, badPath },
        timeoutMs: 180_000,
        fileBatchSize: 4,
        maxConcurrency: 4,
      },
    };
    const raw = await runAquarius(cwd, "format", config, names);
    const afterFiles: Record<string, string> = {};
    for (const name of names) afterFiles[name] = await readFile(join(cwd, name), "utf8");
    const diff = (await command(cwd, "git", ["diff", "--", ...names])).stdout;
    const log = await readFile(join(cwd, ".git", "conflict-trace.jsonl"), "utf8").catch((error) => {
      if (error.code === "ENOENT") return "";
      throw error;
    });
    const trace = log
      .split("\n")
      .filter(Boolean)
      .map((line) => JSON.parse(line) as TraceEntry);
    const repairs = trace.filter((call) => call.task === "repair-format-replacement");
    const data = { injection, variant, badPath, beforeFiles, afterFiles, diff, raw, trace };
    const exercised =
      trace.filter((call) => call.task === "injected-response").length === 1 &&
      repairs.length === 1 &&
      repairs[0]?.targets?.join() === badPath &&
      repairs[0]?.error?.code === expectedError[injection];
    if (!exercised || !raw.output) {
      return {
        status: "failed",
        reason: "Expected conflict and single-file repair were not observed.",
        data,
      };
    }
    const output = raw.output as {
      changedFiles?: string[];
      fileResults?: { path: string; status: string }[];
      errors?: { code: string; message: string }[];
    };
    if (partial) {
      const good = names.filter((name) => name !== badPath);
      const goodApplied = good.filter(
        (name) => output.changedFiles?.includes(name) && afterFiles[name] === replacements[name],
      ).length;
      const conflictPreserved =
        afterFiles[badPath] === beforeFiles[badPath] &&
        output.fileResults?.some((file) => file.path === badPath && file.status === "failed") ===
          true;
      return {
        status: "ok",
        data: { ...data, goodApplied, goodTotal: good.length, conflictPreserved },
      };
    }
    const returned = trace.some((call) => call.task === "repair-response");
    const accepted =
      raw.code === 0 &&
      output.fileResults?.some((file) => file.path === badPath && file.status === "completed") ===
        true;
    const repaired =
      returned &&
      accepted &&
      output.changedFiles?.includes(badPath) === true &&
      beforeFiles[badPath] !== afterFiles[badPath];
    const result = { ...data, repaired, accepted, returned };
    if (!returned)
      return {
        status: "failed",
        reason:
          output.errors?.map((error) => error.code + ": " + error.message).join("\n") ||
          "No repair response from Codex.",
        data: result,
      };
    return { status: "ok", data: result };
  });
}

export async function units(ctx: RunContext): Promise<Unit[]> {
  const formats = (await readCases()).filter((c) => c.kind === "format");
  const snapshots: Unit[] = formats.map((c) => ({
    exp: 2,
    id: `e2-${c.caseId}-snapshot`,
    caseId: c.caseId,
    condition: "snapshot",
    round: 1,
    run: () => snapshotSafety(ctx, c),
  }));
  const batches: Unit[] = [1, 2, 3, 4].map((sample) => ({
    exp: 2,
    id: `e2-batch-${sample}`,
    caseId: `batch-${sample}`,
    condition: "partial-apply",
    round: 1,
    run: () => runConflict("partial-apply", sample),
  }));
  const repairs: Unit[] = (["line-offset", "stale-context", "overlap"] as const).flatMap(
    (condition) =>
      [1, 2].map((sample) => ({
        exp: 2,
        id: `e2-${condition}-${sample}`,
        caseId: `repair-${sample}`,
        condition,
        round: 1,
        profile: "codex-medium",
        run: () => runConflict(condition, sample),
      })),
  );
  return [...snapshots, ...batches, ...repairs];
}
