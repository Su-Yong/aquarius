---
slide: 15
id: method-provisional-update
section: 핵심 방법론
title: 스코프별 병렬 분석과 잠정 결과 갱신
subtitle: 파일 묶음 병렬 실행과 어댑터 특성에 맞춘 결과 수신 전략
layout: 분기 흐름도와 구현 발췌
assets: []
---

## 핵심 메시지

파일 스코프 규칙은 묶음 단위로 병렬 실행하고, 분석 도중 수신한 잠정 진행 상태와 최종 검증 결과를 엄격히 구분해 관리합니다.

## 레이아웃 명세

16:9 화면의 상단 18%에 제목과 핵심 메시지를 두고, 중앙 62%를 왼쪽 55% 스코프 분기 흐름도와 오른쪽 45% 동시성 제어 코드로 나눕니다. 하단 20%에는 두 어댑터의 결과 수신 방식 차이와 보정 후 검증 기록을 배치합니다.

## 슬라이드 콘텐츠

### 스코프별 병렬 분석과 잠정 결과 갱신

```mermaid
flowchart LR
    A{"활성 규칙의 스코프"} -->|파일 스코프만| B["파일 묶음 병렬 실행"]
    A -->|모듈이나 프로젝트 포함| C["전체 문맥 단일 요청"]
    B --> D{"최종 검증 통과"}
    C --> D
    D -->|완료| E["최종 결과 확정"]
    D -->|중단 또는 실패| F["미완료 스냅샷 기록"]
```

```ts
let nextGroup = 0;
const worker = async (): Promise<void> => {
  while (nextGroup < groups.length && !signal.aborted) {
    const index = nextGroup;
    nextGroup += 1;
    await runGroup(groups[index]!, index);
  }
};

await Promise.all(
  Array.from({ length: Math.min(options.maxConcurrency, groups.length) }, worker),
);
```

- `@aqtools/codex`는 분석 중 파일 및 규칙 진행 상태와 잠정 결과를 실시간으로 갱신하고, 중단 시 마지막 스냅샷을 미완료 상태로 남깁니다.
- `@aqtools/antigravity`는 11월 26일 중간 프레임 반복으로 최종 응답이 누락된 배치를 확인한 뒤, 중간 메시지 없이 최종 JSON만 요청하도록 보정했습니다.
- 보정 후 기록 응답을 재생한 `--check` 검증에서 파일 7건 검토, 변경 제안 5건, 실패 0건을 확인했습니다.

## 시각 및 데이터 슬롯

- 발췌 코드에서 `maxConcurrency` 상한 제어를, 흐름도에서 "미완료 스냅샷 기록" 분기를 강조합니다.
- 7건 검토, 5건 제안, 0건 실패 수치에는 "기록 응답 재생" 라벨을 붙여 실시간 라이브 측정 결과와 구분합니다.
- 발췌 출처: `packages/core/src/execution/batches.ts:208-219`.
- 근거: `packages/core/src/execution/runner.ts:106-117`, `packages/core/src/execution/analysis.ts:154-168`, `packages/codex/src/exec.ts:161-165`, `packages/antigravity/src/exec.ts:19-20`, `191-195`, 저장소 외부 개발 기록(`aquarius-project-history.ko.md` 제2절, 제4절).
