---
slide: 13
id: method-unified-diff-apply
section: 핵심 방법론
title: Unified Diff 부분 적용과 충돌 복구
subtitle: 검증된 파일만 안전하게 반영하고 직전 상태를 확인해 복원하는 구조
layout: 분기 흐름도와 구현 발췌
assets: []
---

## 핵심 메시지

파일 스코프 변환은 원본 기준 Unified Diff 패치를 파일별로 검증해 반영하고, 충돌이 발생한 파일만 한 번 다시 제안받습니다.

## 레이아웃 명세

16:9 화면의 상단 18%에 제목과 핵심 메시지를 두고, 중앙 64%를 왼쪽 55% 적용 및 복구 분기 흐름도와 오른쪽 45% 복구 범위 제한 코드로 나눕니다. 하단 18%에는 스코프별 적용 정책과 복원 중단 조건을 배치합니다.

## 슬라이드 콘텐츠

### Unified Diff 부분 적용과 충돌 복구

```mermaid
flowchart LR
    A["원본 기준 Unified Diff"] --> B{"파일별 패치 검증"}
    B -->|성공| C["검증된 파일 적용"]
    B -->|복구 가능 충돌| D["충돌 파일만 1회 재제안"]
    D --> E{"복구 패치 재검증"}
    E -->|성공| C
    E -->|실패| F["해당 파일 원본 유지"]
    B -->|복구 불가| F
```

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

- 파일 스코프 규칙은 할당된 원본 파일의 텍스트만 Unified Diff 패치로 치환하며, 다른 파일이 실패해도 검증된 파일은 보존해 적용합니다.
- 모듈 및 프로젝트 스코프 규칙은 파일 간 의존성을 고려해 전체 실행이 성공했을 때만 생성, 삭제, 이동을 포함해 일괄 적용합니다.
- `aqfmt --undo`는 Git 기록과 적용 직후 파일 상태를 대조해 이후 사용자 편집이나 미완료 기록이 감지되면 복원을 중단합니다.

## 시각 및 데이터 슬롯

- 발췌 코드에서 복구 대상을 한 파일로 잠그는 `targets: [path]`와 `canWrite` 제한을 강조합니다.
- 발췌 출처: `packages/aqfmt/src/format/repair.ts:77-87`.
- 스코프 정책 및 복원 검증 근거: `packages/aqfmt/src/cli/run.ts:14-18`, `packages/aqfmt/src/undo/store.ts:404-435`.
