import { readFile, readdir } from "node:fs/promises";
import { join } from "node:path";
import { parseArgs } from "node:util";
import {
  atomicJson,
  executeUnits,
  makeContext,
  resolveRunDir,
  withRunLock,
  type RunContext,
  type Unit,
} from "./engine.ts";

import { units as experiment1 } from "./exp1-effectiveness.ts";
import { units as experiment2 } from "./exp2-safety.ts";
import { units as experiment3 } from "./exp3-practicality.ts";
import { units as experiment4 } from "./exp4-ablation.ts";
import { units as experiment5 } from "./exp5-convergence.ts";
import { units as experiment6 } from "./exp6-oss.ts";

async function selectUnits(ctx: RunContext, selected: Set<number>) {
  const plan: Unit[] = [];
  const needsSnapshots = selected.has(2) || selected.has(5);
  const needsGate = [...selected].some((exp) => exp <= 5);
  if (needsGate) {
    for (const unit of await experiment1(ctx)) {
      if (
        selected.has(1) ||
        unit.id === "e1-gate" ||
        (needsSnapshots && unit.caseId.startsWith("fmt-"))
      )
        plan.push(unit);
    }
  }
  if (selected.has(2)) plan.push(...(await experiment2(ctx)));
  if (selected.has(3)) plan.push(...(await experiment3(ctx)));
  if (selected.has(4)) plan.push(...(await experiment4(ctx)));
  if (selected.has(5)) plan.push(...(await experiment5(ctx)));
  if (selected.has(6)) plan.push(...experiment6(ctx));
  return plan;
}

async function loadProtocol(ctx: RunContext, requested?: string) {
  if (requested && !["factory", "shared-indent"].includes(requested))
    throw new Error("--gate accepts factory or shared-indent");
  const path = join(ctx.runDir, "protocol.json");
  const previous = await readFile(path, "utf8").then(
    (text) => JSON.parse(text),
    (error) => {
      if (error.code === "ENOENT") return undefined;
      throw error;
    },
  );
  const formatterGate = requested ?? previous?.formatterGate ?? "shared-indent";
  if (previous?.formatterGate !== formatterGate) {
    const records = await readdir(join(ctx.runDir, "records")).catch((error) => {
      if (error.code === "ENOENT") return [];
      throw error;
    });
    for (const name of records.filter((name) => name.endsWith(".json"))) {
      const record = await ctx.read(name.slice(0, -5));
      if (record && /^(lint|fmt)-\d+$/.test(record.caseId) && record.status !== "blocked")
        throw new Error(
          "Synthetic measurements already exist under the previous formatter gate. Start a new run.",
        );
    }
    await atomicJson(path, { formatterGate });
  }
  ctx.formatterGate = formatterGate;
}

async function main() {
  const [command, ...args] = process.argv.slice(2);
  const { values } = parseArgs({
    args,
    options: {
      gate: { type: "string" },
      exp: { type: "string" },
      resume: { type: "string" },
      "run-id": { type: "string" },
    },
  });
  if (!["run", "grade", "regrade"].includes(command))
    throw new Error("Expected run, grade or regrade");
  if (values.resume && values["run-id"]) throw new Error("Specify either --resume or --run-id");
  const runDir = await resolveRunDir(
    values.resume ?? values["run-id"],
    command === "run" && !values.resume,
  );
  await withRunLock(runDir, async () => {
    if (command === "run") {
      const selected = new Set((values.exp ?? "1,2,3,4,5,6").split(",").map(Number));
      if ([...selected].some((n) => !Number.isInteger(n) || n < 1 || n > 6))
        throw new Error("--exp must contain experiment numbers 1..6");
      const ctx = await makeContext(runDir);
      if (!values.resume) {
        const existing = await readdir(join(runDir, "records")).catch((err) => {
          if (err.code === "ENOENT") return [];
          throw err;
        });
        if (existing.length) throw new Error("This run has checkpoints. Use --resume <run-id>.");
      }
      await loadProtocol(ctx, values.gate);
      const plan = await selectUnits(ctx, selected);
      console.log(`${runDir}: ${plan.length} planned units`);
      const counts = await executeUnits(ctx, plan);
      console.log(JSON.stringify(counts));
    }
    const { writeReports } = await import("./reports.ts");
    await writeReports(runDir);
  });
}
main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
