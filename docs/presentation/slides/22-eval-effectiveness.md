---
slide: 22
id: eval-effectiveness
section: 실험 및 평가
title: 정적 검사를 통과한 사례의 진단과 구조 변환
subtitle: 연구 질문 1. 진단 양성 9건과 음성 7건, 구조 변환 6건
layout: 범주별 비교
assets: []
---

## 핵심 메시지

정적 사전 검사를 통과한 합성 사례에서 위반 9/9건을 찾았다. 구조 변환 6건 중 5건이 목표에 도달했고, 기준 모델은 동작 변화 가능성이 있는 1건의 원본을 유지했다.

## 레이아웃 명세

16:9 화면 상단 12%에 제목과 핵심 수치를 둔다. 중앙 43%는 왼쪽 결과표와 오른쪽 계약 대조 두 카드로 나눈다. 하단 45%에는 `priceTicket`의 좌측 수정 전·우측 수정 후 코드를 같은 너비로 배치한다.

## 슬라이드 콘텐츠

### 정적 검사를 통과한 사례의 진단과 구조 변환

| 실험 1 · 효과성 | 결과 |
| --- | --- |
| 정적 사전 검사 통과 | 공백 2칸 **100% (22/22)** · Biome 기본 탭 **18.2% (4/22)** |
| 의미·계약 위반 재현율 / 아키텍처 위반 재현율 | **100% (6/6)** / **100% (3/3)** |
| 진단 정밀도 / 음성 오탐률 | **100% (9/9)** / **0% (0/7)** |
| 확정 판정률 / 전 파일 규칙 적용률 | **100% (16/16)** / **93.8% (15/16)** |
| 구조 변환 목표 충족률 | **83.3% (5/6)** · `fmt-04`는 `BEHAVIOR_PRESERVATION` 경고 후 원본 유지 |

**계약 대조 · `contracts/no-input-mutation`**

`lint-01` · 원본 보존 계약 위반 1건(`target.ts:3:3`).

```ts
/** Return sorted prices. Preserve the caller's order and values. */
export function sortedPrices(prices: number[]): number[] {
  return prices.sort((left, right) => left - right);
}
```

`lint-04` · 제자리 정렬 허용, 경고 0건.

```ts
/** Sort the supplied prices in place. All callers observe the revised order. */
export function sortPricesInPlace(prices: number[]): void {
  prices.sort((left, right) => left - right);
}
```

**구조 변환 · `fmt-01` · `control-flow/exit-style`**

**좌측 수정 전** · 중첩 분기 깊이 `maxIfDepth = 2`.

```ts
import { unit } from "./helper";

/** A blocked ticket costs zero. Members pay half the standard unit. */
export function priceTicket(blocked: boolean, member: boolean): number {
  let price = 0;
  if (!blocked) {
    if (member) { price = unit / 2; }
    else { price = unit; }
  }
  return price;
}

export function displayUnit(): number { return unit; }
```

**우측 수정 후** · `early-return` · `tsc --noEmit` 및 Vitest 단언 5/5 통과.

```ts
import { unit } from "./helper";

/** A blocked ticket costs zero. Members pay half the standard unit. */
export function priceTicket(blocked: boolean, member: boolean): number {
  if (blocked) return 0;
  if (member) return unit / 2;
  return unit;
}

export function displayUnit(): number { return unit; }
```

## 시각 및 데이터 슬롯

- 계약 대조는 두 사례의 1행 계약과 3행 `.sort()` 호출을 강조한다. 변환 대조는 좌측 중첩 블록과 우측 조기 반환을 강조한다.
- `priceTicket`의 JSDoc·공개 시그니처, 비대상 `displayUnit()`과 `helper.ts` 보존을 비교 하단에 표시한다. 코드 줄바꿈은 발표용으로 압축했다. [최종 보고서 §4.2 그림 3 및 §5.1 표 2](../../final-report-new/Aquarius_최종보고서_2020105627.md#51-합성-벤치마크-효과성-및-안전성-rq1-rq2)

## 발표 포인트(스피커 노트)

- 린터 3종과 공백 2칸 기준 포매터 3종은 22건을 모두 통과시켰다. Biome 기본 탭 결과는 들여쓰기 설정 차이를 보여 준다.
- 같은 `.sort()`도 원본을 보존하겠다는 약속을 어기면 위반이고, 제자리 정렬을 명시했으면 허용된다.
- `lint-10`은 적용 전제가 없다는 근거를 제시하고 완료했다. 그 결과 확정 판정은 16건, 전 파일 규칙 적용은 15건이다.
- `fmt-04`에서 `gpt-6.2-sol`은 사용자 정의 `map`·`Symbol.species`의 동작 변경 가능성을 우려해 `BEHAVIOR_PRESERVATION` 경고를 남기고 원본을 유지했다.

### 예상 Q&A

- 한 사례를 변환하지 못한 이유는? 배열 동작이 달라질 가능성을 모델이 보수적으로 해석했다. 실험 3의 다른 프로필에서는 같은 사례가 변환됐다.
