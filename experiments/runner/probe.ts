import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdir, mkdtemp, readFile, readdir, rm } from "node:fs/promises";
import { arch, cpus, platform, release, tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { isDeepStrictEqual, parseArgs } from "node:util";
import { codexAdapter, codexOptionsSchema } from "@aqtools/codex";
import { antigravityAdapter, antigravityOptionsSchema } from "@aqtools/antigravity";
import type { AdapterSession } from "@aqtools/core/adapter";

import { profiles, runParameters, type Profile } from "./config.ts";
import { atomicJson, experimentsDir as workspace, resolveRunDir, withRunLock } from "./engine.ts";

const root = resolve(workspace, "..");
const tools = ["oxlint", "eslint", "biome", "oxfmt", "prettier"] as const;

async function checkModel(profile: Profile) {
  const started = Date.now();
  const projectRoot = await mkdtemp(join(tmpdir(), "aquarius-probe-"));
  const sessionContext = {
    projectRoot,
    readableFiles: [],
    ruleResources: [],
    signal: AbortSignal.timeout(runParameters.timeoutMs),
  };
  const { options } = profiles[profile];
  let session: AdapterSession | undefined;
  try {
    session =
      profile === "agy-low"
        ? await antigravityAdapter.createSession({
            ...sessionContext,
            options: antigravityOptionsSchema.parse(options),
          })
        : await codexAdapter.createSession({
            ...sessionContext,
            options: codexOptionsSchema.parse(options),
          });
    const result = await session.execute({
      ...sessionContext,
      options,
      prompt: 'For this model availability check, return {"probe":"ready"}.',
      outputSchema: {
        type: "object",
        properties: { probe: { type: "string", enum: ["ready"] } },
        required: ["probe"],
        additionalProperties: false,
      },
    });
    return {
      ok:
        typeof result === "object" &&
        result !== null &&
        "probe" in result &&
        result.probe === "ready",
      elapsedMs: Date.now() - started,
      info: session.info,
      result,
    };
  } catch (error) {
    return {
      ok: false,
      elapsedMs: Date.now() - started,
      info: session?.info,
      error: error instanceof Error ? error.message : String(error),
    };
  } finally {
    await session?.dispose();
    await rm(projectRoot, { recursive: true, force: true });
  }
}

function version(command: string) {
  try {
    return {
      ok: true,
      version: execFileSync(command, ["--version"], {
        cwd: workspace,
        encoding: "utf8",
        timeout: 10_000,
        stdio: ["ignore", "pipe", "pipe"],
      }).trim(),
    };
  } catch (error) {
    return { ok: false, error: String(error) };
  }
}

const { values } = parseArgs({ options: { "run-id": { type: "string" } } });
const runId = values["run-id"] ?? "evaluation-" + new Date().toISOString().replace(/[:.]/g, "-");
const directory = await resolveRunDir(runId);
await withRunLock(directory, async () => {
  await mkdir(directory, { recursive: true });
  const measurements = await readdir(join(directory, "records")).catch((error) => {
    if (error.code === "ENOENT") return [];
    throw error;
  });
  if (measurements.length > 0)
    throw new Error("This run already has measurements. Use a new run ID.");

  const toolsReport = Object.fromEntries(
    tools.map((tool) => [tool, version(join(workspace, "node_modules", ".bin", tool))]),
  );
  const environment = {
    node: process.version,
    pnpm: version("pnpm"),
    codex: version("codex"),
    agy: version("agy"),
    platform: platform(),
    release: release(),
    arch: arch(),
    cpu: cpus()[0]?.model,
    gitCommit: execFileSync("git", ["rev-parse", "HEAD"], { cwd: root, encoding: "utf8" }).trim(),
    lockfileSha256: createHash("sha256")
      .update(await readFile(join(root, "pnpm-lock.yaml")))
      .digest("hex"),
  };
  type ProbeResult = Awaited<ReturnType<typeof checkModel>>;
  const reportFile = join(directory, "probe-report.json");
  const previous = await readFile(reportFile, "utf8").then(
    (file) => JSON.parse(file),
    (error) => {
      if (error.code === "ENOENT") return undefined;
      throw error;
    },
  );
  if (previous) {
    if (previous.stage !== "preflight") throw new Error("Preflight is complete. Use a new run ID.");
    const settings = { environment, profiles, parameters: runParameters, tools: toolsReport };
    for (const [key, setting] of Object.entries(settings)) {
      if (!isDeepStrictEqual(previous[key], setting)) {
        throw new Error(`Probe ${key} changed: ${JSON.stringify(setting)}. Use a new run ID.`);
      }
    }
  }
  const models: Partial<Record<Profile, ProbeResult>> = previous?.models ?? {};
  const checkedAt: string = previous?.checkedAt ?? new Date().toISOString();
  const partial = () => ({
    runId,
    checkedAt,
    environment,
    profiles,
    parameters: runParameters,
    tools: toolsReport,
    models,
  });
  for (const profile of Object.keys(profiles) as Profile[]) {
    if (models[profile]) continue;
    models[profile] = await checkModel(profile);
    await atomicJson(reportFile, { ...partial(), ok: false, stage: "preflight" });
    console.log(profile, JSON.stringify(models[profile]));
  }

  const { probeOss } = await import("./oss-probe.ts");
  const oss: Record<string, { passed: boolean; commit: string; repo: string }> = await probeOss();
  const ok =
    Object.values(models).every((result) => result.ok) &&
    Object.values(toolsReport).every((result) => result.ok) &&
    Object.values(oss).every((result) => result.passed) &&
    Object.keys(oss).length === 2;
  const report = { ...partial(), oss, ok, stage: "complete" };
  await atomicJson(reportFile, report);
  await atomicJson(join(directory, "metadata.json"), {
    runId,
    checkedAt,
    environment,
    profiles,
    parameters: runParameters,
    models,
    tools: toolsReport,
    oss: Object.fromEntries(
      Object.entries(oss).map(([name, repo]) => [
        name,
        { commit: repo.commit, passed: repo.passed, repo: repo.repo },
      ]),
    ),
    probeReport: "probe-report.json",
  });
  console.log(reportFile);
  if (!ok) process.exitCode = 1;
});
