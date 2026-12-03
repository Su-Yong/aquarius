import { createHash, randomUUID } from "node:crypto";
import { readFile, readdir, rename, rm, writeFile } from "node:fs/promises";
import { basename, join, resolve } from "node:path";
import {
  metrics,
  interpretCase,
  protocolComplete,
  type Entry,
  type Grade,
  type Metric,
  type ReviewSample,
} from "./report-metrics.ts";

interface Override {
  recordId: string;
  overrideVerdict: unknown;
  reason: string;
}

function sampleFindings(rows: Entry[]): ReviewSample[] {
  const byStratum = new Map<string, ReviewSample[]>();
  for (const entry of rows.filter((e) => e.exp === 6 && e.condition === "lint")) {
    for (const [index, finding] of (entry.data.diagnostics ?? []).entries()) {
      const stratum = [entry.caseId, ...finding.rules.map((rule) => rule.rule).sort()].join("/");
      const values = byStratum.get(stratum) ?? [];
      values.push({ id: `${entry.id}#${index + 1}`, entry, finding });
      byStratum.set(stratum, values);
    }
  }
  const strata = [...byStratum].sort(([a], [b]) => a.localeCompare(b));
  const hash = (s: ReviewSample) =>
    createHash("sha256")
      .update(JSON.stringify([s.entry.caseId, s.finding]))
      .digest("hex");
  for (const [, items] of strata) items.sort((a, b) => hash(a).localeCompare(hash(b)));
  const sample: ReviewSample[] = [];
  for (let round = 0; sample.length < 30; round++) {
    const next = strata.flatMap(([, items]) => (items[round] ? [items[round]] : []));
    if (!next.length) break;
    sample.push(...next.slice(0, 30 - sample.length));
  }
  return sample;
}

function applyOverrides(entries: Entry[], sample: ReviewSample[], overrides: Override[]) {
  const reviewed = new Map<string, Entry>(
    entries.map((e) => [
      e.id,
      { ...e, data: { ...e.data, grade: e.data.grade ? { ...e.data.grade } : undefined } },
    ]),
  );
  const targets = new Set<string>();
  for (const change of overrides) {
    if (
      typeof change?.recordId !== "string" ||
      typeof change.reason !== "string" ||
      !change.reason.trim()
    ) {
      throw new Error("Each override requires a recordId, overrideVerdict and a nonempty reason.");
    }
    if (targets.has(change.recordId)) throw new Error("Duplicate override: " + change.recordId);
    targets.add(change.recordId);
    const verdict = change.overrideVerdict;
    const finding = sample.find((item) => item.id === change.recordId);
    if (finding) {
      if (verdict !== "valid" && verdict !== "false-positive")
        throw new Error("Use valid or false-positive for " + change.recordId);
      finding.verdict = verdict;
      finding.reason = change.reason;
      continue;
    }
    const entry = reviewed.get(change.recordId);
    if (!entry || !protocolComplete(entry))
      throw new Error(
        "Only completed assessments or sampled findings can be overridden: " + change.recordId,
      );
    const grade = entry.data.grade;
    const lint = entry.data.kind === "lint";
    if (
      lint &&
      grade &&
      (verdict === "matched" || verdict === "unmatched" || verdict === "unknown")
    ) {
      const matched = verdict === "matched";
      if (matched && (!entry.data.positive || !grade.reports))
        throw new Error(
          "A matched report needs a positive fixture and a reported diagnostic: " + entry.id,
        );
      grade.confirmed = verdict !== "unknown";
      grade.matchedReports = matched ? 1 : 0;
      grade.verdict = !grade.confirmed ? "unknown" : grade.reports ? "positive" : "negative";
      grade.passed = grade.confirmed && (entry.data.positive ? matched : !grade.reports);
      grade.reason = change.reason;
    } else if (
      !lint &&
      (verdict === "pass" || verdict === "fail") &&
      (grade || typeof entry.data.goalPassed === "boolean")
    ) {
      const passed = verdict === "pass";
      if (grade) {
        grade.passed = passed;
        grade.reason = change.reason;
      }
      if (typeof entry.data.goalPassed === "boolean") entry.data.goalPassed = passed;
    } else if (!lint && verdict && typeof verdict === "object" && !Array.isArray(verdict)) {
      // Human judgments may correct AST/range grading. Objective observations (timestamps, tests, bytes) retain their measured values.
      const fields = Object.entries(verdict);
      if (!fields.length) throw new Error("Empty override: " + entry.id);
      for (const [field, value] of fields) {
        if (typeof value !== "boolean") throw new Error("Override expects a boolean: " + field);
        if (field === "goalPassed" && (grade || typeof entry.data.goalPassed === "boolean")) {
          if (grade) {
            grade.passed = value;
            grade.reason = change.reason;
          }
          if (typeof entry.data.goalPassed === "boolean") entry.data.goalPassed = value;
        } else if (
          ["outsideFile", "outsideTarget"].includes(field) &&
          typeof entry.data[field] === "boolean"
        ) {
          entry.data[field] = value;
        } else throw new Error("Unsupported assessment field for " + entry.id + ": " + field);
      }
    } else {
      throw new Error("Unsupported overrideVerdict for " + change.recordId);
    }
  }
  return [...reviewed.values()];
}

const json = (data: unknown) => JSON.stringify(data, null, 2);
const mdCell = (s: string) => s.replaceAll("|", "\\|").replace(/\r?\n/g, " ");
function block(s: string, language = "") {
  const fence = "`".repeat(Math.max(3, ...[...s.matchAll(/`+/g)].map((m) => m[0].length + 1)));
  return `${fence}${language}\n${s}\n${fence}`;
}
async function atomicFile(path: string, content: string) {
  const temp = path + "." + randomUUID() + ".tmp";
  try {
    await writeFile(temp, content);
    await rename(temp, path);
  } finally {
    await rm(temp, { force: true });
  }
}
function recordLink(e: Entry) {
  return `[${e.id}](records/${encodeURIComponent(e.id)}.json)`;
}
function gradeNote(grade?: Grade) {
  return grade ? `${grade.passed ? "충족" : "미충족"} (${grade.reason})` : "";
}
function reviewDocument(entries: Entry[], overrides: Override[]) {
  const lines = [
    "# 실행별 검토 기록",
    "",
    "각 항목에서 체크포인트 JSON을 열면 실행 조건, 도구 출력과 오류를 확인할 수 있습니다. 전후 코드와 패치는 실행에서 수집된 경우 함께 표시합니다.",
    "",
    "## 재평가 방법",
    "",
    "이 문서를 검토하고 manual-overrides.json 배열에 recordId, overrideVerdict, reason을 기록합니다. 변환의 AST 목표는 pass 또는 fail, 진단의 정답 일치는 matched, unmatched 또는 unknown을 사용합니다. 범위 외 변경 판정은 overrideVerdict 객체의 outsideFile, outsideTarget에 참이나 거짓을 씁니다. 추출한 오픈소스 진단은 oss-review.md에 나온 항목 ID와 valid 또는 false-positive를 사용합니다.",
    "",
    "예를 들어 변환 목표가 충족됐음을 사람이 확인하면 해당 실행의 ID와 함께 아래 형태로 기록합니다. reason에는 대조한 코드 위치와 이유를 적습니다.",
    "",
    block(
      json([{ recordId: "<실행 ID>", overrideVerdict: "pass", reason: "<대조한 근거>" }]),
      "json",
    ),
    "",
    "exp:regrade 후 summary.json의 auto와 reviewed에서 두 집계를 비교할 수 있습니다. 판정 보정은 측정 시간과 테스트 출력에 영향을 주지 않습니다.",
    "",
  ];
  for (const e of entries) {
    const d = e.data;
    lines.push(
      `## ${recordLink(e)}`,
      "",
      `실험 ${e.exp}, ${e.condition}, ${e.caseId}, ${e.round}회차. 상태 ${e.status}.`,
      "",
    );
    if (e.reason) lines.push(block(e.reason), "");
    if (typeof d.sourceId === "string")
      lines.push(`기준 실행 [${d.sourceId}](records/${encodeURIComponent(d.sourceId)}.json)`, "");
    if (e.id === "e1-gate" && d.checks) {
      lines.push(
        "| 검사 | 통과한 사례 |",
        "| --- | --- |",
        ...d.checks.map((check) => `| ${mdCell(check.name)} | ${check.passed}/${check.total} |`),
        "",
      );
    }
    if (e.explicitSkip) {
      lines.push(
        "프로토콜 정상 종료. 일부 또는 전체 대상에서 적용 전제 부재를 명시했습니다. 하네스 원판정 " +
          gradeNote(e.rawGrade) +
          ".",
        "",
      );
    }
    if (d.grade) lines.push("자동 판정 " + gradeNote(d.grade), "");
    const override = overrides.find((o) => o.recordId === e.id);
    if (override)
      lines.push(`사람 판정 ${JSON.stringify(override.overrideVerdict)}. ${override.reason}`, "");
    if (e.exp === 6) continue;
    for (const [phase, files] of [
      ["원본", d.beforeFiles],
      ["실행 후", d.afterFiles],
    ] as const) {
      if (!files) continue;
      for (const [file, source] of Object.entries(files)) {
        if (phase === "실행 후" && source === d.beforeFiles?.[file]) continue;
        lines.push(`### ${phase} ${file}`, "", block(source, file.endsWith(".ts") ? "ts" : ""), "");
      }
    }
    if (typeof d.diff === "string")
      lines.push(d.diff ? block(d.diff, "diff") : "저장된 패치의 변경 줄이 없습니다.", "");
    if (d.output?.diagnostics)
      lines.push("진단 및 근거", "", block(json(d.output.diagnostics), "json"), "");
    if (!d.grade) {
      const scalars = Object.fromEntries(
        Object.entries(d).filter(([, v]) => typeof v === "boolean" || typeof v === "number"),
      );
      if (Object.keys(scalars).length) lines.push(block(json(scalars), "json"), "");
    }
  }
  return lines.join("\n");
}

function ossDocument(entries: Entry[], sample: ReviewSample[]) {
  const lines = [
    "# 외부 저장소 진단 검토",
    "",
    "보고 수가 30건을 넘으면 저장소와 규칙 조합별로 층을 나눕니다. 각 층에서 진단 내용의 SHA-256 순으로 한 건씩 번갈아 뽑습니다. 표본 유효율은 검토를 마친 항목 중 유효한 항목의 비율입니다.",
    "",
  ];
  for (const e of entries.filter((e) => e.exp === 6 && e.condition === "lint")) {
    const size = e.data.diagnostics?.length;
    lines.push(
      `- ${recordLink(e)} (${e.status}), ${size === undefined ? "보고 수 미측정" : "보고 " + size + "건"}, 검토 대상 ${sample.filter((s) => s.entry.id === e.id).length}건`,
    );
    if (e.reason) lines.push("", "  " + mdCell(e.reason));
  }
  lines.push(
    "",
    "검토 결과는 manual-overrides.json에 아래 형태로 입력합니다.",
    "",
    block(
      json([
        { recordId: "<아래 항목 ID>", overrideVerdict: "valid", reason: "<유효 판정의 코드 근거>" },
      ]),
      "json",
    ),
    "",
  );
  if (!sample.length) lines.push("현재 검토 대상이 없습니다.", "");
  for (const s of sample) {
    lines.push(
      `## ${s.id}`,
      "",
      `저장소 ${s.entry.caseId}. ${recordLink(s.entry)}. 판정 ${s.verdict ?? "검토 대기"}.`,
      "",
      s.finding.rules.map((r) => r.rule).join(", ") + " (" + s.finding.severity + ")",
      "",
      s.finding.message,
      "",
    );
    if (s.reason) lines.push(s.reason, "");
    lines.push(
      block(json({ locations: s.finding.locations, evidence: s.finding.evidence }), "json"),
      "",
    );
    const shown = new Set<string>();
    for (const loc of [...s.finding.locations, ...s.finding.evidence]) {
      const key = loc.path + ":" + loc.line;
      const source = s.entry.data.beforeFiles?.[loc.path];
      if (!source || shown.has(key)) continue;
      shown.add(key);
      const start = Math.max(0, loc.line - 4);
      const context = source
        .split(/\r?\n/)
        .slice(start, loc.line + 3)
        .map((line, i) => `${start + 1 + i}  ${line}`);
      lines.push(key, "", block(context.join("\n")), "");
    }
  }
  return lines.join("\n");
}

export async function writeReports(runDir: string): Promise<void> {
  const names = (await readdir(join(runDir, "records")))
    .filter((name) => name.endsWith(".json"))
    .sort();
  const entries: Entry[] = [];
  for (const name of names) {
    const e: Entry = JSON.parse(await readFile(join(runDir, "records", name), "utf8"));
    if (e.id + ".json" !== name || !["ok", "failed", "blocked"].includes(e.status) || !e.data)
      throw new Error("Invalid checkpoint: " + name);
    entries.push(interpretCase(e));
  }
  const fixtures: { caseId: string; category: string; positive?: boolean }[] = JSON.parse(
    await readFile(resolve(import.meta.dirname, "../cases/ground-truth.json"), "utf8"),
  );
  const lookup = new Map(fixtures.map((c) => [c.caseId, c]));
  const overridesPath = join(runDir, "manual-overrides.json");
  try {
    await writeFile(overridesPath, "[]\n", { flag: "wx" });
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "EEXIST") throw error;
  }
  const overrides: Override[] = JSON.parse(await readFile(overridesPath, "utf8"));
  if (!Array.isArray(overrides)) throw new Error("manual-overrides.json must contain an array");
  const sample = sampleFindings(entries);
  let formatterGate: "factory" | "shared-indent" = "factory";
  try {
    const protocol = JSON.parse(await readFile(join(runDir, "protocol.json"), "utf8"));
    if (!["factory", "shared-indent"].includes(protocol.formatterGate))
      throw new Error("Invalid formatterGate in protocol.json");
    formatterGate = protocol.formatterGate;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
  }
  const auto = metrics(entries, sample, lookup, formatterGate);
  const corrected = applyOverrides(entries, sample, overrides);
  const reviewed = metrics(corrected, sample, lookup, formatterGate);
  const counts = { ok: 0, failed: 0, blocked: 0 };
  const reasons = new Map<string, number>();
  for (const e of entries) {
    counts[e.status]++;
    if (e.status === "blocked" && e.reason) reasons.set(e.reason, (reasons.get(e.reason) ?? 0) + 1);
  }
  const blockers = [...reasons]
    .map(([reason, count]) => ({ reason, count }))
    .sort((a, b) => b.count - a.count);
  const runId = basename(runDir);
  const explicitSkipCount = entries.filter((e) => e.explicitSkip).length;
  const summary = {
    runId,
    counts,
    explicitSkipCount,
    blockers,
    auto,
    reviewed,
    overrideCount: overrides.length,
  };
  const table = [
    "# 정량 평가 결과",
    "",
    `실행 ${runId}. 하네스 완료 ${counts.ok}건, 하네스 실패 ${counts.failed}건 (이 중 명시적 비적용으로 프로토콜 정상 종료 ${explicitSkipCount}건), 실행 보류 ${counts.blocked}건. 사람 판정 ${overrides.length}건.`,
    "",
    "합성 진단 및 대표 표본에서 CLI가 정상 종료했고, 오류 없이 모든 대상 파일의 결과를 반환했으며, 건너뛴 대상에 비적용 이유를 명시하면 프로토콜 정상 종료로 집계합니다. E22-5와 E24-4에는 모든 대상에 규칙을 적용한 건수도 따로 표시합니다. 명시적 비적용으로 진단이 없으면 음성 사례는 정답, 양성 사례는 미탐입니다. E24-1의 시간 및 E24-2의 진단 집합 일치율에는 이러한 정상 종료도 포함합니다. 원자료의 failed에는 전체 적용 기준을 충족하지 않은 건이 포함됩니다.",
    "",
    "비율에는 분자와 분모, 중앙값에는 정상 완료 표본 수를 표시합니다. 보류 건은 호출 시도 분모에서 제외합니다. 정확도와 목표 충족률은 실행 실패를 성공 분자에서 제외하며, 두 실행의 일치율은 동일 입력에서 완료된 모든 쌍으로 계산합니다. 타입 검사, 단위 테스트 및 복원처럼 별도 검증이 필요한 지표의 분모는 해당 검증 결과가 있는 사례입니다.",
    "",
    "[실행별 근거](review.md) / [외부 진단 검토](oss-review.md) / [체크포인트](records/)",
    "",
  ];
  if (blockers.length)
    table.push(
      "## 실행 보류 사유",
      "",
      ...blockers.map((b) => `- ${b.count}건. ${mdCell(b.reason)}`),
      "",
    );
  const csv: string[][] = [
    [
      "slot",
      "metric",
      "assessment",
      "label",
      "unit",
      "value",
      "numerator",
      "denominator",
      "n",
      "display",
    ],
  ];
  for (const [id, metric] of Object.entries(auto)) {
    const adjusted = reviewed[id];
    table.push(
      `## ${id} ${metric.title}`,
      "",
      "| 항목 | 자동 판정 | 검토 반영 |",
      "| --- | --- | --- |",
    );
    for (const [index, row] of metric.rows.entries())
      table.push(
        `| ${mdCell(row.label)} | ${mdCell(row.display)} | ${mdCell(adjusted.rows[index].display)} |`,
      );
    if (!metric.rows.length) table.push("| 측정 | 미측정 | 미측정 |");
    table.push("");
    for (const [name, result] of [
      ["auto", metric],
      ["reviewed", adjusted],
    ] as [string, Metric][]) {
      for (const row of result.rows)
        csv.push([
          id,
          result.title,
          name,
          row.label,
          row.unit,
          String(row.value ?? ""),
          String(row.numerator ?? ""),
          String(row.denominator ?? ""),
          String(row.n ?? ""),
          row.display,
        ]);
    }
  }
  const csvText =
    csv.map((row) => row.map((x) => '"' + x.replaceAll('"', '""') + '"').join(",")).join("\n") +
    "\n";
  await Promise.all([
    atomicFile(join(runDir, "summary.json"), json(summary) + "\n"),
    atomicFile(join(runDir, "summary.csv"), csvText),
    atomicFile(join(runDir, "summary.md"), table.join("\n")),
    atomicFile(join(runDir, "review.md"), reviewDocument(entries, overrides)),
    atomicFile(join(runDir, "oss-review.md"), ossDocument(entries, sample)),
  ]);
}
