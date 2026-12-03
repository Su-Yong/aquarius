# Aquarius 최종 발표 슬라이드 구상본

심수용 학부 졸업프로젝트 최종 심사 발표 구상본입니다. 지도교수는 이승규 교수님이며, 최종 발표 예정일은 2026년 12월 9일입니다.

총 29장의 16:9 도구 중립 렌더링 원고로 구성했습니다. 취지와 초기 계획에서 출발해 기능 명세와 핵심 방법론을 설명하고, 개발 과정과 라이브 시연을 거쳐 정량 실험 설계, 고찰, 결론과 참고문헌으로 이어집니다. 관련 기획 문서는 [구현 계획](../specs/final-presentation-slides-spec.md)에서 확인할 수 있으며, 개발 과정과 면담 근거는 저장소 외부 개발 기록(`aquarius-project-history.ko.md`)을 참조했습니다.

## 전체 목차

| 순번 | 파일 | 논문 섹션 | 슬라이드 제목 | 레이아웃 |
| --- | --- | --- | --- | --- |
| 01 | [01-cover.md](slides/01-cover.md) | 서론 | Aquarius: 읽기 전용 AI 어댑터와 동작 보존 변환을 결합한 규칙 기반 의미 정적 분석 및 포맷팅 시스템 | 표지 |
| 02 | [02-motivation.md](slides/02-motivation.md) | 서론 | 바이브 코딩에서 설계 기준을 지키는 문제 | 흐름도 |
| 03 | [03-problem-statement.md](slides/03-problem-statement.md) | 서론 | 비제약 AI 분석과 수정의 위험 | 비교표 |
| 04 | [04-related-work-gap.md](slides/04-related-work-gap.md) | 서론 | 선행 도구 및 연구와 Aquarius의 적용 범위 | 비교표와 분류도 |
| 05 | [05-objectives-rq.md](slides/05-objectives-rq.md) | 목표 및 계획 | 프로젝트 목표와 다섯 가지 연구 질문 | 질문표 |
| 06 | [06-plan-architecture.md](slides/06-plan-architecture.md) | 목표 및 계획 | 초기 개발 계획과 여섯 패키지 구조 | 단계 및 구조도 |
| 07 | [07-functional-overview.md](slides/07-functional-overview.md) | 기능 명세 | 설정에서 진단, 변환, 복원까지의 흐름 | 가로 흐름도 |
| 08 | [08-aqlint-spec.md](slides/08-aqlint-spec.md) | 기능 명세 | 의미 위반을 위치와 근거로 진단하는 aqlint | 진단 항목표 |
| 09 | [09-aqfmt-spec.md](slides/09-aqfmt-spec.md) | 기능 명세 | 동작 보존 변환을 미리 보고 적용하고 복원하는 aqfmt | 단계 비교표 |
| 10 | [10-extensibility-ux.md](slides/10-extensibility-ux.md) | 기능 명세 | 규칙 등록, 설정 추출, 어댑터 교체 | 기능별 비교표 |
| 11 | [11-method-readonly-adapter.md](slides/11-method-readonly-adapter.md) | 핵심 방법론 | 읽기 전용 샌드박스와 어댑터 계약 | 경계도와 구현 발췌 |
| 12 | [12-method-rule-loading.md](slides/12-method-rule-loading.md) | 핵심 방법론 | 대량 규칙의 2단계 참조 로딩 | 흐름도와 수치 비교 |
| 13 | [13-method-unified-diff-apply.md](slides/13-method-unified-diff-apply.md) | 핵심 방법론 | Unified Diff 부분 적용과 충돌 복구 | 분기 흐름도와 구현 발췌 |
| 14 | [14-method-bidirectional-rules.md](slides/14-method-bidirectional-rules.md) | 핵심 방법론 | 옵션으로 제어하는 동작 보존 변환 | 옵션 흐름도와 구현 발췌 |
| 15 | [15-method-provisional-update.md](slides/15-method-provisional-update.md) | 핵심 방법론 | 스코프별 병렬 분석과 잠정 결과 갱신 | 분기 흐름도와 구현 발췌 |
| 16 | [16-dev-timeline-early.md](slides/16-dev-timeline-early.md) | 개발 단계 및 의사결정 | 전반기 개발 과정과 주요 결정 | 2단 시간축 |
| 17 | [17-dev-timeline-late.md](slides/17-dev-timeline-late.md) | 개발 단계 및 의사결정 | 후반기 개발 과정과 주요 결정 | 2단 시간축 |
| 18 | [18-design-tradeoffs-feedback.md](slides/18-design-tradeoffs-feedback.md) | 개발 단계 및 의사결정 | 설계 대안과 지도교수 피드백 반영 | 병렬 매트릭스 |
| 19 | [19-demo-scenario.md](slides/19-demo-scenario.md) | 라이브 데모 | 진단, 변환, 복원 라이브 시연 | 절차 및 코드 2단 |
| 20 | [20-demo-fallback-summary.md](slides/20-demo-fallback-summary.md) | 라이브 데모 | 현장 대체 화면과 예상 결과 | 코드 비교 및 결과표 |
| 21 | [21-eval-setup.md](slides/21-eval-setup.md) | 실험 및 평가 | 다섯 연구 질문을 검증하는 실험 설계 | 실험 설계 표 |
| 22 | [22-eval-effectiveness.md](slides/22-eval-effectiveness.md) | 실험 및 평가 | 정적 검사를 통과한 사례의 진단과 구조 변환 | 범주별 비교 |
| 23 | [23-eval-safety.md](slides/23-eval-safety.md) | 실험 및 평가 | 변환 후 동작 보존과 실패 복구 | 안전성 검증 |
| 24 | [24-eval-practicality.md](slides/24-eval-practicality.md) | 실험 및 평가 | 실행 프로필과 입력 규모에 따른 시간 및 일관성 | 실행 성능 비교 |
| 25 | [25-eval-raw-llm-ablation.md](slides/25-eval-raw-llm-ablation.md) | 실험 및 평가 | 직접 지시와 Aquarius의 수정 범위 비교 | 대조군 비교 |
| 26 | [26-eval-idempotency-roundtrip.md](slides/26-eval-idempotency-roundtrip.md) | 실험 및 평가 | 수렴성과 가역성: 반복 적용 및 양방향 왕복 변환 | 단계별 결과 비교 |
| 27 | [27-eval-oss-observation.md](slides/27-eval-oss-observation.md) | 실험 및 평가 | 외부 오픈소스에서 관찰한 진단과 변경 규모 | 저장소별 관찰표 |
| 28 | [28-discussion-limitations.md](slides/28-discussion-limitations.md) | 고찰, 결론 및 참고문헌 | 타당성 위협, 현재 한계, 향후 과제 | 세 단계 고찰 |
| 29 | [29-conclusion-references.md](slides/29-conclusion-references.md) | 고찰, 결론 및 참고문헌 | 결론 및 참고문헌 | 결론과 2열 참고문헌 |

## 연구 질문과 평가 슬라이드

[05번 슬라이드](slides/05-objectives-rq.md)에서 다섯 연구 질문을 정의하고, [21번 슬라이드](slides/21-eval-setup.md)에서 공통 비교 조건을 정합니다. [29번 슬라이드](slides/29-conclusion-references.md)에서는 같은 순서로 결론을 종합합니다.

| 연구 질문 | 평가 슬라이드 | 비교 및 관찰 대상 |
| --- | --- | --- |
| 1. 효과성 | [22](slides/22-eval-effectiveness.md) | 정적 도구 사전 검사, 의미와 아키텍처 진단, 구조 변환 |
| 2. 안전성 | [23](slides/23-eval-safety.md) | 타입 검사와 동작 보존, 파일 스코프 부분 적용, 충돌 복구, 복원과 편집 보호 |
| 3. 실용성 | [24](slides/24-eval-practicality.md) | 어댑터와 실행 설정별 소요 시간, 완료율, 반복 일관성, 파일 수와 규칙 수에 따른 변화 |
| 4. 차별성 | [25](slides/25-eval-raw-llm-ablation.md) | 비제약 LLM 직접 지시와 Aquarius 파이프라인 |
| 5. 수렴성과 가역성 | [26](slides/26-eval-idempotency-roundtrip.md) | 반복 적용 무변경 수렴과 양방향 옵션 왕복 뒤 동작 보존 |

위 다섯 질문을 합성 사례로 평가한 뒤, [27번 외부 저장소 관찰](slides/27-eval-oss-observation.md)에서 실제 코드의 진단, 변경, 설정 추출 결과를 살펴봅니다.

## 렌더링 원고 작성 규약

- `slides/` 아래 각 파일은 두 자리 순번과 영문 슬러그 이름을 사용합니다. YAML 머리말은 `slide`(정수 순번), `id`(순번을 뺀 영문 슬러그), `section`(논문 섹션명), `title`(제목), `subtitle`(부제), `layout`(16:9 배치 유형), `assets`(참조 에셋 목록) 순서로 작성합니다. 참조 에셋이 없으면 `assets: []`로 표기합니다.
- 본문은 `## 핵심 메시지`, `## 레이아웃 명세`, `## 슬라이드 콘텐츠`, `## 시각 및 데이터 슬롯`의 네 개 2단계 제목으로 구성합니다. 콘텐츠의 3단계 제목은 머리말의 `title`과 일치시키며, 실제 렌더러에서는 제목을 한 번만 표시합니다.
- `## 레이아웃 명세`에서는 16:9 영역의 분할 비율, 배치, 강조 대상만 정의합니다. 색상이나 서체 같은 디자인 토큰은 실제 렌더링 단계에서 결정합니다.
- 한 장에는 핵심 주장 하나만 담고, 화면에는 간결한 항목, 표, 시각 자료를 배치합니다. 구조, 처리 흐름, 시간축은 Mermaid로 표현하고, 개별 코드 블록은 15줄 이내로 유지합니다.
- 코드 전후 비교는 **왼쪽 수정 전 / 오른쪽 수정 후** 두 칸으로 배치하고 변경된 줄과 블록을 강조합니다.
- 본문과 학술 용어는 자연스러운 한국어 습니다체로 작성하며, 코드, 명령어, 식별자, `Unified Diff` 같은 고유 기술 표기와 공식 영문 서지는 원표기를 유지합니다.
- 표지 학술 정보, 데모 실행 결과, 본 실험 수치는 각 슬롯에 채웁니다. 개발 과정의 사전 시연이나 재생 기록에는 날짜와 실행 조건을 명시해 본 평가와 구분합니다.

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

정량 실험 1~5는 통제 합성 사례를 사용하며, 실험 6은 고정된 외부 저장소 커밋에서 수행합니다. 아래 슬롯은 각 평가 슬라이드와 1:1로 대응합니다. 11월 5일 규칙 로딩 측정과 11월 18일 시연은 사전 개발 기록입니다. [실험 명세](../specs/evaluation-experiments-spec.md)

<!-- evaluation:start -->

| 실험과 슬라이드 | 측정 항목 | 결과 |
| --- | --- | --- |
| 실험 1 ([22](slides/22-eval-effectiveness.md)) | `E22-1` 정적 도구 사전 검사 통과 | 집계 전 |
| 실험 1 ([22](slides/22-eval-effectiveness.md)) | `E22-2` 의미 및 계약 위반 재현율 | 집계 전 |
| 실험 1 ([22](slides/22-eval-effectiveness.md)) | `E22-3` 아키텍처 위반 재현율 | 집계 전 |
| 실험 1 ([22](slides/22-eval-effectiveness.md)) | `E22-4` 전체 진단 정밀도와 음성 오탐률 | 집계 전 |
| 실험 1 ([22](slides/22-eval-effectiveness.md)) | `E22-5` 확정 판정률 | 집계 전 |
| 실험 1 ([22](slides/22-eval-effectiveness.md)) | `E22-6` 구조 변환 목표 충족률 | 집계 전 |
| 실험 2 ([23](slides/23-eval-safety.md)) | `E23-1` 타입 검사 통과율 | 집계 전 |
| 실험 2 ([23](slides/23-eval-safety.md)) | `E23-2` 단위 테스트 통과율 | 집계 전 |
| 실험 2 ([23](slides/23-eval-safety.md)) | `E23-3` 정상 파일 적용과 충돌 파일 보존 | 집계 전 |
| 실험 2 ([23](slides/23-eval-safety.md)) | `E23-4` 한 번의 실제 복구로 패치 적용 | 집계 전 |
| 실험 2 ([23](slides/23-eval-safety.md)) | `E23-5` 직전 적용 복원과 후속 편집 보호 | 집계 전 |
| 실험 3 ([24](slides/24-eval-practicality.md)) | `E24-1` 대표 사례 실행 시간 중앙값 | 집계 전 |
| 실험 3 ([24](slides/24-eval-practicality.md)) | `E24-2` 진단 반복 일관성과 대표 정확도 | 집계 전 |
| 실험 3 ([24](slides/24-eval-practicality.md)) | `E24-3` 변환 반복 일관성과 대표 목표 충족률 | 집계 전 |
| 실험 3 ([24](slides/24-eval-practicality.md)) | `E24-4` 실행 완료율 | 집계 전 |
| 실험 3 ([24](slides/24-eval-practicality.md)) | `E24-5` 파일 수에 따른 실행 시간 | 집계 전 |
| 실험 3 ([24](slides/24-eval-practicality.md)) | `E24-6` 활성 규칙 수에 따른 실행 시간 | 집계 전 |
| 실험 4 ([25](slides/25-eval-raw-llm-ablation.md)) | `E25-1` 규칙 준수율 | 집계 전 |
| 실험 4 ([25](slides/25-eval-raw-llm-ablation.md)) | `E25-2` 범위 외 수정률 | 집계 전 |
| 실험 4 ([25](slides/25-eval-raw-llm-ablation.md)) | `E25-3` 변환 출력 일관성 | 집계 전 |
| 실험 4 ([25](slides/25-eval-raw-llm-ablation.md)) | `E25-4` 단위 테스트 통과율 | 집계 전 |
| 실험 5 ([26](slides/26-eval-idempotency-roundtrip.md)) | `E26-1` 2회차 무변경률 | 집계 전 |
| 실험 5 ([26](slides/26-eval-idempotency-roundtrip.md)) | `E26-2` 3회차 무변경률 | 집계 전 |
| 실험 5 ([26](slides/26-eval-idempotency-roundtrip.md)) | `E26-3` 양방향 옵션 준수율 | 집계 전 |
| 실험 5 ([26](slides/26-eval-idempotency-roundtrip.md)) | `E26-4` 왕복 후 동작 보존과 바이트 일치 | 집계 전 |
| 실험 6 ([27](slides/27-eval-oss-observation.md)) | `E27-1` 진단 보고와 사람 검수 정밀도 | 집계 전 |
| 실험 6 ([27](slides/27-eval-oss-observation.md)) | `E27-2` 변경 규모와 타입 검사 및 테스트 | 집계 전 |
| 실험 6 ([27](slides/27-eval-oss-observation.md)) | `E27-3` 추출 설정의 스키마 유효성과 변경 제안 비율 | 집계 전 |

<!-- evaluation:end -->

## 참고문헌 검증 기록

### 도구 공식 문서

- ESLint 사용자 정의 규칙 작성과 진단 방식: [Custom Rules](https://eslint.org/docs/latest/extend/custom-rules)
- GitHub CodeQL 함수 내 및 전역 데이터 흐름 분석: [About data flow analysis](https://codeql.github.com/docs/writing-codeql-queries/about-data-flow-analysis/)
- Oxc 정적 린터와 포매터 문서: [Oxlint](https://oxc.rs/docs/guide/usage/linter), [Oxfmt](https://oxc.rs/docs/guide/tools/formatter)
- OpenAI Codex 명령줄 실행 안내: [Codex CLI](https://learn.chatgpt.com/docs/codex/cli)

### 정식 출판 논문

- Caitlin Sadowski, Emma Söderberg, Luke Church, Michal Sipko, Alberto Bacchelli. *Modern Code Review: A Case Study at Google*. ICSE-SEIP, 2018. 구글의 코드 리뷰 관행과 기준 공유를 분석한 사례 연구입니다. [DOI 10.1145/3183519.3183525](https://doi.org/10.1145/3183519.3183525), [Google Research](https://research.google/pubs/modern-code-review-a-case-study-at-google/)
- Delano Oliveira, Reydne Bruno, Fernanda Madeiral, Fernando Castor. *Evaluating Code Readability and Legibility: An Examination of Human-centric Studies*. IEEE ICSME, 2020. 가독성 평가에서 사람의 이해 과제와 측정 변수를 체계적으로 조사했습니다. [DOI 10.1109/ICSME46990.2020.00041](https://doi.org/10.1109/ICSME46990.2020.00041), [IEEE 출판본](https://conferences.computer.org/icsme/pdfs/ICSME2020-1oOutvkGTwF4GyVvNtr3Mm/561900a348/561900a348.pdf)
- Nalin Wadhwa, Jui Pradhan, Atharv Sonwane, Surya Prakash Sahu, Nagarajan Natarajan, Aditya Kanade, Suresh Parthasarathy, Sriram Rajamani. *CORE: Resolving Code Quality Issues using LLMs*. Proceedings of the ACM on Software Engineering 1(FSE), 2024. 정적 분석 경고의 수정 후보를 생성하고 의도치 않은 변경을 선별해 걸러내는 접근을 제시했습니다. [DOI 10.1145/3643762](https://doi.org/10.1145/3643762), [Microsoft Research](https://www.microsoft.com/en-us/research/publication/core-resolving-code-quality-issues-using-llms/)
- Yufan Cai, Zhe Hou, David Sanán, Xiaokun Luan, Yun Lin, Jun Sun, Jin Song Dong. *Automated Program Refinement: Guide and Verify Code Large Language Model with Refinement Calculus*. Proceedings of the ACM on Programming Languages 9(POPL), 2025. 형식 명세로 코드 생성을 유도하고 생성 코드와 증명 의무를 검증하는 체계를 제안했습니다. [DOI 10.1145/3704905](https://doi.org/10.1145/3704905), [기관 수록본](https://hdl.handle.net/10072/435175)

## 실험 재현

Aquarius 루트에서 아래 명령을 실행합니다. 사전 프로브가 모델 옵션과 외부 저장소의 기준 커밋을 확인합니다. 본실험은 공백 2칸 게이트를 사용하고 각 도구의 기본값 결과도 저장합니다.

```sh
pnpm install --frozen-lockfile
pnpm build
pnpm --filter @aquarius/experiments exp:probe
pnpm --filter @aquarius/experiments exp:run --exp 1,2,3,4,5,6 --gate shared-indent
```

실행 중단 후에는 `exp:run --resume <run-id>`로 남은 측정을 이어갑니다. 사람이 진단과 변환을 검토하고 해당 실행의 `manual-overrides.json`에 판정과 이유를 기록한 뒤, `exp:regrade --run-id <run-id>`와 `exp:sync-slides --run-id <run-id>`를 같은 워크스페이스에서 차례로 실행합니다. 원래 자동 판정과 검토 후 집계는 모두 `summary.json`에 남습니다.
