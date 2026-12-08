---
slide: 11
id: method-readonly-adapter
section: 핵심 방법론
title: 읽기 전용 샌드박스와 어댑터 계약
subtitle: 모델의 열람·제안과 호스트의 원본 쓰기 분리
layout: 격리 경계도와 검증표
assets: []
---

## 핵심 메시지

모델은 읽기 전용 스냅샷을 분석하고, 호스트만 허용 범위에서 검증된 패치를 적용한다.

## 레이아웃 명세

16:9 화면 상단 20%에 제목과 핵심 메시지, 가운데 52%에 호스트·격리 경계·결과 처리의 가로 흐름도, 하단 28%에 격리·검증 표를 둔다.

## 슬라이드 콘텐츠

### 읽기 전용 샌드박스와 어댑터 계약

```mermaid
flowchart LR
    P["경로 정책<br/>열람과 진단·수정 대상 분리"]
    subgraph I["읽기 전용 격리 경계"]
        direction LR
        S["임시 스냅샷"] --> R["2단계 규칙 로딩"] --> M["모델 어댑터"]
    end
    P -->|열람 허용 파일| S
    M -->|진단·패치 JSON| V["스키마·임시 경로 검사"]
    V --> L["aqlint 근거 검증·보고"]
    V --> F["aqfmt 호스트 적용"]
```

| 경계 | 확인 항목 |
| --- | --- |
| 스냅샷 | 일반 파일 · 장치·아이노드 재확인 |
| 어댑터 | Codex 샌드박스·설정 잠금 / Antigravity 금지 도구 감시 |
| 진단 근거 | 대상의 행·열 범위 / 열람 파일의 `evidence` 실존 행 |

## 시각 및 데이터 슬롯

- 호스트의 `readableFiles`와 `targets`·`canWrite`를 구분하고, 원본 쓰기 표시는 `aqfmt`에만 둔다.
- 격리 구조는 [최종 보고서 §3.2·그림 1](../../final-report-new/Aquarius_최종보고서_2020105627.md)에 제시되어 있다. 구현은 `packages/core/src/shared/safe-fs.ts`, `packages/codex/src/sandbox.ts`, `packages/antigravity/src/stream.ts`, `packages/aqlint/src/lint/results.ts`에서 확인할 수 있다.

- 보조 구현 발췌 `packages/codex/src/sandbox.ts:57–68`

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

## 발표 포인트(스피커 노트)

- 관련 호출부를 읽어야 계약 위반을 판단할 수 있다. 경로 정책은 문맥용 열람 파일과 진단·수정 대상을 분리한다.
- 일반 파일과 장치·아이노드를 다시 확인해 심볼릭 링크 우회나 열람 중 파일 교체 위험을 줄인다.
- 두 어댑터는 공통 실행 계약을 따른다. Codex는 샌드박스·설정 잠금, Antigravity는 금지 도구 감시로 원본 쓰기 위험을 통제한다.
- 응답의 스키마와 임시 경로 유출을 검사한다. `aqlint`는 위반 위치와 근거 행을 실제 소스에 대조한다.

### 예상 Q&A

- 호출부를 열람할 수 있는 이유는 무엇인가? 검사 대상 밖의 문맥도 판단 근거가 될 수 있으며, 그 파일에 대한 쓰기 권한은 따로 제한한다.
- 근거 행이 실제로 존재하면 위반이 확정되는가? 행·열과 근거의 존재는 검증한다. 위반 해석의 정확도는 별도 평가 대상이다.
