---
slide: 29
id: conclusion-references
section: "고찰, 결론 및 참고문헌"
title: 결론 및 참고문헌
subtitle: 프로젝트 규칙 기반의 의미 진단, 동작 보존 변환, 안전 복원 체계 요약
layout: 결론과 2열 참고문헌
assets: []
---

## 핵심 메시지

Aquarius는 팀의 설계 기준을 재사용 가능한 규칙으로 진단하고 안전하게 변환 및 복원하는 파이프라인을 구현했으며, 다섯 연구 질문은 제안한 혼합 평가 설계로 검증합니다.

## 레이아웃 명세

16:9 화면의 상단 40%에 다섯 연구 질문을 종합한 결론 네 항목을 두고, 하단 60%에 같은 너비의 참고문헌 2열 표를 배치합니다. 왼쪽 50%에는 도구 공식 문서 4건을, 오른쪽 50%에는 정식 출판 논문 4편을 원제 그대로 수록합니다.

## 슬라이드 콘텐츠

### 결론 및 참고문헌

- **효과성**: 등록 진단 규칙 377개와 포맷 규칙 48개로 의미 계약과 코드 구조를 다루며, 정적 검사를 통과한 표본에서 위반 탐지와 변환 목표 충족을 평가합니다.
- **안전성**: 읽기 전용 샌드박스, Unified Diff 부분 적용, 1회 충돌 복구, Git 기반 `--undo`를 구현했고, 타입 검사와 테스트로 동작 보존을 검증합니다.
- **실용성**: 2단계 참조 로딩으로 11월 5일 검증에서 규칙 JSON 문자 수를 86.9% 줄였으며, 어댑터별 응답 시간과 반복 일관성을 본 실험에서 측정합니다.
- **차별성과 수렴성**: 비제약 LLM 직접 지시 대비 제어력, 반복 실행의 무변경 수렴률, 양방향 옵션 왕복 뒤 동작 보존을 평가합니다.

| 도구 공식 문서                                                                                                             | 정식 출판 논문                                                                                                                                                      |
| -------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [ESLint: Custom Rules](https://eslint.org/docs/latest/extend/custom-rules)                                                 | [Sadowski et al., _Modern Code Review: A Case Study at Google_, ICSE-SEIP 2018](https://doi.org/10.1145/3183519.3183525)                                            |
| [GitHub CodeQL: About data flow analysis](https://codeql.github.com/docs/writing-codeql-queries/about-data-flow-analysis/) | [Oliveira et al., _Evaluating Code Readability and Legibility: An Examination of Human-centric Studies_, ICSME 2020](https://doi.org/10.1109/ICSME46990.2020.00041) |
| [Oxc: Oxlint and Oxfmt](https://oxc.rs/)                                                                                   | [Wadhwa et al., _CORE: Resolving Code Quality Issues using LLMs_, FSE 2024](https://doi.org/10.1145/3643762)                                                        |
| [OpenAI: Codex CLI](https://learn.chatgpt.com/docs/codex/cli)                                                              | [Cai et al., _Automated Program Refinement: Guide and Verify Code Large Language Model with Refinement Calculus_, POPL 2025](https://doi.org/10.1145/3704905)       |

## 시각 및 데이터 슬롯

- 결론의 86.9%는 11월 5일 규칙 참조 로딩 검증의 문자 수 감소율이며, 본 평가 지표는 [21번 실험 설계](21-eval-setup.md)와 22~27번 결과 슬라이드에서 관리합니다.
- 참고문헌의 공식 영문 서지 원제, 전체 저자 목록, DOI 상세 검증 내역은 [참고문헌 검증 기록](../README.md#참고문헌-검증-기록)과 일치시킵니다.
