import { spawnSync } from "node:child_process";
import { cpSync, mkdtempSync, readFileSync, readdirSync, rmSync, symlinkSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, relative, resolve } from "node:path";

const experiments = resolve(import.meta.dirname, "..");
const configs = join(experiments, "configs");
const binaries = join(experiments, "node_modules", ".bin");

const tools = ["oxlint", "eslint", "biome-lint", "oxfmt", "prettier", "biome-format"] as const;
export type StaticTool = (typeof tools)[number];
type CheckName = StaticTool | "biome-format-spaces" | "tsc" | "vitest";

export function staticCommand(tool: StaticTool, cwd: string, files: string[]) {
  const paths = files.map((file) => relative(cwd, resolve(cwd, file)));
  if (!paths.length) throw new Error("Static checks require at least one source file.");
  switch (tool) {
    case "oxlint":
      return {
        bin: join(binaries, "oxlint"),
        args: [
          "--config",
          join(configs, ".oxlintrc.json"),
          "--deny-warnings",
          "--format=json",
          ...paths,
        ],
      };
    case "eslint":
      return {
        bin: join(binaries, "eslint"),
        args: [
          "--config",
          join(configs, "eslint.config.mjs"),
          "--max-warnings=0",
          "--format=json",
          ...paths,
        ],
      };
    case "biome-lint":
    case "biome-format":
      return {
        bin: join(binaries, "biome"),
        args: [
          tool === "biome-lint" ? "lint" : "format",
          "--config-path",
          join(configs, "biome.json"),
          "--error-on-warnings",
          ...paths,
        ],
      };
    case "oxfmt":
      return {
        bin: join(binaries, "oxfmt"),
        args: ["--config", join(configs, ".oxfmtrc.json"), "--check", ...paths],
      };
    case "prettier":
      return {
        bin: join(binaries, "prettier"),
        args: ["--no-config", "--no-editorconfig", "--check", ...paths],
      };
  }
}

function execute(name: CheckName, cwd: string, { bin, args }: { bin: string; args: string[] }) {
  const started = performance.now();
  const result = spawnSync(bin, args, {
    cwd,
    encoding: "utf8",
    timeout: 180_000,
    maxBuffer: 8 * 1024 * 1024,
    env: { ...process.env, NO_COLOR: "1", CI: "true" },
  });
  return {
    name,
    bin: relative(experiments, bin),
    args: args.map((arg) => arg.replace(experiments, "<experiments>")),
    status: result.status,
    signal: result.signal,
    elapsedMs: Math.round(performance.now() - started),
    stdout: (result.stdout || "").replaceAll(cwd, "<fixture>"),
    stderr: (result.stderr || "").replaceAll(cwd, "<fixture>"),
    error: result.error?.message,
    passed: !result.error && result.status === 0,
  };
}

function sourceFiles(dir: string, prefix = ""): string[] {
  return readdirSync(join(dir, prefix), { withFileTypes: true })
    .flatMap((file) => {
      const path = join(prefix, file.name);
      if (file.isDirectory()) return sourceFiles(dir, path);
      return file.isFile() && file.name.endsWith(".ts") ? [path] : [];
    })
    .sort();
}

type Fixture = { caseId: string; kind: "lint" | "format"; directory: string; target: string };
function checkCase(fixture: Fixture, work: string) {
  const cwd = join(work, fixture.caseId);
  cpSync(join(experiments, fixture.directory), cwd, { recursive: true });
  const files = sourceFiles(cwd);
  if (!files.includes(fixture.target)) throw new Error(`Missing target in ${fixture.caseId}`);
  const checks = tools.map((tool) => {
    const result = execute(tool, cwd, staticCommand(tool, cwd, files));
    if (result.passed && (tool === "oxlint" || tool === "eslint")) {
      const report = JSON.parse(result.stdout);
      const checkedFiles = tool === "oxlint" ? report.number_of_files : report.length;
      if (checkedFiles !== files.length) {
        result.passed = false;
        result.error = `Expected ${files.length} source files, but ${tool} reported ${checkedFiles}.`;
      }
    }
    return result;
  });
  const aligned = staticCommand("biome-format", cwd, files);
  aligned.args[aligned.args.indexOf(join(configs, "biome.json"))] = join(
    configs,
    "biome-spaces.json",
  );
  checks.push(execute("biome-format-spaces", cwd, aligned));
  const tscArgs =
    fixture.kind === "format"
      ? ["--project", "tsconfig.json"]
      : [
          "--strict",
          "--skipLibCheck",
          "--moduleResolution",
          "bundler",
          "--module",
          "esnext",
          "--target",
          "es2024",
          "--noEmit",
          ...files,
        ];
  checks.push(execute("tsc", cwd, { bin: join(binaries, "tsc"), args: tscArgs }));
  if (fixture.kind === "format") {
    checks.push(
      execute("vitest", cwd, {
        bin: join(binaries, "vitest"),
        args: ["run", "target.test.ts"],
      }),
    );
  }
  const passed = checks.every((check) => check.name === "biome-format-spaces" || check.passed);
  const alignedPassed = checks.every((check) => check.name === "biome-format" || check.passed);
  return { caseId: fixture.caseId, files, passed, alignedPassed, checks };
}

export function runGate() {
  const fixtures: Fixture[] = JSON.parse(
    readFileSync(join(experiments, "cases", "ground-truth.json"), "utf8"),
  );
  if (fixtures.length !== 22 || new Set(fixtures.map((fixture) => fixture.caseId)).size !== 22) {
    throw new Error("Expected 22 distinct cases in the baseline gate.");
  }
  const work = mkdtempSync(join(tmpdir(), "aquarius-static-gate-"));
  try {
    symlinkSync(join(experiments, "node_modules"), join(work, "node_modules"), "dir");
    const caseResults = fixtures.map((fixture) => checkCase(fixture, work));
    const passedCases = caseResults.filter((result) => result.passed).length;
    const alignedPassedCases = caseResults.filter((result) => result.alignedPassed).length;
    const allChecks = caseResults.flatMap((result) => result.checks);
    const checks = [...new Set(allChecks.map((check) => check.name))].map((name) => {
      const entries = allChecks.filter((check) => check.name === name);
      return {
        name,
        passed: entries.filter((check) => check.passed).length,
        total: entries.length,
      };
    });
    return {
      passed: passedCases === fixtures.length,
      cases: fixtures.length,
      passedCases,
      alignedPassedCases,
      alignedPassed: alignedPassedCases === fixtures.length,
      formatterNote:
        "Default Biome uses tabs. biome-format-spaces is an additional check with only indentStyle set to space. passedCases uses factory defaults and alignedPassedCases uses the shared project indentation. The selected gate is recorded in protocol.json.",
      checks,
      caseResults,
    };
  } finally {
    rmSync(work, { recursive: true, force: true });
  }
}
