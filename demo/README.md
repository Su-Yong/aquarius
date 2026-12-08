# Aquarius 라이브 데모: 주문 보고서 모듈

주문 보고서 내보내기 도메인을 4개의 TypeScript 파일로 구성한 시연 프로젝트입니다. `tsc`, `oxlint`, `oxfmt` 검사를 모두 통과하는 코드에 `aqlint`와 `aqfmt`를 차례로 실행하여 다음 내용을 확인합니다.

- `aqlint`가 기존 정적 분석 도구에서 잡히지 않는 의미 결함 3건을 찾아내고, 결함이 없는 나머지 3개 파일에서는 오탐을 내지 않습니다.
- `aqfmt`가 코드의 실행 결과를 그대로 유지하면서 중첩된 분기, 긴 조건식, 붙어 있는 문장 블록을 설정한 규칙에 맞게 정리합니다.
- 변환 후에도 단위 테스트와 변환 전과 후의 동작을 비교하는 테스트가 모두 통과하며, `--undo` 명령으로 직전 상태를 복원하고 옵션 값만 바꾸어 반대 스타일로도 변환할 수 있습니다.

---

## 프로젝트 구성과 적용 규칙

### 디렉터리 구조

| 경로 | 설명 |
| --- | --- |
| `src/` | 라이브 시연에서 직접 진단하고 변환하며 `--undo`로 복원하는 작업 폴더입니다. 초기 상태는 `before/`와 내용이 같습니다. |
| `before/` | 변환하기 전 원본 소스 4개 파일을 보관합니다. |
| `after/` | `aqfmt`(`@aqtools/codex`, `serviceTier: "ultrafast"`)를 실제로 실행한 결과 4개 파일을 보관합니다. |
| `tests/report-export.test.ts` | `src/` 코드의 동작을 검증하는 단위 테스트입니다. |
| `tests/before-after.test.ts` | `before/`와 `after/` 4개 파일이 같은 입력에 대해 같은 결과를 내는지 비교하는 테스트입니다. `NaN` 같은 경계값도 함께 검증합니다. |

### 적용한 규칙

`aqlint` 설정(`.aqlintrc.json`)에는 의미 결함을 찾는 규칙 3가지를 등록했습니다.

- `aquarius/contracts/no-input-mutation`: 함수 계약에 어긋나게 입력 데이터를 제자리에서 변경하는 코드를 찾습니다.
- `aquarius/resource/release-on-exit`: 예외가 발생하는 경로를 포함해 모든 종료 경로에서 열린 리소스가 닫히는지 검사합니다.
- `aquarius/error/no-failure-as-success`: 예외나 실패가 일어났는데도 성공 응답을 반환하는 패턴을 찾습니다.

`aqfmt` 설정(`.aqfmtrc.json`)에는 실행 결과를 바꾸지 않고 코드 구조를 다듬는 규칙 3가지를 등록했습니다.

- `aquarius/control-flow/exit-style` (`prefer: "early-return"`, `minNestingDepth: 2`): 2단계 이상 중첩된 조건문을 가드 절과 조기 반환으로 풀어냅니다.
- `aquarius/expressions/condition-readability` (`prefer: "named-variables"`, `minClauses: 3`): 조건 절이 3개 이상 이어지는 복합 조건식을 뜻이 드러나는 지역 변수로 꺼냅니다.
- `aquarius/structure/organize-blocks` (`reorder: "none"`, `minLines: 4`): 문장 실행 순서는 그대로 두고, 논리 단위가 바뀌는 자리에 빈 줄을 넣어 구분합니다.

### 파일별 역할과 시연 포인트

| 파일 | 역할 | `aqlint` 진단 결과 | `aqfmt` 변환 내용 |
| --- | --- | --- | --- |
| `report-export.ts` | 보고서 제목을 검증하고 CSV 파일로 기록하는 대표 모듈입니다. | 결함 3건 검출 | `reportTitle`의 중첩 분기를 조기 반환으로 풀고 `canExport` 변수를 추출했습니다. `writeOrderReport`에는 단계별 빈 줄을 넣었습니다. |
| `report-discount.ts` | 회원 등급과 시즌 여부에 따라 할인율과 세후 정산 금액을 계산합니다. | 결함 0건 (오탐 없음) | 3단 할인 분기를 평탄화하고 Gold와 Silver 조건을 변수로 꺼냈습니다. 정산 계산 단계도 빈 줄로 나누었습니다. |
| `report-summary.ts` | 지역별 주문을 집계하고 임원 요약 배너 문자열을 만듭니다. | 결함 0건 (오탐 없음) | 중첩된 가드 조건을 하나로 합쳐 조기 반환으로 바꾸고 `meetsExecutiveTarget` 변수를 추출했습니다. 집계 루프에 빈 줄을 넣었습니다. |
| `report-delivery.ts` | 발송 채널(`pager`, `email`, `archive`, `skip`)을 고르고 알림 문구를 만듭니다. | 결함 0건 (오탐 없음) | 4단계 중첩 분기를 최대 1단계로 평탄화하고 `shouldPage` 변수를 추출했습니다. 알림 문자열 조립 단계를 빈 줄로 나누었습니다. |

---

## 1. `aqlint` 의미 결함 진단 내용 (`report-export.ts`)

`report-export.ts`는 `tsc`, `oxlint`, `oxfmt` 검사를 모두 통과합니다. 그러나 `writeOrderReport` 함수에는 주석에 적힌 계약과 어긋나는 의미 결함 3건이 들어 있습니다. `aqlint`는 함수의 JSDoc 계약과 제어 흐름을 함께 분석해 아래 3건을 찾아냅니다.

| 검출 규칙 | 문제 코드 (`before/report-export.ts`) | 결함 원인 |
| --- | --- | --- |
| `contracts/no-input-mutation` | `report.rows.sort(...)` | JSDoc에 `report.rows`를 변경하지 않는다고 명시했지만, `Array.prototype.sort`가 호출자가 넘긴 원본 배열을 제자리에서 정렬합니다. |
| `resource/release-on-exit` | `writer.write(...)` 뒤의 `writer.close()` | `write()`에서 예외가 발생하면 `close()`를 거치지 않고 `catch` 블록으로 넘어가 열린 라이터 리소스가 닫히지 않습니다. |
| `error/no-failure-as-success` | `catch { return { ok: true, written: 0 }; }` | 쓰기 도중 예외가 발생했는데도 `ok: true`를 반환해 실패 사실을 호출자에게 숨깁니다. |

나머지 3개 파일(`report-discount.ts`, `report-summary.ts`, `report-delivery.ts`)에는 의미 결함이 없으며, 전체 파일에 `aqlint`를 실행해도 오탐은 나오지 않습니다.

---

## 2. `aqfmt` 변환 전과 후 좌우 비교

4개 파일의 변환 전(`before/`) 코드와 변환 후(`after/`) 코드를 좌우로 나란히 비교했습니다. 각 표 아래에 어떤 규칙으로 어느 부분이 바뀌었는지 정리했습니다.

### 2-1. `report-export.ts`: 보고서 제목 검증과 CSV 내보내기

상단의 인터페이스 선언(`ReportRow`, `Report`, `ReportWriter`, `WriteReportResult`)은 변경된 부분이 없어 핵심 함수 2개만 비교합니다.

<table>
<tr>
<th width="50%">변환 전 (<code>before/report-export.ts</code>)</th>
<th width="50%">변환 후 (<code>after/report-export.ts</code>)</th>
</tr>
<tr>
<td valign="top">

```ts
export function reportTitle(report: Report): string {
  if (report.enabled) {
    if (report.approved && !report.archived && report.rows.length > 0) {
      return report.title.trim();
    }
  }
  return "";
}

/**
 * Export sorted report rows without mutating report.rows.
 * The caller of open owns the writer and must close it on every exit path.
 * Return ok: true only when writing completes without error.
 */
export function writeOrderReport(report: Report, open: () => ReportWriter): WriteReportResult {
  const title = reportTitle(report);
  if (!title) {
    return { ok: false, written: 0 };
  }
  try {
    const ordered = report.rows.sort((left, right) => left.amount - right.amount);
    const writer = open();
    const lines = ordered.map((row) => `${row.orderId},${row.region},${row.amount}`);
    writer.write(`${title}\n${lines.join("\n")}`);
    writer.close();
    return { ok: true, written: lines.length };
  } catch {
    return { ok: true, written: 0 };
  }
}
```

</td>
<td valign="top">

```ts
export function reportTitle(report: Report): string {
  if (!report.enabled) {
    return "";
  }

  const canExport = report.approved && !report.archived && report.rows.length > 0;
  if (!canExport) {
    return "";
  }

  return report.title.trim();
}

/**
 * Export sorted report rows without mutating report.rows.
 * The caller of open owns the writer and must close it on every exit path.
 * Return ok: true only when writing completes without error.
 */
export function writeOrderReport(report: Report, open: () => ReportWriter): WriteReportResult {
  const title = reportTitle(report);
  if (!title) {
    return { ok: false, written: 0 };
  }

  try {
    const ordered = report.rows.sort((left, right) => left.amount - right.amount);

    const writer = open();

    const lines = ordered.map((row) => `${row.orderId},${row.region},${row.amount}`);

    writer.write(`${title}\n${lines.join("\n")}`);
    writer.close();

    return { ok: true, written: lines.length };
  } catch {
    return { ok: true, written: 0 };
  }
}
```

</td>
</tr>
</table>

변경 내용:

- `reportTitle` 조기 반환 (`exit-style`): 2단계로 중첩된 `if (report.enabled) { if (...) }` 구조를 `if (!report.enabled) return "";` 가드 절로 풀어냈습니다.
- `reportTitle` 조건 변수 추출 (`condition-readability`): 3개 절로 이어진 `report.approved && !report.archived && report.rows.length > 0` 조건을 `canExport` 지역 변수로 꺼내 의미를 드러냈습니다.
- `writeOrderReport` 블록 정리 (`organize-blocks`): 제목 검증, 행 정렬, 라이터 열기, CSV 행 생성, 쓰기와 닫기, 결과 반환 사이에 빈 줄을 넣어 각 단계를 구분했습니다.
- 동작 보존 확인: `aqfmt`는 실행 결과를 바꾸지 않는 포매터입니다. `aqlint`가 지적한 3건의 의미 결함(`rows.sort`, `writer.close()`, `ok: true`)을 임의로 고치지 않고 원래 동작을 그대로 유지합니다.

---

### 2-2. `report-discount.ts`: 할인율과 세후 정산 금액 계산

<table>
<tr>
<th width="50%">변환 전 (<code>before/report-discount.ts</code>)</th>
<th width="50%">변환 후 (<code>after/report-discount.ts</code>)</th>
</tr>
<tr>
<td valign="top">

```ts
export function discountRate(row: ReportRow, tier: MemberTier, seasonalOpen: boolean): number {
  if (row.amount > 0) {
    if (tier === "gold" && row.priority && seasonalOpen && row.amount >= 50000) {
      return 0.15;
    } else {
      if (tier === "silver" && seasonalOpen && row.amount >= 30000) {
        return 0.08;
      }
    }
  }
  return 0;
}

export function netOrderAmount(
  row: ReportRow,
  tier: MemberTier,
  seasonalOpen: boolean,
  taxExempt: boolean,
): number {
  if (row.amount <= 0) {
    return 0;
  }
  const rate = discountRate(row, tier, seasonalOpen);
  const discounted = Math.round(row.amount * (1 - rate));
  const tax = taxExempt ? 0 : Math.round(discounted * 0.1);
  const settled = discounted + tax;
  return settled;
}
```

</td>
<td valign="top">

```ts
export function discountRate(row: ReportRow, tier: MemberTier, seasonalOpen: boolean): number {
  if (!(row.amount > 0)) {
    return 0;
  }

  const qualifiesForGoldDiscount = tier === "gold" && row.priority && seasonalOpen && row.amount >= 50000;
  if (qualifiesForGoldDiscount) {
    return 0.15;
  }

  const qualifiesForSilverDiscount = tier === "silver" && seasonalOpen && row.amount >= 30000;
  if (qualifiesForSilverDiscount) {
    return 0.08;
  }

  return 0;
}

export function netOrderAmount(
  row: ReportRow,
  tier: MemberTier,
  seasonalOpen: boolean,
  taxExempt: boolean,
): number {
  if (row.amount <= 0) {
    return 0;
  }

  const rate = discountRate(row, tier, seasonalOpen);
  const discounted = Math.round(row.amount * (1 - rate));

  const tax = taxExempt ? 0 : Math.round(discounted * 0.1);
  const settled = discounted + tax;

  return settled;
}
```

</td>
</tr>
</table>

변경 내용:

- `discountRate` 조기 반환과 `NaN` 동작 보존 (`exit-style`): 3단계로 중첩된 `if`와 `else` 분기를 순차적인 조기 반환으로 평탄화했습니다. `row.amount > 0`을 뒤집을 때 `row.amount <= 0` 대신 `!(row.amount > 0)`를 사용해, `amount`에 `NaN`이 들어와도 원래 코드와 똑같이 `0`을 반환합니다.
- `discountRate` 조건 변수 추출 (`condition-readability`): 4개 절로 이루어진 Gold 할인 조건을 `qualifiesForGoldDiscount`로, 3개 절로 이루어진 Silver 할인 조건을 `qualifiesForSilverDiscount`로 명명했습니다.
- `netOrderAmount` 블록 정리 (`organize-blocks`): 입력 가드, 할인 적용, 세금과 정산액 계산, 결과 반환 사이에 빈 줄을 넣어 계산 흐름을 나누었습니다.

---

### 2-3. `report-summary.ts`: 지역별 주문 집계와 임원 요약 배너 생성

<table>
<tr>
<th width="50%">변환 전 (<code>before/report-summary.ts</code>)</th>
<th width="50%">변환 후 (<code>after/report-summary.ts</code>)</th>
</tr>
<tr>
<td valign="top">

```ts
export function summarizeRegion(rows: readonly ReportRow[], region: string): RegionSummary {
  const target = region.trim();
  if (target.length > 0) {
    if (rows.length > 0) {
      let count = 0;
      let subtotal = 0;
      let priorityCount = 0;
      for (const row of rows) {
        if (row.region === target) {
          count += 1;
          subtotal += row.amount;
          if (row.priority) {
            priorityCount += 1;
          }
        }
      }
      return { region: target, count, subtotal, priorityCount };
    }
  }
  return { region: target, count: 0, subtotal: 0, priorityCount: 0 };
}

export function executiveBanner(report: Report, targetSubtotal: number): string {
  if (report.enabled) {
    let total = 0;
    for (const row of report.rows) {
      total += row.amount;
    }
    if (report.approved && !report.archived && total >= targetSubtotal) {
      return `[MET] ${report.title.trim()} (${total})`;
    } else {
      return `[HOLD] ${report.title.trim()} (${total})`;
    }
  } else {
    return "[DISABLED]";
  }
}
```

</td>
<td valign="top">

```ts
export function summarizeRegion(rows: readonly ReportRow[], region: string): RegionSummary {
  const target = region.trim();
  if (!(target.length > 0) || !(rows.length > 0)) {
    return { region: target, count: 0, subtotal: 0, priorityCount: 0 };
  }

  let count = 0;
  let subtotal = 0;
  let priorityCount = 0;

  for (const row of rows) {
    if (row.region === target) {
      count += 1;
      subtotal += row.amount;

      if (row.priority) {
        priorityCount += 1;
      }
    }
  }

  return { region: target, count, subtotal, priorityCount };
}

export function executiveBanner(report: Report, targetSubtotal: number): string {
  if (!report.enabled) {
    return "[DISABLED]";
  }

  let total = 0;
  for (const row of report.rows) {
    total += row.amount;
  }

  const meetsExecutiveTarget = report.approved && !report.archived && total >= targetSubtotal;
  if (meetsExecutiveTarget) {
    return `[MET] ${report.title.trim()} (${total})`;
  }

  return `[HOLD] ${report.title.trim()} (${total})`;
}
```

</td>
</tr>
</table>

변경 내용:

- `summarizeRegion` 중첩 가드 병합 (`exit-style`): 2단계로 중첩된 `if (target.length > 0) { if (rows.length > 0) { ... } }`를 하나의 조기 반환 가드 `if (!(target.length > 0) || !(rows.length > 0))`로 합쳐 본문 들여쓰기를 2단계 줄였습니다.
- `summarizeRegion` 블록 정리 (`organize-blocks`): 누적 변수 선언, 집계 루프, 우선순위 분기, 결과 반환 사이에 빈 줄을 넣었습니다.
- `executiveBanner` 조기 반환과 조건 변수 추출 (`exit-style`, `condition-readability`): 비활성 상태(`[DISABLED]`)를 먼저 반환하도록 바꿔 불필요한 `else` 블록을 없애고, 3개 절로 이루어진 목표 달성 조건을 `meetsExecutiveTarget` 변수로 꺼냈습니다.

---

### 2-4. `report-delivery.ts`: 발송 채널 라우팅과 알림 문자열 포맷

<table>
<tr>
<th width="50%">변환 전 (<code>before/report-delivery.ts</code>)</th>
<th width="50%">변환 후 (<code>after/report-delivery.ts</code>)</th>
</tr>
<tr>
<td valign="top">

```ts
export function selectDeliveryChannel(
  report: Report,
  urgentWindow: boolean,
  recipientCount: number,
): DeliveryChannel {
  if (report.enabled) {
    if (recipientCount > 0) {
      if (report.archived) {
        return "archive";
      } else {
        if (report.approved && urgentWindow && report.rows.length >= 2) {
          return "pager";
        } else {
          return "email";
        }
      }
    }
  }
  return "skip";
}

export function formatDeliveryNotice(
  report: Report,
  channel: DeliveryChannel,
  recipientCount: number,
): string {
  if (channel === "skip" || recipientCount <= 0) {
    return "SKIP:0";
  }
  const cleanTitle = report.title.trim() || "Untitled";
  const priorityTotal = report.rows.filter((row) => row.priority).length;
  const header = `${channel.toUpperCase()}:${recipientCount}`;
  const summary = `${cleanTitle} (rows=${report.rows.length}, priority=${priorityTotal})`;
  return `${header} | ${summary}`;
}
```

</td>
<td valign="top">

```ts
export function selectDeliveryChannel(
  report: Report,
  urgentWindow: boolean,
  recipientCount: number,
): DeliveryChannel {
  if (!report.enabled || !(recipientCount > 0)) {
    return "skip";
  }

  if (report.archived) {
    return "archive";
  }

  const shouldPage = report.approved && urgentWindow && report.rows.length >= 2;
  if (shouldPage) {
    return "pager";
  }

  return "email";
}

export function formatDeliveryNotice(
  report: Report,
  channel: DeliveryChannel,
  recipientCount: number,
): string {
  if (channel === "skip" || recipientCount <= 0) {
    return "SKIP:0";
  }

  const cleanTitle = report.title.trim() || "Untitled";
  const priorityTotal = report.rows.filter((row) => row.priority).length;

  const header = `${channel.toUpperCase()}:${recipientCount}`;
  const summary = `${cleanTitle} (rows=${report.rows.length}, priority=${priorityTotal})`;

  return `${header} | ${summary}`;
}
```

</td>
</tr>
</table>

변경 내용:

- `selectDeliveryChannel` 4단 중첩 평탄화 (`exit-style`): 최대 4단계까지 깊어졌던 `if`와 `else` 분기를 `skip`, `archive`, `pager`, `email` 순서의 조기 반환으로 풀어내어 최대 중첩 깊이를 1단계로 줄였습니다.
- `selectDeliveryChannel` 조건 변수 추출 (`condition-readability`): 긴급 페이저 발송 조건(`report.approved && urgentWindow && report.rows.length >= 2`)을 `shouldPage` 변수로 꺼냈습니다.
- `formatDeliveryNotice` 블록 정리 (`organize-blocks`): 예외 가드, 입력 정제와 우선순위 집계, 헤더와 요약 문자열 조립, 최종 반환 사이에 빈 줄을 넣어 단계를 나누었습니다.

---

## 3. 5단계 라이브 시연 실행 명령 (`cd demo`)

### 1단계: 기존 정적 도구 통과와 기준 테스트 확인

`tsc`, `oxlint`, `oxfmt` 검사와 단위 테스트가 모두 통과하는지 먼저 확인합니다.

```powershell
pnpm exec tsc -p tsconfig.json --noEmit
pnpm exec oxlint src/report-export.ts src/report-discount.ts src/report-summary.ts src/report-delivery.ts
pnpm exec oxfmt --check src/report-export.ts src/report-discount.ts src/report-summary.ts src/report-delivery.ts
pnpm exec vitest run tests/report-export.test.ts
```

### 2단계: 의미 결함 진단 (`aqlint`)

정적 검사를 통과한 코드에서 `report-export.ts`의 의미 결함 3건만 검출되고, 나머지 3개 파일에서는 오탐이 나오지 않는지 확인합니다.

```powershell
# 대표 파일 단독 시연
node ..\packages\aqlint\dist\cli.mjs src/report-export.ts

# 4개 파일 전체 시연 (결함 3건, 오탐 0건 확인)
node ..\packages\aqlint\dist\cli.mjs
```

### 3단계: 동작 보존 변환과 동치성 검증 (`aqfmt`)

`aqfmt`로 코드를 변환한 뒤 단위 테스트와 `before/`와 `after/`의 동작을 비교하는 테스트가 모두 통과하는지 확인합니다.

```powershell
# 대표 파일 단독 변환 또는 4개 파일 전체 변환
node ..\packages\aqfmt\dist\cli.mjs src/report-export.ts
# node ..\packages\aqfmt\dist\cli.mjs

pnpm exec vitest run tests/report-export.test.ts
pnpm exec vitest run tests/before-after.test.ts
```

### 4단계: 직전 변환 복원 (`aqfmt --undo`)

변환 이력을 이용해 직전 상태로 되돌리고, `src/report-export.ts`가 `before/report-export.ts`와 바이트 단위로 일치하는지 확인합니다.

```powershell
node ..\packages\aqfmt\dist\cli.mjs --undo
git diff --no-index -- before/report-export.ts src/report-export.ts
```

### 5단계: 양방향 스타일 옵션 반전과 초기 상태 복구

`.aqfmtrc.json`에서 `"prefer": "early-return"`을 `"prefer": "single-exit"`으로 바꾼 뒤 3단계를 다시 실행하면, 반대 스타일로도 동작을 유지하면서 변환되는 것을 확인할 수 있습니다.

시연을 마친 뒤 `src/`를 초기 상태로 되돌리려면 아래 명령을 실행합니다.

```powershell
Copy-Item before\*.ts src\ -Force
```
