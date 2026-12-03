import type { Evidence, RunContext, Unit } from "./engine.ts";
import { executeCase, readCases, type CaseSpec } from "./product.ts";

type Stage = "convergence" | "single-exit" | "early-return";
type Files = Record<string, string>;

function unchanged(before: Files, after: Files) {
  const paths = Object.keys(before);
  return (
    paths.length === Object.keys(after).length &&
    paths.every((file) => after[file] === before[file])
  );
}

function makeStage(
  ctx: RunContext,
  c: CaseSpec,
  stage: Stage,
  round: number,
  sourceId: string,
): Unit {
  return {
    exp: 5,
    id: `e5-${c.caseId}-${stage}-${round}`,
    caseId: c.caseId,
    round,
    condition: stage,
    profile: "codex-medium",
    async run(): Promise<Evidence> {
      const source = await ctx.read(sourceId);
      if (source?.status !== "ok" || !source.data.afterFiles) {
        return {
          status: "blocked",
          reason: `Requires completed transform ${sourceId}`,
          data: { sourceId },
        };
      }
      const startFiles = source.data.afterFiles as Files;
      const next =
        stage === "convergence"
          ? c
          : { ...c, goal: stage, options: { ...c.options, prefer: stage } };
      const final = stage === "early-return";
      const measurement = await executeCase(next, "codex-medium", {
        startFiles,
        checkTests: final,
        checkTypes: final,
      });
      const data = { ...measurement.data, sourceId };
      if (measurement.status !== "ok") return { ...measurement, data };
      const result = measurement.data.afterFiles as Files;
      if (stage === "convergence") {
        return { status: "ok", data: { ...data, unchanged: unchanged(startFiles, result) } };
      }
      const goalPassed = (measurement.data.grade as { passed: boolean }).passed;
      if (!final) return { status: "ok", data: { ...data, goalPassed } };
      const first = await ctx.read(`e1-${c.caseId}`);
      if (first?.status !== "ok") throw new Error(`Missing first transform for ${c.caseId}`);
      return {
        status: "ok",
        data: {
          ...data,
          goalPassed,
          behaviorPreserved:
            measurement.data.typePassed === true && measurement.data.testPassed === true,
          originalBytesEqual: unchanged(first.data.beforeFiles as Files, result),
          earlyBytesEqual: unchanged(first.data.afterFiles as Files, result),
        },
      };
    },
  };
}

export async function units(ctx: RunContext): Promise<Unit[]> {
  const formats = (await readCases()).filter((c) => c.kind === "format");
  const stages: Unit[] = [];
  for (const c of formats) {
    const second = makeStage(ctx, c, "convergence", 2, `e1-${c.caseId}`);
    stages.push(second, makeStage(ctx, c, "convergence", 3, second.id));
  }
  for (const c of formats.filter((item) => item.ruleId === "control-flow/exit-style")) {
    const singleExit = makeStage(ctx, c, "single-exit", 2, `e1-${c.caseId}`);
    stages.push(singleExit, makeStage(ctx, c, "early-return", 3, singleExit.id));
  }
  return stages;
}
