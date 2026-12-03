---
slide: 14
id: method-bidirectional-rules
section: 핵심 방법론
title: 옵션으로 제어하는 동작 보존 변환
subtitle: 양방향 포맷 규칙 v2와 실행 순서를 지키는 관심사 블록 정리
layout: 옵션 흐름도와 구현 발췌
assets: []
---

## 핵심 메시지

양방향 옵션으로 팀마다 다른 코드 스타일 방향을 선택할 수 있게 하고, 관심사 블록은 동작 보존이 확인되는 범위에서만 정리합니다.

## 레이아웃 명세

16:9 화면의 상단 18%에 제목과 핵심 메시지를 두고, 중앙 62%를 왼쪽 52% 양방향 옵션 흐름도와 오른쪽 48% 블록 정리 옵션 스키마 발췌로 나눕니다. 하단 20%에는 규칙 구성과 실행 순서 보존 제약을 정리합니다.

## 슬라이드 콘텐츠

### 옵션으로 제어하는 동작 보존 변환

```mermaid
flowchart LR
    A["control-flow/exit-style 옵션"] -->|early-return| B["조기 반환 구조"]
    A -->|single-exit| C["단일 종료점 구조"]
    B --> D["평가 순서와 정리 경로 보존"]
    C --> D
```

```ts
const optionsSchema = z.strictObject({
  order: nonEmptyStringArraySchema.optional(),
  reorder: z.enum(["none", "declarations", "concern"]).optional(),
  gap: intRangeSchema(0, 2).optional(),
  groupGap: intRangeSchema(0, 2).optional(),
  density: z.enum(["compact", "balanced", "spacious"]).optional(),
  minLines: intRangeSchema(2).optional(),
  unmatched: z.enum(["preserve", "end"]).optional(),
});
```

- 포맷 규칙 v2에서 정의한 구조화 옵션 규칙 47개에 `structure/organize-blocks`를 더해 총 48개 포맷 규칙을 제공합니다.
- `control-flow/exit-style`의 `prefer` 값만 바꾸면 조기 반환과 단일 종료점 가운데 원하는 방향으로 변환 정책을 뒤집을 수 있습니다.
- `structure/organize-blocks`의 기본값(`reorder: "none"`)은 실행 순서를 유지한 채 빈 줄만 조정하며, 재배치 시에는 의존성과 부작용, 예외 시점 보존을 요구합니다.

## 시각 및 데이터 슬롯

- 흐름도에서 두 변환 방향(`early-return`, `single-exit`)을 같은 비중으로 배치하고, 공통으로 수렴하는 "평가 순서와 정리 경로 보존" 조건을 강조합니다.
- 발췌 출처: `packages/rules/src/format/structure.ts:331-339`.
- 동작 제약 근거: `packages/rules/src/format/structure.ts:341-405`, `packages/rules/src/format/control-flow.ts:6-34`.
