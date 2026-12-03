export const runParameters = {
  fileBatchSize: 4,
  maxConcurrency: 4,
  timeoutMs: 180_000,
  largeTimeoutMs: 300_000,
} as const;

function codexProfile(effort: "low" | "medium") {
  return {
    adapter: "@aqtools/codex",
    options: { model: "gpt-6.2-sol", serviceTier: "ultrafast", reasoning: { effort } },
  } as const;
}

export const profiles = {
  "codex-medium": codexProfile("medium"),
  "codex-low": codexProfile("low"),
  "agy-low": {
    adapter: "@aqtools/antigravity",
    options: { model: "gemini-4-hydrogen", effort: "low" },
  },
} as const;

export type Profile = keyof typeof profiles;
