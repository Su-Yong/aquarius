import { randomUUID } from "node:crypto";
import { mkdir, readFile, readdir, rename, rm, stat, writeFile } from "node:fs/promises";
import { basename, dirname, join, resolve } from "node:path";
import { setTimeout as delay } from "node:timers/promises";

export interface Evidence {
  status: "ok" | "failed" | "blocked";
  reason?: string;
  data: Record<string, unknown>;
}

export interface Unit {
  id: string;
  exp: number;
  caseId: string;
  condition: string;
  round: number;
  profile?: string;
  cooldown?: boolean;
  run: () => Promise<Evidence>;
}

export type RecordEntry = Omit<Unit, "run"> &
  Evidence & {
    elapsedMs: number;
    startedAt: string;
  };

export interface RunContext {
  runDir: string;
  read: (id: string) => Promise<RecordEntry | undefined>;
  probe: Record<string, any>;
  formatterGate?: "factory" | "shared-indent";
}

export const experimentsDir = resolve(import.meta.dirname, "..");
const resultsDir = join(experimentsDir, "results");

function isMissing(error: unknown) {
  return (error as NodeJS.ErrnoException).code === "ENOENT";
}

function safeId(id: string) {
  if (!/^[a-zA-Z0-9][a-zA-Z0-9_.-]*$/.test(id)) throw new Error(`Invalid ID: ${id}`);
  return id;
}

export async function resolveRunDir(requested?: string, forNewRun = false): Promise<string> {
  if (requested) return join(resultsDir, safeId(requested));
  const candidates: { dir: string; time: number }[] = [];
  for (const entry of await readdir(resultsDir, { withFileTypes: true }).catch((error) => {
    if (isMissing(error)) return [];
    throw error;
  })) {
    if (!entry.isDirectory()) continue;
    const dir = join(resultsDir, entry.name);
    try {
      const probe = await stat(join(dir, "probe-report.json"));
      const hasRecords = await stat(join(dir, "records")).then(
        () => true,
        (error) => {
          if (isMissing(error)) return false;
          throw error;
        },
      );
      if (forNewRun !== hasRecords) candidates.push({ dir, time: probe.mtimeMs });
    } catch (error) {
      if (!isMissing(error)) throw error;
    }
  }
  candidates.sort((a, b) => b.time - a.time);
  if (!candidates.length)
    throw new Error(
      forNewRun
        ? "Run exp:probe first, or use --resume <run-id> for an existing run."
        : "No experiment records. Select a measured run with --run-id <id>.",
    );
  return candidates[0].dir;
}

export async function atomicJson(path: string, value: unknown) {
  await mkdir(dirname(path), { recursive: true });
  const temp = `${path}.${randomUUID()}.tmp`;
  try {
    await writeFile(temp, JSON.stringify(value, null, 2) + "\n", { flag: "wx" });
    await rename(temp, path);
  } finally {
    await rm(temp, { force: true });
  }
}

export async function makeContext(runDir: string): Promise<RunContext> {
  const probe = JSON.parse(await readFile(join(runDir, "probe-report.json"), "utf8"));
  if (probe.stage !== "complete")
    throw new Error("The preflight is incomplete. Finish exp:probe before running measurements.");
  return {
    runDir,
    probe,
    async read(id) {
      try {
        const record = JSON.parse(
          await readFile(join(runDir, "records", safeId(id) + ".json"), "utf8"),
        );
        if (record.id !== id || !["ok", "failed", "blocked"].includes(record.status))
          throw new Error(`Invalid checkpoint: ${id}`);
        return record;
      } catch (error) {
        if (isMissing(error)) return undefined;
        throw error;
      }
    },
  };
}

// Each process announces itself before checking for other live writers. A dead process's
// claim does not prevent resuming the run after an interrupted model call.
export async function withRunLock<T>(runDir: string, work: () => Promise<T>): Promise<T> {
  const lockDir = join(experimentsDir, ".cache", "locks", safeId(basename(runDir)));
  await mkdir(lockDir, { recursive: true });
  const claim = `${process.pid}-${randomUUID()}`;
  const own = join(lockDir, claim);
  await writeFile(own, "", { flag: "wx" });
  try {
    for (const name of await readdir(lockDir)) {
      if (name === claim || !/^\d+-/.test(name)) continue;
      const pid = Number(name.split("-")[0]);
      try {
        process.kill(pid, 0);
      } catch (error) {
        if ((error as NodeJS.ErrnoException).code === "ESRCH") continue;
        throw error;
      }
      throw new Error(`Process ${pid} is using this experiment run`);
    }
    return await work();
  } finally {
    await rm(own, { force: true });
  }
}

export async function executeUnits(ctx: RunContext, units: Unit[]) {
  const counts = { ok: 0, failed: 0, blocked: 0, reused: 0 };
  if (new Set(units.map((unit) => unit.id)).size !== units.length)
    throw new Error("Duplicate unit ID in experiment plan");
  for (const [index, unit] of units.entries()) {
    const previous = await ctx.read(unit.id);
    if (previous && previous.status !== "blocked") {
      counts.reused++;
      continue;
    }
    const { run, ...identity } = unit;
    const startedAt = new Date().toISOString();
    const begin = performance.now();
    let evidence: Evidence;
    const profileProbe = unit.profile && ctx.probe.models?.[unit.profile];
    if (unit.profile && profileProbe?.ok !== true) {
      evidence = {
        status: "blocked",
        reason: `Profile ${unit.profile} did not pass exp:probe (see probe-report.json).`,
        data: {},
      };
    } else if (
      unit.profile &&
      /^(lint|fmt)-\d+$/.test(unit.caseId) &&
      (await ctx.read("e1-gate"))?.data[
        ctx.formatterGate === "shared-indent" ? "alignedPassed" : "passed"
      ] !== true
    ) {
      evidence = {
        status: "blocked",
        reason: "Synthetic benchmark baseline gate has not passed.",
        data: {},
      };
    } else {
      try {
        evidence = await run();
      } catch (error) {
        evidence = {
          status: "failed",
          reason: error instanceof Error ? error.message : String(error),
          data: {},
        };
      }
    }
    const elapsedMs = evidence.status === "blocked" ? 0 : performance.now() - begin;
    const entry: RecordEntry = { ...identity, ...evidence, startedAt, elapsedMs };
    await atomicJson(join(ctx.runDir, "records", safeId(unit.id) + ".json"), entry);
    counts[entry.status]++;
    console.log(
      `[${index + 1}/${units.length}] ${unit.id} ${entry.status} (${Math.round(elapsedMs)} ms)${entry.reason ? " " + entry.reason.slice(0, 240) : ""}`,
    );
    if (unit.cooldown && entry.status !== "blocked") await delay(1500);
  }
  return counts;
}
