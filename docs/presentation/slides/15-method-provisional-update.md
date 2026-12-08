---
slide: 15
id: method-provisional-update
section: 핵심 방법론
title: 스코프별 병렬 분석과 잠정 결과 갱신
subtitle: 파일 묶음 병렬 실행과 최종 응답 확정
layout: 스코프 분기와 갱신 상태
assets: []
---

## 핵심 메시지

파일 규칙은 묶음으로 병렬 처리하며, 잠정 진행 정보와 검증된 최종 응답을 분리한다.

## 레이아웃 명세

16:9 화면 상단 20%에 제목과 핵심 메시지, 중앙 50%에 스코프 분기, 하단 30%에 세 결과 상태를 나란히 둔다.

## 슬라이드 콘텐츠

### 스코프별 병렬 분석과 잠정 결과 갱신

```mermaid
flowchart LR
    A{"활성 규칙의 스코프"} -->|파일만| B["파일 묶음 병렬 처리"]
    A -->|모듈·프로젝트 포함| C["전체 문맥 단일 요청"]
    B --> V["최종 응답 검증"]
    C --> V
```

**실험 설정 · 묶음당 4파일 × 최대 동시 4배치**

| 분석 중 | 검증 완료 | 배치 중단·실패 |
| --- | --- | --- |
| 단조 증가 리비전 · 잠정 표시 | 검증된 최종 응답으로 확정 | 미완료 스냅샷 격리 |

## 시각 및 데이터 슬롯

- 실험 설정을 병렬 분기에 붙인다. 최종 응답에서만 확정 표시를 사용한다.
- 배치·리비전 구현은 `packages/core/src/execution/runner.ts`, `packages/core/src/execution/analysis.ts`, `packages/core/src/execution/batches.ts`에 있다. [최종 보고서 §3.5·§4.1](../../final-report-new/Aquarius_최종보고서_2020105627.md)

- 보조 구현 발췌 `packages/core/src/execution/batches.ts:208–219`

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

## 발표 포인트(스피커 노트)

- 파일 규칙만 켜진 경우 묶음별로 처리한다. 실험은 묶음 크기와 동시 실행 상한을 4로 고정했고, CLI의 동시 실행 기본값은 3이다.
- 잠정 갱신은 더 큰 리비전만 받아 표시한다. 최종 응답을 검증한 뒤 진단이나 변경안을 확정한다.
- 중단된 배치는 마지막 상태를 미완료로 남긴다. 진행 중 보인 내용을 확정 진단이나 변경으로 집계하지 않는다.
- Codex는 잠정 분석 결과를 실시간으로 전달한다. Antigravity는 실행 진행 상황을 표시하되, 구조화 분석 결과는 최종 JSON만 요청한다.
