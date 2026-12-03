import { createHash } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";

export const scalingSizes = [3, 8, 12, 32] as const;
export type ScalingSize = (typeof scalingSizes)[number];

const stageName = (index: number) => `stage-${String(index).padStart(2, "0")}`;

function source(index: number): string {
  const previous =
    index === 0
      ? "const lowerBound = 0;"
      : `import { upperBound as lowerBound } from "./${stageName(index - 1)}";`;
  return `${previous}

export const upperBound = lowerBound + ${index + 3};

export interface Reading {
  label: string;
  value: number;
}

export interface Summary {
  count: number;
  total: number;
  average: number;
}

function accepts(reading: Reading): boolean {
  if (!Number.isFinite(reading.value)) {
    return false;
  }
  return reading.value >= lowerBound && reading.value < upperBound;
}

export function span(): readonly [number, number] {
  return [lowerBound, upperBound];
}

export function summarize(readings: readonly Reading[]): Summary {
  let count = 0;
  let total = 0;
  for (const reading of readings) {
    if (accepts(reading)) {
      count += 1;
      total += reading.value;
    }
  }
  return { count, total, average: count === 0 ? 0 : total / count };
}

export function labels(readings: readonly Reading[]): string[] {
  const names = new Set<string>();
  for (const reading of readings) {
    if (accepts(reading)) {
      names.add(reading.label);
    }
  }
  return [...names].sort();
}
`;
}

export async function generateScalingRepo(cwd: string, size: ScalingSize) {
  await mkdir(join(cwd, "src"), { recursive: true });
  await writeFile(
    join(cwd, "tsconfig.json"),
    JSON.stringify({
      compilerOptions: {
        target: "ES2024",
        module: "ESNext",
        moduleResolution: "Bundler",
        strict: true,
        noEmit: true,
        types: [],
        skipLibCheck: true,
      },
      include: ["src/**/*.ts"],
    }),
  );
  const files: string[] = [];
  const hash = createHash("sha256");
  let lineCount = 0;
  for (let index = 0; index < size; index++) {
    const path = `src/${stageName(index)}.ts`;
    const code = source(index);
    await writeFile(join(cwd, path), code);
    files.push(path);
    lineCount += code.split("\n").length - 1;
    hash.update(path).update("\0").update(code);
  }
  return { files, lineCount, sourceDigest: hash.digest("hex") };
}
