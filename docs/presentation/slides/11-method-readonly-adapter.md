---
slide: 11
id: method-readonly-adapter
section: 핵심 방법론
title: 읽기 전용 샌드박스와 어댑터 계약
subtitle: AI의 분석 및 제안 권한과 원본 파일 쓰기 권한의 완전한 분리
layout: 경계도와 구현 발췌
assets: []
---

## 핵심 메시지

AI 어댑터는 격리된 읽기 전용 스냅샷에서 구조화된 결과만 반환하고, 원본 파일 쓰기는 도구의 검증을 통과한 적용 단계만 수행합니다.

## 레이아웃 명세

16:9 화면의 상단 20%에 제목과 핵심 메시지를 배치합니다. 중앙 62%를 왼쪽 54% 경계 흐름도와 오른쪽 46% 샌드박스 설정 코드로 나누고, 하단 18%에 두 어댑터의 보안 격리 수치와 설정을 정리합니다.

## 슬라이드 콘텐츠

### 읽기 전용 샌드박스와 어댑터 계약

```mermaid
flowchart LR
    A["원본 프로젝트"] -->|읽을 파일 복제| B["읽기 전용 스냅샷"]
    B --> C["교체 가능한 어댑터"]
    C -->|진단과 변경안| D["도구의 결과 검증"]
    D -->|허용 범위에 패치 적용| A
```

```ts
return [
  `default_permissions=${tomlString(PROFILE_NAME)}`,
  filesystemOverride(deniedPaths),
  `permissions.${PROFILE_NAME}.network.enabled=false`,
  projectTrust,
  "project_doc_max_bytes=0",
  `web_search=${tomlString("disabled")}`,
  "mcp_servers={}",
  "analytics={enabled=false}",
  "notify=[]",
  `shell_environment_policy={inherit=${tomlString("core")},ignore_default_excludes=false}`,
];
```

- `@aqtools/codex`는 위험 기능 17개를 비활성화하고 설정 키 33개를 보호하며, `serviceTier: "ultrafast"` 옵션을 지원합니다.
- `@aqtools/antigravity`도 동일한 세션 및 스냅샷 계약을 따르며 기본 샌드박스와 금지 도구 감시로 쓰기 경로를 차단합니다.
- 저장소 루트의 `.aqfmtrc.json`은 `@aqtools/antigravity`, `effort: "low"`, `fileBatchSize: 4`, `maxConcurrency: 4` 설정으로 동작합니다.

## 시각 및 데이터 슬롯

- 경계 흐름도에서 원본 프로젝트로 돌아가는 쓰기 화살표는 반드시 "도구의 결과 검증" 단계에서만 출발하도록 강조합니다.
- 발췌 출처: `packages/codex/src/sandbox.ts:57-68`.
- 격리 수치와 계약 근거: `packages/codex/src/options.ts:7-17`, `43-110`, `packages/core/src/adapter/types.ts:17-43`, `packages/antigravity/src/index.ts:85-115`, `packages/antigravity/src/exec.ts:170-180`, `packages/antigravity/src/stream.ts:54-72`.
