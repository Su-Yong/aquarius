---
slide: 29
id: conclusion-references
section: "고찰, 결론 및 참고문헌"
title: 결론 및 참고문헌
subtitle: 규칙 기반 의미 진단, 동작 보존 변환, 직전 실행 복원의 검증 결과
layout: 결론과 2열 참고문헌
assets: []
---

## 핵심 메시지

Aquarius는 정적 검사를 통과한 표본의 의미 위반을 찾아냈고, 패치 검증과 복원의 효과 및 컴파일러·테스트 검증이 필요한 경계를 확인했다.

## 레이아웃 명세

16:9 화면 상단 40%에 결과 네 줄, 하단 60%에 참고문헌을 둔다. 참고문헌 영역은 왼쪽 43%에 도구 공식 문서 6건, 오른쪽 57%에 정식 출판 논문 4편을 배치한다. 결과의 분자·분모와 사후 검증 조건을 강조한다.

## 슬라이드 콘텐츠

### 결론 및 참고문헌

- **효과성** · 합성 위반 **9/9**, 오탐 **0/7** · 외부 저장소 보고 **11/11** 유효
- **안전성** · 부분 적용·충돌 복구·`--undo` 각 **100%** · 사후 `tsc`와 테스트 병행
- **실용성** · 규칙 JSON **86.9% 축소**, 377규칙 미확정 **0건** · 파일 수 **10.7배**, 시간 **약 2.1배**
- **차별성** · 직접 지시 대비 바이트 일치 **82.5% / 60.0%** · **수렴성과 가역성** · 반복 무변경 **6/6**, 왕복 시작점 바이트 일치 **2/2**

| 도구 공식 문서 | 정식 출판 논문 |
| --- | --- |
| [1. ESLint · Custom Rules](https://eslint.org/docs/latest/extend/custom-rules) | [6. Sadowski 외 · Modern Code Review: A Case Study at Google · ICSE-SEIP 2018](https://doi.org/10.1145/3183519.3183525) |
| [2. Oxc · Oxlint and Oxfmt](https://oxc.rs/docs/guide/usage/linter) | [7. Oliveira 외 · Evaluating Code Readability and Legibility: An Examination of Human-centric Studies · ICSME 2020](https://doi.org/10.1109/ICSME46990.2020.00041) |
| [3. Prettier · What is Prettier?](https://prettier.io/docs/) | [8. Wadhwa 외 · CORE: Resolving Code Quality Issues using LLMs · FSE 2024](https://doi.org/10.1145/3643762) |
| [4. CodeQL · About data flow analysis](https://codeql.github.com/docs/writing-codeql-queries/about-data-flow-analysis/) | [9. Cai 외 · Automated Program Refinement: Guide and Verify Code Large Language Model with Refinement Calculus · POPL 2025](https://doi.org/10.1145/3704905) |
| [5. Semgrep · Taint analysis overview](https://semgrep.dev/docs/writing-rules/taint-mode/taint-analysis-overview) | |
| [10. OpenAI · Codex CLI](https://learn.chatgpt.com/docs/codex/cli) | |

## 시각 및 데이터 슬롯

- 100%의 분모는 정상 파일 반영 12/12, 충돌 원본 보존 4/4, 배치 성공 4/4, 1회 복구 6/6, 미편집 복원 5/5, 후속 편집 보호 5/5다.
- 86.9%는 초기 규칙 JSON의 문자 수 감소율이다. 377규칙의 미확정 0건은 별도로 수행한 본 실험의 전체 카탈로그 단일 실행 결과다.
- 공식 URL, DOI와 인용 번호는 최종 보고서와 일치한다. [최종 보고서 §7 및 참고문헌](../../final-report-new/Aquarius_최종보고서_2020105627.md) · [참고문헌 검증 기록](../README.md#참고문헌-검증-기록)

## 발표 포인트(스피커 노트)

- 프로젝트 규칙을 `aqlint`의 근거 진단과 `aqfmt`의 패치·복원에 재사용했다. 카탈로그는 진단 377개, 변환 48개다.
- 합성 위반은 9건을 모두 탐지했고, 정답표가 없는 외부 두 저장소에서는 보고한 11건을 각각 검수해 유효성을 확인했다.
- 자료 크기 축소, 파일 수 증가에 따른 시간 변화, 377규칙 단일 실행은 조건이 다른 세 관찰이다.
- 전체 40쌍에서 Aquarius의 변경 결과가 더 자주 일치했다. 보수적으로 원본을 유지한 `fmt-04`를 제외하면 차이는 76.7%와 73.3%로 좁아졌다.
- 반복 6건은 비적용 종료를 포함해 무변경으로 수렴했고, 왕복 2건은 첫 조기 반환 코드와 일치했다. `c12` 사례는 패치 적용 뒤 컴파일러와 테스트를 함께 확인해야 할 이유를 보여 준다.
