import type { RunContext, Unit } from "./engine.ts";
import { executeCase, readCases } from "./product.ts";
import { runGate } from "./static-gate.ts";

export async function units(_ctx: RunContext): Promise<Unit[]> {
  const fixtures = await readCases();
  return [
    {
      id: "e1-gate",
      exp: 1,
      caseId: "static-gate",
      condition: "baseline",
      round: 1,
      run: async () => {
        const result = runGate();
        return { status: "ok", data: result };
      },
    },
    ...fixtures.map((c) => ({
      id: `e1-${c.caseId}`,
      exp: 1,
      caseId: c.caseId,
      condition: c.kind,
      round: 1,
      profile: "codex-medium",
      run: () => executeCase(c, "codex-medium", { undo: c.kind === "format" }),
    })),
  ];
}
