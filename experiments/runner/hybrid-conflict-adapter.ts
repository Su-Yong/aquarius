import { appendFile, readFile } from "node:fs/promises";
import { join } from "node:path";

import { defineAdapter, type AdapterSession } from "@aqtools/core/adapter";
import codex, { codexOptionsSchema } from "@aqtools/codex";

import { profiles } from "./config.ts";

export type Conflict = "line-offset" | "stale-context" | "overlap";
type Injection = Conflict | "partial-apply";

export function fixtureSource(stem: string, variant: number) {
  // Distinct operations and guard directions keep the two repair cases independent.
  const args = variant === 1 ? "open: boolean, count: number" : "count: number";
  const condition = variant === 1 ? "open" : "count >= 1";
  const whenTrue = variant === 1 ? "count + 1" : "count * 2";
  const whenFalse = variant === 1 ? "count" : "0";
  const signature = `export function ${stem}(${args}): number {`;
  const original = [
    signature,
    `  if (${condition}) {`,
    `    return ${whenTrue};`,
    "  } else {",
    `    return ${whenFalse};`,
    "  }",
    "}",
  ];
  const replacement = [
    signature,
    `  if (${condition}) return ${whenTrue};`,
    `  return ${whenFalse};`,
    "}",
  ];
  return { original: original.join("\n") + "\n", replacement: replacement.join("\n") + "\n" };
}

function replacementPatch(original: string, replacement: string, injection?: Injection) {
  const before = original.trimEnd().split("\n");
  const after = replacement.trimEnd().split("\n");
  const line = injection === "line-offset" ? 1 + before.length : 1;
  const context =
    injection === "stale-context" || injection === "partial-apply"
      ? before[0] + " // old"
      : before[0];
  // Keep a real context line in the hunk so the mismatch is distinct from a bad coordinate.
  return [
    `@@ -${line},${before.length} +${line},${after.length} @@`,
    " " + context,
    ...before.slice(1).map((s) => "-" + s),
    ...after.slice(1).map((s) => "+" + s),
    "",
  ].join("\n");
}

export default defineAdapter({
  id: "experiment-conflict-injection",
  async createSession(context) {
    const { badPath, injection, variant } = context.options;
    if (
      typeof badPath !== "string" ||
      !["partial-apply", "line-offset", "stale-context", "overlap"].includes(String(injection)) ||
      (variant !== 1 && variant !== 2)
    ) {
      throw new Error("Invalid conflict experiment settings");
    }
    const trace = (entry: object) =>
      appendFile(
        join(context.projectRoot, ".git", "conflict-trace.jsonl"),
        JSON.stringify(entry) + "\n",
      );
    let repairSession: AdapterSession | undefined;
    let repairCount = 0;
    return {
      async execute(request) {
        const { task, targets, error } = JSON.parse(
          request.prompt.slice(request.prompt.lastIndexOf("\n\n") + 2),
        ) as {
          task: string;
          targets: string[];
          error?: { code: string; message: string };
        };
        const ruleIds = request.ruleResources.map((r) => r.ruleId);
        if (task === "repair-format-replacement") {
          repairCount += 1;
          await trace({
            task,
            targets,
            error,
            repairCount,
            adapter: injection === "partial-apply" ? "injected-failure" : "@aqtools/codex",
          });
          if (repairCount !== 1 || targets.length !== 1 || targets[0] !== badPath) {
            throw new Error("Unexpected repair request");
          }
          if (injection !== "partial-apply") {
            const options = codexOptionsSchema.parse(profiles["codex-medium"].options);
            repairSession = await codex.createSession({ ...context, options });
            const result = await repairSession.execute({ ...request, options });
            await trace({ task: "repair-response", info: repairSession.info, result });
            return result;
          }
        } else if (task !== "format") {
          throw new Error(`Unexpected task ${task}`);
        }
        const changes = [];
        for (const path of targets) {
          const stem = path.replace(/\.ts$/u, "");
          const { original, replacement } = fixtureSource(stem, variant);
          if ((await readFile(join(context.projectRoot, path), "utf8")) !== original) {
            throw new Error(`Conflict fixture differs from its baseline: ${path}`);
          }
          const patch = replacementPatch(
            original,
            replacement,
            path === badPath ? (injection as Injection) : undefined,
          );
          const change = { op: "replace", path, patch, ruleIds };
          changes.push(change);
          if (path === badPath && injection === "overlap") {
            changes.push({
              ...change,
              patch: patch.replace("+  if (", "+  if ((").replace(") return", ")) return"),
            });
          }
        }
        const response = {
          completedRuleIds: ruleIds,
          skippedRules: [],
          fileResults: targets.map((path) => ({ path, status: "completed", reason: "" })),
          changes,
          warnings: [],
          errors: [],
        };
        await trace({
          task: task === "format" ? "injected-response" : "injected-repair-response",
          targets,
          response,
        });
        return response;
      },
      async dispose() {
        await repairSession?.dispose();
      },
    };
  },
});
