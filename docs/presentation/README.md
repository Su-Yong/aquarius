# Aquarius 최종 발표 슬라이드 구상본

심수용 학부 졸업프로젝트 최종 심사 발표 구상본입니다. 지도교수는 이승규 교수님이며, 최종 발표 예정일은 2026년 12월 9일입니다.

29장의 16:9 도구 중립 원고입니다. 연구 배경과 설계, 개발 과정과 시연, 확정 실험 결과와 결론 순으로 구성합니다. [개정 명세](../specs/presentation-slides-revision-spec.md) · [최종 보고서](../final-report-new/Aquarius_최종보고서_2020105627.md)

## 전체 목차

| 순번 | 파일 | 논문 섹션 | 슬라이드 제목 | 레이아웃 |
| --- | --- | --- | --- | --- |
| 01 | [01-cover.md](slides/01-cover.md) | 서론 | Aquarius: 읽기 전용 AI 어댑터와 동작 보존 변환을 결합한 규칙 기반 의미 정적 분석 및 포맷팅 시스템 | 표지 |
| 02 | [02-motivation.md](slides/02-motivation.md) | 서론 | 바이브 코딩에서 설계 기준을 지키는 문제 | 흐름도 |
| 03 | [03-problem-statement.md](slides/03-problem-statement.md) | 서론 | 비제약 AI 분석과 수정의 위험 | 비교표 |
| 04 | [04-related-work-gap.md](slides/04-related-work-gap.md) | 서론 | 선행 도구 및 연구와 Aquarius의 적용 범위 | 비교표와 분류도 |
| 05 | [05-objectives-rq.md](slides/05-objectives-rq.md) | 목표 및 계획 | 프로젝트 목표와 다섯 가지 연구 질문 | 질문표 |
| 06 | [06-plan-architecture.md](slides/06-plan-architecture.md) | 목표 및 계획 | 초기 개발 계획과 여섯 패키지 구조 | 단계 및 구조도 |
| 07 | [07-functional-overview.md](slides/07-functional-overview.md) | 기능 명세 | 설정에서 복원까지 | 가로 흐름도 |
| 08 | [08-aqlint-spec.md](slides/08-aqlint-spec.md) | 기능 명세 | aqlint의 의미 진단 | 진단 항목표 |
| 09 | [09-aqfmt-spec.md](slides/09-aqfmt-spec.md) | 기능 명세 | aqfmt의 동작 보존 변환 | 단계 비교표 |
| 10 | [10-extensibility-ux.md](slides/10-extensibility-ux.md) | 기능 명세 | 규칙 등록, 설정 추출, 어댑터 교체 | 기능별 비교표 |
| 11 | [11-method-readonly-adapter.md](slides/11-method-readonly-adapter.md) | 핵심 방법론 | 읽기 전용 샌드박스와 어댑터 계약 | 격리 경계도와 검증표 |
| 12 | [12-method-rule-loading.md](slides/12-method-rule-loading.md) | 핵심 방법론 | 대량 규칙의 2단계 참조 로딩 | 흐름도와 수치 비교 |
| 13 | [13-method-unified-diff-apply.md](slides/13-method-unified-diff-apply.md) | 핵심 방법론 | Unified Diff 부분 적용과 충돌 복구 | 스코프 분기와 트랜잭션 |
| 14 | [14-method-bidirectional-rules.md](slides/14-method-bidirectional-rules.md) | 핵심 방법론 | 옵션으로 제어하는 동작 보존 변환 | 양방향 흐름도와 옵션표 |
| 15 | [15-method-provisional-update.md](slides/15-method-provisional-update.md) | 핵심 방법론 | 스코프별 병렬 분석과 잠정 결과 갱신 | 스코프 분기와 갱신 상태 |
| 16 | [16-dev-timeline-early.md](slides/16-dev-timeline-early.md) | 개발 단계 및 의사결정 | 전반기 개발 과정과 주요 결정 | 2단 시간축 |
| 17 | [17-dev-timeline-late.md](slides/17-dev-timeline-late.md) | 개발 단계 및 의사결정 | 후반기 개발 과정과 주요 결정 | 2단 시간축 |
| 18 | [18-design-tradeoffs-feedback.md](slides/18-design-tradeoffs-feedback.md) | 개발 단계 및 의사결정 | 설계 대안과 지도교수 피드백 반영 | 병렬 매트릭스 |
| 19 | [19-demo-scenario.md](slides/19-demo-scenario.md) | 라이브 데모 | 진단, 변환, 복원 라이브 시연 | 절차 및 코드 2단 |
| 20 | [20-demo-fallback-summary.md](slides/20-demo-fallback-summary.md) | 라이브 데모 | 현장 대체 화면과 예상 결과 | 코드 비교 및 결과표 |
| 21 | [21-eval-setup.md](slides/21-eval-setup.md) | 실험 및 평가 | 다섯 연구 질문을 검증하는 실험 설계 | 실험 설계 표 |
| 22 | [22-eval-effectiveness.md](slides/22-eval-effectiveness.md) | 실험 및 평가 | 정적 검사를 통과한 사례의 진단과 구조 변환 | 범주별 비교 |
| 23 | [23-eval-safety.md](slides/23-eval-safety.md) | 실험 및 평가 | 변환 후 동작 보존과 실패 복구 | 안전성 검증 |
| 24 | [24-eval-practicality.md](slides/24-eval-practicality.md) | 실험 및 평가 | 실행 프로필과 입력 규모에 따른 시간 및 일관성 | 실행 성능 비교 |
| 25 | [25-eval-raw-llm-ablation.md](slides/25-eval-raw-llm-ablation.md) | 실험 및 평가 | 직접 지시와 Aquarius의 변환 비교 | 대조군 결과표·차트 |
| 26 | [26-eval-idempotency-roundtrip.md](slides/26-eval-idempotency-roundtrip.md) | 실험 및 평가 | 반복 적용의 수렴성과 양방향 왕복 | 단계별 결과 비교 |
| 27 | [27-eval-oss-observation.md](slides/27-eval-oss-observation.md) | 실험 및 평가 | 외부 오픈소스에서 확인한 진단과 실패 | 저장소별 관찰표 |
| 28 | [28-discussion-limitations.md](slides/28-discussion-limitations.md) | 고찰, 결론 및 참고문헌 | 타당성 위협, 현재 한계, 향후 과제 | 세 단계 고찰 |
| 29 | [29-conclusion-references.md](slides/29-conclusion-references.md) | 고찰, 결론 및 참고문헌 | 결론 및 참고문헌 | 결론과 2열 참고문헌 |

## 연구 질문과 평가 슬라이드

[05번 슬라이드](slides/05-objectives-rq.md)에서 다섯 연구 질문을 정의하고, [21번 슬라이드](slides/21-eval-setup.md)에서 공통 비교 조건과 집계 기준을 확인할 수 있습니다. [29번 슬라이드](slides/29-conclusion-references.md)에서는 같은 순서로 결론을 종합합니다.

| 연구 질문 | 평가 슬라이드 | 비교 및 관찰 대상 |
| --- | --- | --- |
| RQ1 효과성 | [22](slides/22-eval-effectiveness.md) | 정적 도구 사전 검사, 의미와 아키텍처 진단, 구조 변환 |
| RQ2 안전성 | [23](slides/23-eval-safety.md) | 타입 검사와 동작 보존, 파일 스코프 부분 적용, 충돌 복구, 복원과 편집 보호 |
| RQ3 실용성 | [24](slides/24-eval-practicality.md) | 어댑터와 실행 설정별 소요 시간, 완료율, 반복 일관성, 파일 수와 규칙 수에 따른 변화 |
| RQ4 차별성 | [25](slides/25-eval-raw-llm-ablation.md) | 비제약 LLM 직접 지시와 Aquarius 파이프라인 |
| RQ5 수렴성과 가역성 | [26](slides/26-eval-idempotency-roundtrip.md) | 반복 적용 무변경 수렴과 양방향 옵션 왕복 뒤 동작 보존 |

위 다섯 질문을 합성 사례로 평가한 뒤, [27번 외부 저장소 관찰](slides/27-eval-oss-observation.md)에서 실제 코드의 진단, 변경, 설정 추출 결과를 살펴봅니다.

## 렌더링 원고 작성 규약

- 파일명은 두 자리 순번과 영문 슬러그를 사용합니다. YAML 머리말은 `slide`, `id`, `section`, `title`, `subtitle`, `layout`, `assets` 순으로 둡니다. `layout`은 16:9 배치 유형이며, 외부 이미지 없이 `assets: []`를 사용합니다.
- 개정 원고의 2단계 제목은 `## 핵심 메시지`, `## 레이아웃 명세`, `## 슬라이드 콘텐츠`, `## 시각 및 데이터 슬롯`, `## 발표 포인트(스피커 노트)` 순입니다. `슬라이드 콘텐츠`의 3단계 제목과 머리말의 `title`은 일치시키고 화면에는 제목을 한 번 표시합니다.
- 화면에는 핵심 구문·수치·표를 배치합니다. 보고서 그림은 텍스트, 표, Mermaid 흐름도·차트, 최대 15줄의 짧은 코드로 표현합니다. 전후 비교는 왼쪽 수정 전, 오른쪽 수정 후 순으로 배치하고 바뀐 줄과 블록을 강조합니다.
- 레이아웃에는 영역 비율·배치·강조를 명시합니다. 색상과 서체는 렌더링 단계에서 정합니다. 기술 식별자, 명령어, 공식 문헌 제목은 원래 표기를 사용합니다.
- 발표 포인트는 화면과 분리해 3~5개 불릿으로 작성합니다. 심사 질문에 대비할 장은 `### 예상 Q&A`에 질문과 답변 요지 1~2개를 덧붙입니다.
- 개발 중 관찰과 본 평가를 구분해 날짜 또는 실행 조건을 붙입니다. 본 평가 수치의 분자·분모와 실패 근거는 최종 보고서에 맞춥니다.

## 라이브 데모 준비와 리허설

관련 슬라이드: [19번 시연 절차](slides/19-demo-scenario.md), [20번 현장 대체 화면](slides/20-demo-fallback-summary.md)

- [ ] 주문 보고서 내보내기 도메인의 소스 1~2파일과 Vitest 단위 테스트를 작성합니다. 제안 경로는 `demo/src/report-export.ts`와 `demo/tests/report-export.test.ts`이며, `demo/tsconfig.json`에 검사 대상을 맞춥니다.
- [ ] 시연용 `.aqlintrc.json`과 `.aqfmtrc.json`에서 `ai.adapter`를 `@aqtools/codex`, `ai.options.serviceTier`를 `"ultrafast"`로 설정합니다. 진단 및 변환 대상 파일과 활성 규칙을 19번 절차에 맞추고, 테스트가 관찰 가능한 동작을 고정하도록 구성합니다.
- [ ] 저장소 루트에서 `pnpm build`로 실행 파일을 빌드하고, Git 작업 트리의 `demo/`에서 원본 복사본을 만든 뒤 다섯 단계를 리허설합니다. 정적 검사와 기준 테스트, 의미 진단, 동작 보존 변환과 테스트, 직전 적용 복원, 반환 방식 옵션 한 줄 반전 순서로 확인합니다.
- [ ] 리허설 로그와 좌우 코드 비교 결과를 확보해 20번 슬라이드를 갱신합니다. 발표 현장에서 지연이나 네트워크 오류가 발생하면 즉시 20번 화면으로 전환합니다.

| 기록 ID | 리허설에서 수집할 자료 | 갱신 위치 |
| --- | --- | --- |
| `D19-1` | 정적 검사와 기준 테스트 로그 | [19](slides/19-demo-scenario.md) ([실행 결과 확정 후 갱신]) |
| `D20-1` | 수정 전후 코드와 변경 내역 | [20](slides/20-demo-fallback-summary.md) ([실행 결과 확정 후 갱신]) |
| `D20-2` | 의미 결함 진단 결과 | [20](slides/20-demo-fallback-summary.md) ([실행 결과 확정 후 갱신]) |
| `D20-3` | 변환 후 단위 테스트 결과 | [20](slides/20-demo-fallback-summary.md) ([실행 결과 확정 후 갱신]) |
| `D20-4` | 직전 변환 복원 결과 | [20](slides/20-demo-fallback-summary.md) ([실행 결과 확정 후 갱신]) |
| `D20-5` | 반환 방식 옵션 반전 결과 | [20](slides/20-demo-fallback-summary.md) ([실행 결과 확정 후 갱신]) |

## 실험 측정 추적표

고정 커밋 `7763242`에서 합성 사례와 외부 오픈소스 저장소를 평가했습니다. 활성 실행 단위 284건의 집계는 엄격 완료 276건, 사유를 명시한 비적용 완료 6건, 외부 저장소 패치 문맥 불일치 2건이며 보류는 0건입니다. [최종 보고서 §4–5](../final-report-new/Aquarius_최종보고서_2020105627.md)

| 실험과 슬라이드 | 확정 결과 | 실패·해석 범위 |
| --- | --- | --- |
| 실험 1 · [22](slides/22-eval-effectiveness.md) | 공백 2칸 정적 게이트 22/22, 기본값 4/22. 의미·계약 6/6, 아키텍처 3/3, 정밀도 9/9, 음성 오탐 0/7. 확정 판정 16/16, 전 파일 규칙 적용 15/16. 구조 목표 5/6 | 기본값 차이는 Biome의 탭 설정에서 발생. `fmt-04`는 사용자 정의 `map`·`Symbol.species` 가능성을 고려해 원본 유지 |
| 실험 2 · [23](slides/23-eval-safety.md) | 타입 검사·Vitest 각각 6/6. 정상 파일 반영 12/12, 충돌 원본 보존·배치 성공 각각 4/4, 1회 충돌 복구 6/6, 미편집 복원·후속 편집 보호 각각 5/5 | 통제 합성 사례의 검증 결과. 외부 저장소의 타입 오류는 실험 6에 별도 집계 |
| 실험 3 · [24](slides/24-eval-practicality.md) | 프로필당 완료 30/30·진단 정확도 15/15. 변환 충족 `agy-low` 15/15, Codex 두 프로필 각각 10/15. 파일 수 10.7배에 시간 약 2.1배. 377규칙은 221.78초·비적용 340·정밀 평가 37·미확정 0 | 377규칙은 단일 실행. 어댑터 간 비교에는 모델 차이도 포함 |
| 실험 4 · [25](slides/25-eval-raw-llm-ablation.md) | 직접 지시 / `aqfmt` 모두 테스트 20/20·범위 외 수정 0/20. 규칙 준수 100% (20/20) / 75.0% (15/20), 바이트 일치 60.0% (24/40) / 82.5% (33/40) | `fmt-04` 제외 시 바이트 일치 73.3% (22/30) / 76.7% (23/30) |
| 실험 5 · [26](slides/26-eval-idempotency-roundtrip.md) | 2·3회차 각각 6/6 무변경, 전 파일 규칙 재적용 기준 3/6·4/6. 왕복 방향 준수·`tsc`와 Vitest·왕복 시작점 바이트 일치 모두 2/2 | 6/6에는 명시적 비적용 포함. 미정리 합성 원본 바이트 일치는 0/2 |
| 실험 6 · [27](slides/27-eval-oss-observation.md) | 외부 진단 유효 11/11·오탐 0. `c12` Vitest 108/108, `ufo` 타입 검사 및 Vitest 491/491. 추출 설정 스키마 2/2 | `c12` 타입 검사 `TS2538`, `ufo` 문맥 충돌 파일 격리. `extract-config`의 `format-refactor` 과채택으로 `c12`는 신규 파일 제안, `ufo`는 `--check` 중단 |

## 참고문헌 검증 기록

### 도구 공식 문서

- [1. ESLint · Custom Rules - ESLint Pluggable JavaScript Linter](https://eslint.org/docs/latest/extend/custom-rules)
- [2. Oxc · Oxlint and Oxfmt](https://oxc.rs/docs/guide/usage/linter)
- [3. Prettier · What is Prettier?](https://prettier.io/docs/)
- [4. CodeQL · About data flow analysis](https://codeql.github.com/docs/writing-codeql-queries/about-data-flow-analysis/)
- [5. Semgrep · Taint analysis overview](https://semgrep.dev/docs/writing-rules/taint-mode/taint-analysis-overview)
- [10. OpenAI · Codex CLI](https://learn.chatgpt.com/docs/codex/cli)

### 정식 출판 논문

- **6.** C. Sadowski, E. Söderberg, L. Church, M. Sipko, A. Bacchelli. *Modern Code Review: A Case Study at Google*. ICSE-SEIP, 2018, pp. 181–190. [DOI 10.1145/3183519.3183525](https://doi.org/10.1145/3183519.3183525)
- **7.** D. Oliveira, R. Bruno, F. Madeiral, F. Castor. *Evaluating Code Readability and Legibility: An Examination of Human-centric Studies*. IEEE ICSME, 2020, pp. 348–359. [DOI 10.1109/ICSME46990.2020.00041](https://doi.org/10.1109/ICSME46990.2020.00041)
- **8.** N. Wadhwa, J. Pradhan, A. Sonwane, S. P. Sahu, N. Natarajan, A. Kanade, S. Parthasarathy, S. Rajamani. *CORE: Resolving Code Quality Issues using LLMs*. Proceedings of the ACM on Software Engineering, 1(FSE), 2024. [DOI 10.1145/3643762](https://doi.org/10.1145/3643762)
- **9.** Y. Cai, Z. Hou, D. Sanán, X. Luan, Y. Lin, J. Sun, J. S. Dong. *Automated Program Refinement: Guide and Verify Code Large Language Model with Refinement Calculus*. Proceedings of the ACM on Programming Languages, 9(POPL), 2025. [DOI 10.1145/3704905](https://doi.org/10.1145/3704905)

## 실험 재현

Aquarius 루트에서 아래 명령을 실행합니다. 사전 프로브가 모델 옵션과 외부 저장소의 기준 커밋을 확인합니다. 본실험은 공백 2칸 게이트를 사용하고 각 도구의 기본값 결과도 저장합니다.

```sh
pnpm install --frozen-lockfile
pnpm build
pnpm --filter @aquarius/experiments exp:probe
pnpm --filter @aquarius/experiments exp:run --exp 1,2,3,4,5,6 --gate shared-indent
```

실행 중단 후에는 `exp:run --resume <run-id>`로 이어갑니다. 같은 워크스페이스에서 `manual-overrides.json`에 사람 검수 판정과 이유를 기록한 다음 `exp:regrade --run-id <run-id>`를 실행합니다. `summary.json`의 자동 판정과 검토 후 집계를 비교하고, 확정한 결과를 원고에 직접 반영합니다.
