---
slide: 14
id: method-bidirectional-rules
section: 핵심 방법론
title: 옵션으로 제어하는 동작 보존 변환
subtitle: 변환 방향 선택과 관심사 블록의 실행 순서 보존
layout: 양방향 흐름도와 옵션표
assets: []
---

## 핵심 메시지

양방향 규칙으로 팀이 선호하는 변환 방향을 정하고, 관심사 블록은 기본값에서 순서를 유지하며 빈 줄만 조정한다.

## 레이아웃 명세

16:9 화면 상단 20%에 제목과 핵심 메시지, 중앙 50%에 종료 방식 분기, 하단 30%에 관심사 블록 기본 옵션을 둔다.

## 슬라이드 콘텐츠

### 옵션으로 제어하는 동작 보존 변환

```mermaid
flowchart LR
    A["control-flow/exit-style"] -->|prefer: early-return| B["조기 반환"]
    A -->|prefer: single-exit| C["단일 종료점"]
    B --> D["평가 순서·자원 정리 보존"]
    C --> D
```

| 관심사 블록 규칙 | 기본 동작 |
| --- | --- |
| `structure/organize-blocks` · `reorder: "none"` | 실행 순서 유지 · 관심사 사이 빈 줄 조정 |

## 시각 및 데이터 슬롯

- 두 가지 `prefer` 방향을 같은 비중으로 놓고 보존 조건을 공유하는 연결을 표시한다.
- 옵션 구현은 `packages/rules/src/format/control-flow.ts`와 `packages/rules/src/format/structure.ts`에 있다. [최종 보고서 §3.5](../../final-report-new/Aquarius_최종보고서_2020105627.md)

## 발표 포인트(스피커 노트)

- 같은 `control-flow/exit-style` 규칙에서 옵션 한 줄로 조기 반환 또는 단일 종료점을 고른다.
- 어느 방향이든 조건의 평가 순서, 부작용, 예외와 자원 정리 경로를 보존하도록 요구한다.
- `structure/organize-blocks`의 기본값은 빈 줄만 정리한다. 재배치를 선택해도 의존성과 실행 동작을 보존할 수 있는 경우에 한정한다.
- 옵션을 반전하는 동작과 코드의 왕복 결과는 26번의 실험에서 따로 확인한다.

### 예상 Q&A

- 방향을 두 번 바꾸면 원래 파일과 항상 같아지는가? 왕복 바이트는 첫 조기 반환 결과를 시작점으로 비교했다. 정리 전 합성 원본도 따로 비교했다.
- 기본 블록 정리가 실행 순서를 바꿀 수 있는가? `reorder: "none"`은 문장 순서를 유지하고 관심사 사이의 빈 줄만 바꾼다.
