import type { RunContext, Unit } from "./engine.ts";
import { executeCase, readCases } from "./product.ts";

export async function units(_ctx: RunContext): Promise<Unit[]> {
  const representatives = ["fmt-01", "fmt-03", "fmt-04", "fmt-05"];
  const fixtures = (await readCases()).filter((c) => representatives.includes(c.caseId));
  const units: Unit[] = [];
  for (let round = 1; round <= 5; round++) {
    const conditions = round % 2 === 1 ? ["direct", "aqfmt"] : ["aqfmt", "direct"];
    for (const c of fixtures) {
      for (const condition of conditions) {
        units.push({
          id: `e4-${c.caseId}-${condition}-${round}`,
          exp: 4,
          caseId: c.caseId,
          profile: "codex-medium",
          condition,
          round,
          cooldown: true,
          run: () =>
            executeCase(c, "codex-medium", { direct: condition === "direct", checkTests: true }),
        });
      }
    }
  }
  return units;
}
