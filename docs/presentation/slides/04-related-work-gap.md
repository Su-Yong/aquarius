---
slide: 4
id: related-work-gap
section: 서론
title: 선행 도구 및 연구와 Aquarius의 적용 범위
subtitle: 기존 정적 분석 및 LLM 검증 연구 대비 Aquarius가 채우는 공백
layout: 비교표와 분류도
assets: []
---

## 핵심 메시지

Aquarius는 기존 정적 도구를 대체하지 않고, 프로젝트별 의미 규칙 진단과 동작 보존 양방향 변환을 하나의 검토 가능한 흐름으로 연결합니다.

## 레이아웃 명세

16:9 화면의 상단 18%에 제목과 핵심 메시지를 두고, 중앙 57%에 선행 도구와 연구 비교표를 배치합니다. 하단 25%에는 9월 품질 분류 조사 결과를 도식으로 놓아 규칙 체계의 근거를 보여 줍니다.

## 슬라이드 콘텐츠

### 선행 도구 및 연구와 Aquarius의 적용 범위

| 범주 | 대표 도구 및 연구가 다루는 문제 |
| --- | --- |
| 정적 규칙과 형식 | ESLint와 Oxlint는 정적 규칙을 검사하고, Prettier는 일관된 형식으로 코드를 정리합니다. |
| 데이터 흐름 분석 | CodeQL과 Semgrep은 사전에 작성한 질의와 규칙으로 데이터 흐름을 추적합니다. |
| 코드 리뷰와 가독성 | Sadowski 외(ICSE-SEIP 2018)는 코드 리뷰 관행을, Oliveira 외(ICSME 2020)는 가독성 평가 과제와 측정 변수를 분석했습니다. |
| LLM 수정과 검증 | Wadhwa 외(FSE 2024, CORE)는 정적 경고 수정 후보를 생성하고 선별했으며, Cai 외(POPL 2025)는 명세 기반 생성 코드와 증명 의무를 검증했습니다. |
| Aquarius의 연구 범위 | 팀이 정의한 의미와 설계 규칙을 근거와 함께 진단하고, 동작 보존 제약 아래 양방향 구조 변환과 복원까지 연결해 평가합니다. |

```mermaid
flowchart LR
    A["9월 21~23일 품질 분류 조사<br/>57개 출처, 157개 관찰"] --> B["46개 규칙군 도출"]
    B --> C["보호 목적 7개"]
    B --> D["분석 능력 L0~L5와 증거 축 분리"]
```

## 시각 및 데이터 슬롯

- 비교표 마지막 행에서 "근거 기반 진단", "양방향 구조 변환", "복원"의 연결을 강조합니다.
- 분류 조사 도식에서 분석 능력(L0~L5)과 필요한 증거가 독립된 두 축임을 분명히 표시합니다.
- 참고문헌 DOI와 공식 문서 링크는 [참고문헌 검증 기록](../README.md#참고문헌-검증-기록)에 정리했습니다. 추가 참고 문서: [Prettier 공식 문서](https://prettier.io/docs/index.html), [Semgrep Taint 분석 문서](https://semgrep.dev/docs/writing-rules/taint-mode/taint-analysis-overview).
- 분류 조사 근거(저장소 외부 연구 기록): `quality_taxonomy_research/statistics.json`, `quality_taxonomy_research/README_ko.md`.
