import { readFile, readdir, rename, rm, writeFile } from "node:fs/promises";
import { basename, dirname, join, relative } from "node:path";
import { randomUUID } from "node:crypto";
import { parseArgs } from "node:util";
import { format } from "oxfmt";

import { experimentsDir, resolveRunDir } from "./engine.ts";

interface MetricRow {
  label: string;
  display: string;
  series?: string;
  level?: number;
}

interface Metric {
  title: string;
  display: string;
  rows: MetricRow[];
}

interface Summary {
  runId: string;
  counts: { ok: number; failed: number; blocked: number };
  overrideCount: number;
  explicitSkipCount?: number;
  blockers: { reason: string; count: number }[];
  reviewed: Record<string, Metric>;
}

const slotsPerSlide = [6, 5, 6, 4, 4, 3];
const start = "<!-- evaluation:start -->";
const end = "<!-- evaluation:end -->";

function cell(value: string) {
  return value.replaceAll("|", "\\|").replace(/[\r\n]+/g, "<br>");
}

function row(...cells: string[]) {
  return "| " + cells.map(cell).join(" | ") + " |";
}

function scalingTable(metric: Metric, axis: string): string[] {
  const grid = new Map<string, Map<number, string>>();
  const levels = new Set<number>();
  const notes: MetricRow[] = [];
  for (const entry of metric.rows) {
    if (!entry.series || entry.level === undefined) {
      notes.push(entry);
      continue;
    }
    levels.add(entry.level);
    const measurements = grid.get(entry.series) ?? new Map<number, string>();
    measurements.set(entry.level, entry.display);
    grid.set(entry.series, measurements);
  }
  const columns = [...levels].sort((a, b) => a - b);
  const lines = ["", `**${metric.title}**`, ""];
  if (columns.length) {
    lines.push(
      row("도구", ...columns.map((n) => `${axis} ${n}개`)),
      row("---", ...columns.map(() => "---")),
    );
    for (const [series, values] of grid) {
      lines.push(row(series, ...columns.map((level) => values.get(level) ?? "")));
    }
  }
  if (notes.length) {
    if (columns.length) lines.push("");
    lines.push(row("조건", "측정 결과"), row("---", "---"));
    for (const note of notes) lines.push(row(note.label, note.display));
  }
  return lines;
}

function replaceBlock(source: string, body: string, filename: string) {
  const before = source.split(start);
  const after = before[1]?.split(end);
  if (before.length !== 2 || after?.length !== 2 || before[0].includes(end)) {
    throw new Error(`Expected one evaluation block in ${filename}`);
  }
  return before[0] + start + "\n\n" + body + "\n\n" + end + after[1];
}

async function sync(runDir: string) {
  const source = join(runDir, "summary.json");
  const summary: Summary = JSON.parse(await readFile(source, "utf8"));
  if (summary.runId !== basename(runDir)) throw new Error("Run ID differs from summary.json");
  const slidesDir = join(experimentsDir, "..", "docs", "presentation", "slides");
  const readme = join(slidesDir, "..", "README.md");
  const files = await readdir(slidesDir);
  const updated = new Map<string, string>();
  const tracker = [row("실험과 슬라이드", "측정 항목", "결과"), row("---", "---", "---")];
  const scaling: string[] = [];
  const auditLink = (from: string, file: string, title: string) =>
    `[${title}](${relative(dirname(from), join(runDir, file)).split("\\").join("/")})`;
  const grade = summary.overrideCount ? `사람 검수 ${summary.overrideCount}건 반영` : "자동 집계";
  for (const [index, count] of slotsPerSlide.entries()) {
    const slide = index + 22;
    const matches = files.filter((file) => file.startsWith(`${slide}-`) && file.endsWith(".md"));
    if (matches.length !== 1) throw new Error(`Expected slide ${slide}`);
    const filename = matches[0];
    const path = join(slidesDir, filename);
    const rows = [row("슬롯", "측정 항목", "결과"), row("---", "---", "---")];
    const details: string[] = [];
    for (let i = 1; i <= count; i++) {
      const slot = `E${slide}-${i}`;
      const metric = summary.reviewed[slot];
      if (!metric || !metric.title || !metric.display || !Array.isArray(metric.rows)) {
        throw new Error(`Incomplete ${slot} in ${source}`);
      }
      rows.push(row(slot, metric.title, metric.display));
      tracker.push(
        row(
          `실험 ${index + 1} ([${slide}](slides/${filename}))`,
          `\`${slot}\` ${metric.title}`,
          metric.display,
        ),
      );
      if (slide === 24 && i >= 5 && metric.rows.length > 0) {
        const table = scalingTable(metric, i === 5 ? "파일" : "규칙");
        details.push(...table);
        scaling.push(...table);
      }
    }
    const reviewFile = slide === 27 ? "oss-review.md" : "review.md";
    const sourceLinks = [
      auditLink(path, "summary.md", "전체 수치와 분모"),
      auditLink(path, reviewFile, "개별 사례 검토"),
      auditLink(path, "probe-report.json", "사전 환경 검사"),
    ];
    const body = [
      ...rows,
      ...details,
      "",
      `실행 \`${summary.runId}\`, ${grade}. ${sourceLinks.join(", ")}`,
    ].join("\n");
    updated.set(path, replaceBlock(await readFile(path, "utf8"), body, filename));
  }

  const { ok, failed, blocked } = summary.counts;
  const recordCounts = `완료 ${ok}건, 전체 적용 기준 미충족 또는 실행 오류 ${failed}건(이 중 명시적 비적용으로 정상 종료 ${summary.explicitSkipCount ?? 0}건), 선행 조건 미충족 ${blocked}건`;
  const links = [
    auditLink(readme, "summary.md", "전체 집계"),
    auditLink(readme, "review.md", "실행별 판정과 실패 사유"),
    auditLink(readme, "oss-review.md", "외부 저장소 검수"),
  ];
  const caption = `실행 \`${summary.runId}\`, ${grade}. ${recordCounts}. ${links.join(", ")}`;
  const blockers: string[] = [];
  if (summary.blockers.length) {
    blockers.push("", row("선행 조건 미충족 사유", "실행 단위 수"), row("---", "---"));
    for (const blocker of summary.blockers)
      blockers.push(row(blocker.reason, String(blocker.count)));
  }
  updated.set(
    readme,
    replaceBlock(
      await readFile(readme, "utf8"),
      [caption, ...blockers, "", ...tracker, ...scaling].join("\n"),
      readme,
    ),
  );
  const formatOptions = JSON.parse(
    await readFile(join(experimentsDir, "../.oxfmtrc.json"), "utf8"),
  );
  for (const [file, source] of updated) {
    const formatted = await format(file, source, formatOptions);
    if (formatted.errors.length) throw new Error(`Unable to format ${file}`);
    updated.set(file, formatted.code);
  }
  for (const [file, contents] of updated) {
    const temp = `${file}.${randomUUID()}.tmp`;
    try {
      await writeFile(temp, contents, { flag: "wx" });
      await rename(temp, file);
    } finally {
      await rm(temp, { force: true });
    }
  }
  console.log(`${summary.runId}: synchronized 6 slides and the measurement index`);
}

const { values } = parseArgs({
  options: { "run-id": { type: "string" }, resume: { type: "string" } },
});
if (values.resume && values["run-id"]) throw new Error("Specify either --resume or --run-id");
await sync(await resolveRunDir(values.resume ?? values["run-id"]));
