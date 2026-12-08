---
slide: 10
id: extensibility-ux
section: 기능 명세
title: 규칙 등록, 설정 추출, 어댑터 교체
subtitle: 프로젝트별 정책과 모델 선택의 분리
layout: 기능별 비교표
assets: []
---

## 핵심 메시지

팀은 기존 코드에서 설정 초안을 얻어 규칙을 정하고, 같은 규칙 구성에서 모델 어댑터를 교체할 수 있다.

## 레이아웃 명세

16:9 화면 상단 20%에 제목과 핵심 메시지, 중앙 60%를 왼쪽 52% 설정 흐름과 오른쪽 48% 프리셋 목록으로 나누고, 하단 20%에 어댑터 선택을 둔다.

## 슬라이드 콘텐츠

### 규칙 등록, 설정 추출, 어댑터 교체

| 설정 단계 | 지정 항목 |
| --- | --- |
| 등록 → 묶음 활성화 → 개별 조정 | `plugins` → `preset` → `rules` |
| 코드 관례 → 설정 초안 | `extract-config` |

| 프리셋 | 범위 |
| --- | --- |
| `all` | 전체 규칙 |
| `format-safe` | 10개 |
| `format-recommended` | 파일 스코프 21개 |
| `format-tests` | 3개 |
| `format-refactor` | 12개 |

- `ai.adapter` · `@aqtools/codex` / `@aqtools/antigravity`

## 시각 및 데이터 슬롯

- 오른쪽 목록 위에 `@aqtools/rules` 프리셋 5종을 표기한다. 설정 예시에는 `aquarius/format-recommended`처럼 이름 공간을 붙인다.
- 구현은 `packages/rules/src/index.ts`와 `packages/core/src/cli/extract-config.ts`에 있다. [최종 보고서 §3.1·§3.5](../../final-report-new/Aquarius_최종보고서_2020105627.md)

## 발표 포인트(스피커 노트)

- 플러그인을 등록해 규칙 후보를 가져오고, 프리셋을 고른 뒤 개별 옵션을 조정한다.
- `aqlint extract-config`와 `aqfmt extract-config`는 표본 소스에 나타난 관례를 추론해 프리셋과 개별 옵션으로 압축한다.
- 설정 초안은 기본적으로 표준 출력에 표시한다. 저장할 때는 `--write`를 사용한다.
- 실행 모델은 `ai.adapter`에서 교체한다. 외부 저장소에서 관찰한 프리셋 선택의 한계는 27번에서 다룬다.
