---
slide: 10
id: extensibility-ux
section: 기능 명세
title: 규칙 등록, 설정 추출, 어댑터 교체
subtitle: 프로젝트 정책과 실행 모델 환경을 분리한 확장 구조
layout: 기능별 비교표
assets: []
---

## 핵심 메시지

사용자는 규칙 플러그인과 프리셋을 명시적으로 선택하고, 기존 코드에서 설정 초안을 추출하며, 같은 설정 체계에서 AI 어댑터를 교체할 수 있습니다.

## 레이아웃 명세

16:9 화면의 상단 22%에 제목과 핵심 메시지를 두고, 중앙 62%에 세 가지 확장 기능 비교표를 배치합니다. 하단 16%에는 `@aqtools/rules`의 기본 프리셋 다섯 가지를 한 줄로 정리합니다.

## 슬라이드 콘텐츠

### 규칙 등록, 설정 추출, 어댑터 교체

| 확장 기능 | 사용 방식 |
| --- | --- |
| 규칙과 프리셋 선택 | `plugins`로 규칙을 등록하고, `preset`으로 묶음을 켠 뒤 `rules`에서 개별 규칙과 옵션을 조정합니다. |
| 코드 기반 설정 추출 | `aqlint extract-config` 또는 `aqfmt extract-config`로 기존 코드를 분석해 설정 초안과 근거 리포트를 생성합니다. |
| 어댑터 교체 | 설정의 `ai.adapter` 항목을 `@aqtools/codex` 또는 `@aqtools/antigravity`로 지정해 실행 환경을 바꿉니다. |

- `@aqtools/rules` 제공 프리셋 5개: `all`, `format-safe`, `format-recommended`, `format-tests`, `format-refactor`.

## 시각 및 데이터 슬롯

- 설정 예시로 프리셋을 표기할 때는 `aquarius/format-recommended`처럼 네임스페이스를 붙입니다.
- `extract-config`는 기본적으로 설정 JSON을 표준 출력에 미리 보여 주며, `--write` 옵션으로 기본 설정 파일에 저장할 수 있습니다.
- 근거: `packages/rules/src/index.ts:40-48`, `packages/core/src/cli/extract-config.ts:32-46`.
