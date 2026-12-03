import { createHash } from "node:crypto";

export interface Diagnostic {
  rules: { rule: string; severity: string }[];
  severity: string;
  message: string;
  locations: { path: string; line: number; column?: number }[];
  evidence: { path: string; line: number; message: string }[];
}

export interface Grade {
  passed: boolean;
  reason: string;
  confirmed?: boolean;
  matchedReports?: number;
  reports?: number;
  verdict?: string;
}

export interface RunData extends Record<string, unknown> {
  kind?: "lint" | "format";
  category?: string;
  positive?: boolean;
  grade?: Grade;
  checks?: { name: string; passed: number; total: number }[];
  cases?: number;
  passedCases?: number;
  alignedPassedCases?: number;
  beforeFiles?: Record<string, string>;
  afterFiles?: Record<string, string>;
  diff?: string;
  output?: {
    diagnostics?: Diagnostic[];
    fileResults?: { path: string; status: string; reason: string }[];
    skippedRules?: { ruleId: string; reason: string }[];
    errors?: unknown[];
    summary?: { activeRules: number; totalFiles: number };
  };
  consistencyKey?: string;
  elapsedMs?: number;
  ruleCount?: number;
  fileCount?: number;
  tool?: string;
  unknownCount?: number | null;
  goodApplied?: number;
  goodTotal?: number;
  diagnostics?: Diagnostic[];
  changedFiles?: string[];
  sourceFiles?: string[];
  checkProposedFiles?: string[];
  vitest?: { passed: number; failed: number; total: number; skipped: number };
}

export interface Entry {
  id: string;
  exp: number;
  caseId: string;
  condition: string;
  round: number;
  profile?: string;
  status: "ok" | "failed" | "blocked";
  reason?: string;
  elapsedMs: number;
  // Present only on the in-memory reporting view of a strict failed checkpoint.
  explicitSkip?: boolean;
  rawGrade?: Grade;
  data: RunData;
}

export function interpretCase(entry: Entry): Entry {
  const d = entry.data;
  const output = d.output;
  if (
    entry.status !== "failed" ||
    !(entry.exp === 1 || (entry.exp === 3 && entry.condition === "representative")) ||
    !d.grade ||
    (d.kind !== "lint" && d.kind !== "format") ||
    !output ||
    !d.beforeFiles ||
    typeof d.ruleId !== "string" ||
    d.timedOut !== false ||
    d.signal !== null ||
    !(d.exitCode === 0 || (d.kind === "lint" && d.exitCode === 1)) ||
    !Array.isArray(output.errors) ||
    output.errors.length ||
    output.summary?.activeRules !== 1 ||
    !Array.isArray(output.fileResults) ||
    !Array.isArray(output.skippedRules)
  )
    return entry;

  const requested =
    d.kind === "lint"
      ? Object.keys(d.beforeFiles).filter((path) => path.endsWith(".ts"))
      : [d.target];
  const files = output.fileResults;
  const skippedRules = output.skippedRules;
  const filePaths = new Set(files.map((f) => f.path));
  const skippedPaths = new Set(files.filter((f) => f.status === "skipped").map((f) => f.path));
  const expectedRule = "aquarius/" + d.ruleId;
  if (
    !requested.length ||
    requested.length !== output.summary.totalFiles ||
    files.length !== requested.length ||
    filePaths.size !== files.length ||
    !requested.every((p) => typeof p === "string" && filePaths.has(p)) ||
    files.some((f) => f.status !== "completed" && !(f.status === "skipped" && f.reason?.trim())) ||
    !skippedPaths.size ||
    skippedRules.length > 1 ||
    skippedRules.some((r) => r.ruleId !== expectedRule || !r.reason?.trim()) ||
    (skippedRules.length && skippedPaths.size !== files.length)
  )
    return entry;

  let grade = d.grade;
  let signatures: string[];
  if (d.kind === "lint") {
    const diagnostics = output.diagnostics;
    if (
      typeof d.positive !== "boolean" ||
      !Array.isArray(diagnostics) ||
      diagnostics.length !== grade.reports ||
      (d.exitCode === 1) !== diagnostics.length > 0 ||
      diagnostics.some(
        (item) =>
          !item.rules.length ||
          item.rules.some((r) => r.rule !== expectedRule) ||
          !item.locations.length ||
          item.locations.some((loc) => !filePaths.has(loc.path) || skippedPaths.has(loc.path)),
      )
    )
      return entry;
    grade = {
      ...grade,
      confirmed: true,
      verdict: diagnostics.length ? "positive" : "negative",
      passed: d.positive ? (grade.matchedReports ?? 0) > 0 : !diagnostics.length,
      reason:
        "프로토콜에서 모든 대상의 결론을 확인했습니다. 비적용 파일 " +
        skippedPaths.size +
        "개, 보고 " +
        diagnostics.length +
        "건입니다.",
    };
    signatures = diagnostics.flatMap((item) =>
      item.rules.flatMap((r) =>
        item.locations.map((loc) =>
          JSON.stringify([r.rule, r.severity, loc.path, loc.line, loc.column]),
        ),
      ),
    );
  } else {
    if (!d.afterFiles || !Array.isArray(d.changedFiles) || d.changedFiles.length) return entry;
    signatures = Object.entries(d.afterFiles).map((pair) => JSON.stringify(pair));
  }
  // Reconstruct the same normalized output-set digest that exp3 writes for full reviews.
  const consistencyKey = createHash("sha256")
    .update(JSON.stringify([...new Set(signatures)].sort()))
    .digest("hex");
  return { ...entry, explicitSkip: true, rawGrade: d.grade, data: { ...d, grade, consistencyKey } };
}

export const protocolComplete = (e: Entry) => e.status === "ok" || e.explicitSkip === true;

interface Row {
  label: string;
  display: string;
  value: number | null;
  unit: "ratio" | "count" | "ms";
  numerator?: number;
  denominator?: number;
  n?: number;
  series?: string;
  level?: number;
}

export interface Metric {
  title: string;
  display: string;
  rows: Row[];
}

export interface ReviewSample {
  id: string;
  entry: Entry;
  finding: Diagnostic;
  verdict?: "valid" | "false-positive";
  reason?: string;
}

const percent = (value: number) => (100 * value).toFixed(1).replace(/\.0$/, "");
function ratio(label: string, numerator: number, denominator: number): Row {
  const value = denominator ? numerator / denominator : null;
  const display =
    value === null ? "산출 불가 (분모 0건)" : `${percent(value)}% (${numerator}/${denominator})`;
  return { label, unit: "ratio", value, numerator, denominator, display };
}

function count(label: string, value: number | null, suffix = "건"): Row {
  return { label, unit: "count", value, display: value === null ? "미측정" : `${value}${suffix}` };
}

function median(label: string, entries: Entry[]): Row {
  const values = entries
    .flatMap((e) =>
      protocolComplete(e) && typeof e.data.elapsedMs === "number" ? [e.data.elapsedMs] : [],
    )
    .sort((a, b) => a - b);
  const n = values.length;
  const mid = Math.floor(n / 2);
  const value = n ? (values[mid] + values[Math.floor((n - 1) / 2)]) / 2 : null;
  return {
    label,
    unit: "ms",
    n,
    value,
    display: value === null ? "미측정 (n=0)" : `${+value.toFixed(1)} ms (n=${n})`,
  };
}

const attempted = (r: Entry) => r.status !== "blocked";
const completed = (r: Entry) => r.status === "ok";
function fraction(label: string, entries: Entry[], passes: (e: Entry) => boolean): Row {
  const tried = entries.filter(attempted);
  const row = ratio(label, tried.filter(passes).length, tried.length);
  if (entries.length > tried.length)
    row.display += `, 실행 보류 ${entries.length - tried.length}건`;
  return row;
}
function observed(label: string, entries: Entry[], key: string): Row {
  const values = entries.filter((e) => attempted(e) && typeof e.data[key] === "boolean");
  return ratio(label, values.filter((e) => e.data[key] === true).length, values.length);
}

function pairs(
  label: string,
  entries: Entry[],
  signature: (entry: Entry) => string | undefined,
): Row {
  const groups = new Map<string, string[]>();
  for (const e of entries.filter(protocolComplete)) {
    const key = signature(e);
    if (key === undefined) continue;
    const group = groups.get(e.caseId) ?? [];
    group.push(key);
    groups.set(e.caseId, group);
  }
  let same = 0;
  let total = 0;
  for (const values of groups.values()) {
    for (const [index, value] of values.entries()) {
      for (const previous of values.slice(0, index)) {
        total++;
        if (previous === value) same++;
      }
    }
  }
  return ratio(label, same, total);
}

type AddMetric = (slot: string, title: string, rows: Row[], summary?: string) => void;
type Fixtures = Map<string, { category: string; positive?: boolean }>;
type FormatterGate = "factory" | "shared-indent";
const isLint = (e: Entry) => e.caseId.startsWith("lint-");
const isFmt = (e: Entry) => e.caseId.startsWith("fmt-");
const hitGoal = (e: Entry) => protocolComplete(e) && e.data.grade?.passed === true;

function effectiveness(
  first: Entry[],
  fixtures: Fixtures,
  formatterGate: FormatterGate,
  add: AddMetric,
) {
  const matched = (e: Entry) => (e.data.grade?.matchedReports ?? 0) > 0;
  const lint = first.filter(isLint);
  const positive = (e: Entry) => e.data.positive ?? fixtures.get(e.caseId)?.positive;
  const category = (e: Entry) => e.data.category ?? fixtures.get(e.caseId)?.category;
  const gate = first.find((e) => e.id === "e1-gate")?.data;
  add("E22-1", "정적 도구 사전 게이트", [
    ratio(
      "기본 포맷" + (formatterGate === "factory" ? " (실행 기준)" : ""),
      gate?.passedCases ?? 0,
      gate?.cases ?? 0,
    ),
    ratio(
      "Biome 공백 들여쓰기" + (formatterGate === "shared-indent" ? " (실행 기준)" : ""),
      gate?.alignedPassedCases ?? 0,
      gate?.cases ?? 0,
    ),
  ]);
  for (const [slot, group, name] of [
    ["E22-2", "semantic", "의미 및 계약"],
    ["E22-3", "architecture", "아키텍처"],
  ]) {
    add(slot, name + " 위반 재현율", [
      fraction(
        "탐지",
        lint.filter((e) => positive(e) && category(e) === group),
        matched,
      ),
    ]);
  }
  const diagnostics = lint.filter(attempted);
  add("E22-4", "진단 정밀도 및 음성 오탐률", [
    ratio(
      "정밀도",
      diagnostics.reduce((s, e) => s + (e.data.grade?.matchedReports ?? 0), 0),
      diagnostics.reduce((s, e) => s + (e.data.grade?.reports ?? 0), 0),
    ),
    fraction(
      "음성 사례 중 보고",
      lint.filter((e) => positive(e) === false),
      (e) => (e.data.grade?.reports ?? 0) > 0,
    ),
  ]);
  add("E22-5", "전체 진단 판정률", [
    fraction("확정 (비적용 포함)", lint, (e) => e.data.grade?.confirmed === true),
    fraction("모든 파일에 규칙 적용", lint, completed),
    count("비적용 포함 정상 종료", lint.filter((e) => e.explicitSkip).length),
  ]);
  add("E22-6", "구조 변환 목표 충족률", [fraction("AST 충족", first.filter(isFmt), hitGoal)]);
}

function safety(second: Entry[], add: AddMetric) {
  const snapshots = second.filter((e) => e.condition === "snapshot");
  const partial = second.filter((e) => e.condition === "partial-apply");
  const executedPartial = partial.filter(
    (e) => attempted(e) && typeof e.data.goodApplied === "number",
  );
  const repairs = second.filter((e) =>
    ["line-offset", "stale-context", "overlap"].includes(e.condition),
  );
  add("E23-1", "타입 검사 통과율", [observed("tsc", snapshots, "typePassed")]);
  add("E23-2", "단위 테스트 통과율", [observed("Vitest", snapshots, "testPassed")]);
  add("E23-3", "파일 스코프 부분 적용", [
    ratio(
      "정상 파일 적용",
      executedPartial.reduce((s, e) => s + e.data.goodApplied!, 0),
      executedPartial.reduce((s, e) => s + (e.data.goodTotal ?? 3), 0),
    ),
    observed("충돌 파일 보존", partial, "conflictPreserved"),
    fraction(
      "배치 전체 성공",
      partial,
      (e) => e.data.goodApplied === 3 && e.data.conflictPreserved === true,
    ),
  ]);
  add("E23-4", "한 번의 충돌 복구 성공률", [
    fraction("복구", repairs, (e) => e.data.repaired === true),
  ]);
  add("E23-5", "undo 복원 및 편집 보호", [
    observed("바이트 일치", snapshots, "undoRestored"),
    observed("후속 편집 보호", snapshots, "undoProtected"),
    count(
      "첫 실행에 변환이 없어 복원 대상이 없는 사례",
      snapshots.filter((e) => e.status === "ok" && e.data.undo === null).length,
    ),
  ]);
}

function practicality(third: Entry[], add: AddMetric) {
  const reps = third.filter((e) => e.condition === "representative");
  const profiles = ["codex-low", "codex-medium", "agy-low"];
  const byProfile = (f: (group: Entry[], profile: string) => Row[]) =>
    profiles.flatMap((profile) =>
      f(
        reps.filter((e) => e.profile === profile),
        profile,
      ),
    );
  add(
    "E24-1",
    "실행 시간 중앙값",
    byProfile((rows, p) => [
      median(p + " 진단", rows.filter(isLint)),
      median(p + " 변환", rows.filter(isFmt)),
    ]),
  );
  for (const [slot, kind] of [
    ["E24-2", "lint"],
    ["E24-3", "format"],
  ]) {
    add(
      slot,
      kind === "lint" ? "진단 일관성 및 정확도" : "변환 일관성 및 충족률",
      byProfile((rows, p) => {
        const group = rows.filter(kind === "lint" ? isLint : isFmt);
        return [
          pairs(p + " 일치 쌍", group, (e) => e.data.consistencyKey),
          fraction(p + (kind === "lint" ? " 정확도" : " 충족률"), group, hitGoal),
        ];
      }),
    );
  }
  add(
    "E24-4",
    "실행 완료율",
    byProfile((rows, p) => [
      fraction(p + " 정상 종료", rows, protocolComplete),
      fraction(p + " 전체 적용", rows, completed),
      count(p + " 비적용 포함 정상 종료", rows.filter((e) => e.explicitSkip).length),
    ]),
  );
  for (const [slot, axis, title] of [
    ["E24-5", "axisA", "파일 수에 따른 실행 시간"],
    ["E24-6", "axisB", "규칙 수에 따른 실행 시간"],
  ]) {
    const groups = new Map<string, Entry[]>();
    for (const e of third.filter(
      (e) => e.condition === axis || (axis === "axisB" && e.condition === "stress"),
    )) {
      const group = groups.get(e.caseId) ?? [];
      group.push(e);
      groups.set(e.caseId, group);
    }
    const times: Row[] = [];
    for (const [id, group] of groups) {
      const match = /^(\d+)f-(.+)-(\d+)r$/.exec(id);
      const label = match
        ? `${match[2]} 파일 ${match[1]}개${Number(match[3]) ? ` 규칙 ${match[3]}개` : ""}`
        : id;
      times.push({
        ...median(label, group),
        series: match?.[2],
        level: match ? Number(match[axis === "axisA" ? 1 : 3]) : undefined,
      });
      if (group[0].condition === "stress") {
        const e = group[0];
        times.push(
          count(
            "377규칙 미확정",
            typeof e.data.unknownCount === "number" ? e.data.unknownCount : null,
          ),
        );
        if (e.status === "failed" && typeof e.data.elapsedMs === "number")
          times.push({
            label: "377규칙 실패까지 경과",
            unit: "ms",
            value: e.data.elapsedMs,
            n: 1,
            display: `${e.data.elapsedMs} ms (n=1)`,
          });
      }
    }
    const measured = times.filter(
      (r) => r.unit === "ms" && r.value !== null && !r.label.includes("실패"),
    ).length;
    add(slot, title, times, `실행 시간 측정 ${measured}/${groups.size}조건`);
  }
}

function ablation(fourth: Entry[], add: AddMetric) {
  const conditions = [...new Set(fourth.map((r) => r.condition))];
  const byCondition = (f: (rows: Entry[], c: string) => Row[]) =>
    conditions.flatMap((c) =>
      f(
        fourth.filter((r) => r.condition === c),
        c,
      ),
    );
  add(
    "E25-1",
    "규칙 준수율",
    byCondition((rows, c) => [fraction(c, rows, hitGoal)]),
  );
  add(
    "E25-2",
    "범위 외 수정률",
    byCondition((rows, c) => {
      const known = rows.filter(
        (e) =>
          attempted(e) &&
          typeof e.data.outsideFile === "boolean" &&
          typeof e.data.outsideTarget === "boolean",
      );
      return [
        ratio(
          c + " 전체",
          known.filter((e) => e.data.outsideFile || e.data.outsideTarget).length,
          known.length,
        ),
        observed(c + " 파일 이탈", known, "outsideFile"),
        observed(c + " 무관 영역", known, "outsideTarget"),
      ];
    }),
  );
  add(
    "E25-3",
    "최종 변경 일치율",
    byCondition((rows, c) => [
      pairs(c, rows, (e) =>
        e.data.afterFiles
          ? JSON.stringify(Object.entries(e.data.afterFiles).sort(([a], [b]) => a.localeCompare(b)))
          : undefined,
      ),
    ]),
  );
  add(
    "E25-4",
    "테스트 통과율",
    byCondition((rows, c) => [
      fraction(c, rows, (e) => completed(e) && e.data.testPassed === true),
    ]),
  );
}

function convergence(fifth: Entry[], add: AddMetric) {
  const repeated = fifth.filter((e) => e.condition === "convergence");
  for (const [slot, round] of [
    ["E26-1", 2],
    ["E26-2", 3],
  ] as const) {
    add(slot, `${round}회차 무변경률`, [
      fraction(
        "무변경",
        repeated.filter((e) => e.round === round),
        (e) => completed(e) && e.data.unchanged === true,
      ),
    ]);
  }
  const single = fifth.filter((e) => e.condition === "single-exit");
  const early = fifth.filter((e) => e.condition === "early-return");
  add("E26-3", "양방향 옵션 준수율", [
    fraction("단일 종료", single, (e) => completed(e) && e.data.goalPassed === true),
    fraction("조기 반환", early, (e) => completed(e) && e.data.goalPassed === true),
    fraction(
      "왕복 모두 준수",
      early,
      (e) =>
        completed(e) &&
        e.data.goalPassed === true &&
        single.some((s) => s.caseId === e.caseId && completed(s) && s.data.goalPassed === true),
    ),
  ]);
  add("E26-4", "왕복 후 보존", [
    observed("tsc", early, "typePassed"),
    observed("Vitest", early, "testPassed"),
    observed("동작 보존", early, "behaviorPreserved"),
    observed("합성 원본 바이트 일치", early, "originalBytesEqual"),
    observed("왕복 시작점 바이트 일치", early, "earlyBytesEqual"),
  ]);
}

function ossMetrics(sixth: Entry[], sample: ReviewSample[], add: AddMetric) {
  const lint = sixth.filter((e) => e.condition === "lint");
  const findings = lint.filter((e) => Array.isArray(e.data.diagnostics));
  const repoCoverage = fraction("저장소 분석 완료", lint, completed);
  const reviewed = sample.filter((item) => item.verdict);
  const verdicts = reviewed.filter((item) => item.verdict === "valid").length;
  const amount = findings.reduce((s, e) => s + e.data.diagnostics!.length, 0);
  const precisionRows = [
    count("보고", findings.length ? amount : null),
    count("검토 표본", findings.length ? sample.length : null),
    ratio("검토 진행", reviewed.length, sample.length),
    ratio("검토 표본 유효율", verdicts, reviewed.length),
    ratio("검토 표본 오탐 비율", reviewed.length - verdicts, reviewed.length),
    repoCoverage,
  ];
  const reviewStatus = !findings.length
    ? "진단 미측정"
    : !sample.length
      ? "보고 0건"
      : reviewed.length < sample.length
        ? `사람 검수 대기 (${reviewed.length}/${sample.length}건 검토)`
        : "사람 검수 완료";
  add(
    "E27-1",
    "외부 저장소 보고 및 사람 정밀도",
    precisionRows,
    `${reviewStatus}, 저장소 분석 완료 ${repoCoverage.display}${findings.length ? `, 보고 ${amount}건` : ""}${reviewed.length ? `, 유효 ${precisionRows[3].display}, 오탐 ${precisionRows[4].display}` : ""}`,
  );
  const oss = (condition: string, f: (e: Entry, repo: string) => Row[]) =>
    sixth
      .filter((e) => e.condition === condition)
      .flatMap((e) => {
        const state =
          e.status === "failed" ? " (부분 실행)" : e.status === "blocked" ? " (실행 보류)" : "";
        return f(e, e.caseId + state);
      });
  add(
    "E27-2",
    "외부 저장소 변환 및 원본 검사",
    oss("format", (e, p) => {
      const d = e.data;
      return [
        ratio(
          p + " 변경 파일",
          d.changedFiles?.length ?? 0,
          Array.isArray(d.changedFiles) ? (d.sourceFiles?.length ?? 0) : 0,
        ),
        count(p + " 추가", typeof d.addedLines === "number" ? d.addedLines : null, "줄"),
        count(p + " 삭제", typeof d.deletedLines === "number" ? d.deletedLines : null, "줄"),
        observed(p + " tsc", [e], "tscPassed"),
        observed(p + " Vitest 실행", [e], "vitestPassed"),
        ratio(p + " Vitest 사례", d.vitest?.passed ?? 0, d.vitest?.total ?? 0),
      ];
    }),
  );
  const extracts = sixth.filter((e) => e.condition === "extract");
  add("E27-3", "추출 설정 스키마와 일관성", [
    observed("스키마 유효", extracts, "schemaValid"),
    ...oss("extract", (e, p) => [
      ratio(
        p + " 변경 제안 파일",
        e.data.checkCompleted ? (e.data.checkProposedFiles?.length ?? 0) : 0,
        e.data.checkCompleted ? (e.data.sourceFiles?.length ?? 0) : 0,
      ),
    ]),
  ]);
}

export function metrics(
  entries: Entry[],
  sample: ReviewSample[],
  fixtures: Fixtures,
  formatterGate: FormatterGate,
): Record<string, Metric> {
  const result: Record<string, Metric> = {};
  const add = (id: string, title: string, rows: Row[], short?: string) => {
    result[id] = {
      title,
      rows,
      display: short ?? (rows.map((r) => `${r.label} ${r.display}`).join(", ") || "미측정"),
    };
  };
  const experiment = (n: number) => entries.filter((e) => e.exp === n);
  effectiveness(experiment(1), fixtures, formatterGate, add);
  safety(experiment(2), add);
  practicality(experiment(3), add);
  ablation(experiment(4), add);
  convergence(experiment(5), add);
  ossMetrics(experiment(6), sample, add);
  return result;
}
