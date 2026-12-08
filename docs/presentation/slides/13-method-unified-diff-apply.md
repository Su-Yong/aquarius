---
slide: 13
id: method-unified-diff-apply
section: 핵심 방법론
title: Unified Diff 부분 적용과 충돌 복구
subtitle: 스코프별 적용 정책과 Git 기반 직전 복원
layout: 스코프 분기와 트랜잭션
assets: []
---

## 핵심 메시지

파일 스코프는 검증을 통과한 파일을 부분 적용하고, 모듈·프로젝트 스코프는 전체 계획을 원자적으로 적용한다.

## 레이아웃 명세

16:9 화면 상단 18%에 제목과 핵심 메시지, 중앙 57%에 두 스코프 분기와 공통 커밋·복원 흐름도, 하단 25%에 세 검증 조건을 둔다.

## 슬라이드 콘텐츠

### Unified Diff 부분 적용과 충돌 복구

```mermaid
flowchart LR
    A["원본 기준선 캡처"] --> B["허용 경로·패치 문맥 검증"]
    B -->|파일 스코프만| C["충돌 시 해당 파일 최대 1회 복구"]
    C --> D["통과 파일만 부분 적용"]
    B -->|모듈·프로젝트 포함| E["전체 변경 계획 검증"]
    E -->|전체 통과| F["디스크 트랜잭션"]
    E -->|일부 실패| H["전체 중단"]
    D --> F
    F --> G["Git 직전 복원 기록"]
```

- 패치 · **±3행** 문맥 탐색 · 겹침·불일치 거부 · BOM·개행 보존
- 커밋 · 임시 파일과 `fsync` · 원본 백업·식별자 대조 · 실패 시 롤백
- `--undo` · `refs/aquarius/aqfmt-undo` · 적용 직후 바이트 대조 · 후속 편집 시 중단

## 시각 및 데이터 슬롯

- 파일 경로에 “복구 실패 파일 원본 유지”, 모듈·프로젝트 경로에 “한 계획 실패 시 전부 중단”을 표시한다.
- 적용 흐름은 [최종 보고서 §3.4·그림 2](../../final-report-new/Aquarius_최종보고서_2020105627.md)에 제시되어 있다. 구현은 `packages/aqfmt/src/changes/patch.ts`, `packages/aqfmt/src/format/repair.ts`, `packages/aqfmt/src/changes/apply.ts`, `packages/aqfmt/src/undo/store.ts`에서 확인할 수 있다.

- 보조 구현 발췌 `packages/aqfmt/src/format/repair.ts:77–87`

```ts
const { path } = failure;
const repairRuleIds = new Set(patches.flatMap(({ ruleIds }) => ruleIds));
const repairRules = rules.filter(({ id }) => repairRuleIds.has(id));
const resources = request.ruleResources.filter(({ ruleId }) => repairRuleIds.has(ruleId));
const repairPolicy = {
  ...policy,
  targets: [path],
  canWrite: (candidate: string) => candidate === path && policy.canWrite(candidate),
};

request.onProgress?.(`Repairing ${path}`);
```

## 발표 포인트(스피커 노트)

- 원본 기준선을 캡처하고 쓰기 범위와 패치 문맥을 검증한다. 행 번호 오차는 ±3행까지 탐색하고, 문맥이 겹치거나 실제 원본과 맞지 않으면 거부한다.
- 파일 스코프에서는 충돌한 파일과 관련 규칙으로 복구 요청을 잠근다. 한 번 복구한 뒤에도 실패한 파일은 원본을 유지한다.
- 생성·이동·삭제를 포함할 수 있는 모듈·프로젝트 규칙은 파일 간 참조 무결성을 위해 전체 계획이 통과해야 적용한다.
- 임시 파일 동기화, 원본 백업, 신규 파일 설치를 트랜잭션으로 처리한다. Git의 직전 변환 기록은 이후 사용자 편집을 보호하는 바이트 비교에도 쓴다.

### 예상 Q&A

- 왜 모듈·프로젝트 스코프에서는 부분 적용하지 않는가? 생성·이동·삭제가 여러 파일의 참조를 같이 바꿀 수 있어 전체 계획의 검증을 요구한다.
- 문맥 검증을 통과하면 타입과 동작도 보장되는가? 패치 검증은 범위와 원본 일치 여부를 확인한다. 타입과 동작은 `tsc`와 테스트로 검증한다.
