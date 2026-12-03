# Aquarius 최종 발표 슬라이드 구상본 구현 계획

## 목표

심수용 학생의 학부 졸업프로젝트 **Aquarius** 최종 심사 발표(지도교수 이승규, 최종 발표 예정일 2026년 12월 9일)를 위해, 추후 Slidev·HTML/React·PPT·Keynote·PDF 등 어느 슬라이드 렌더러로도 바로 옮길 수 있는 **도구 중립 슬라이드 렌더링 소스 `.md` 파일 세트(총 28장)**와 상위 인덱스 문서(`docs/presentation/README.md`)를 구축한다.

- **핵심 서사와 발표 방향(사용자 결정)**:
  - 엔지니어링 난제와 아키텍처 설계를 중심으로 전개하되, 단순 구현 나열이 아니라 **소프트웨어 공학 학회 논문 형식(서론 → 목표 및 계획 → 기능 명세 → 핵심 방법론 → 개발 단계 및 의사결정 → 라이브 데모 → 실험 및 평가 → 고찰·결론 및 참고문헌)**에 맞춘다.
  - 지도교수님의 최종 발표 가이드(취지, 무엇을 하려고 했는지, 계획한 것, 데모 전 기능적 측면의 적당한 디테일, 단계별·주차별 고민 내역 리스트업, 데모)를 순차 흐름 안에 빠짐없이 녹인다.
  - 발표 시간 제약에 억지로 맞추기보다 스토리 완결성을 우선해 **1슬라이드 = 1논지·1방법론·1실험** 원칙의 28장 구성으로 설계한다.
  - 구어체 발표 대본(스크립트)과 별도 Q&A 부록 슬라이드는 만들지 않으며, 마지막 슬라이드(`28`)에 결론 요약과 참고문헌을 함께 배치한다.
  - 이번 구현 범위는 `docs/presentation/` 아래의 슬라이드 구상본 `.md` 파일과 `README.md` 작성으로 한정한다. 실제 `demo/` 코드 개편과 정량 실험 실행은 별도 후속 작업으로 분리하되, 구상본 안에 구체적인 데모 시나리오 초안·실행 절차·실험 설계와 `[측정 필요]`/`[실행 결과 확정 후 갱신]` 슬롯을 모두 갖춘다.

## 핵심 동작

### 1. 저장 경로, 파일 구조 및 명명 규칙 (사용자 결정)

- 모든 결과물은 신규 디렉터리 `docs/presentation/` 아래에 생성한다.
  - 전체 목차 및 관리 문서: `docs/presentation/README.md` (신규 제안 위치)
  - 개별 슬라이드 렌더링 소스: `docs/presentation/slides/01-cover.md` ~ `28-conclusion-references.md` (신규 제안 위치)
- 파일명은 `2자리 순번 + 영문 슬러그` 규칙을 사용하고, `docs/presentation/README.md` 목차 표에서 각 파일의 한국어 슬라이드 제목과 링크를 1:1로 매핑한다.
- 기존 테스트용 표지 이미지 `docs/aquarius-cover.png`는 폐기 대상이므로 모든 슬라이드에서 완전히 제외한다.

### 2. 슬라이드 렌더링 소스 `.md` 표준 스키마 및 언어·시각 규칙

- **언어 표기(사용자 결정)**: 코드·CLI 명령어·패키지명·규칙 ID·파일 경로만 영문을 유지하고, 논문 섹션명·학술 용어·슬라이드 본문은 **전면 한국어**로 작성한다(예: `서론`, `선행 연구`, `핵심 방법론`, `제거 비교 실험`, `타당성 위협`, `결론 및 참고문헌`).
- **순수 렌더링 소스 파일 스키마(사용자 결정 + 에이전트 임시 가정)**:
  - 구어체 발표 대본과 비렌더링 산문을 완전히 배제한다.
  - 각 슬라이드 `.md` 파일은 YAML frontmatter + 4개 본문 섹션으로 구성한다.
    - YAML frontmatter(파서 호환 영문 키는 에이전트 임시 가정): `slide`(1~28), `id`(영문 슬러그), `section`(한국어 논문 섹션명), `title`(한국어 제목), `subtitle`(한국어 부제), `layout`(16:9 레이아웃 타입), `assets`(참조 에셋 목록; 표지 이미지 없음)
    - `## 핵심 메시지`: 슬라이드 핵심 주장 1문장(상단 콜아웃 또는 하단 요약 배너용)
    - `## 레이아웃 명세`: 16:9 기준 화면 영역 분할 비율, 카드·표·다이어그램 배치, 시각 계층 지시(색상·폰트 디자인 토큰은 지정하지 않고 레이아웃 구조만 명세 — 사용자 결정)
    - `## 슬라이드 콘텐츠`: 화면에 그대로 렌더링될 한국어 제목·핵심 불릿(장표당 3~5줄 내외 압축)·Markdown 표·10~15줄 이내 코드/Diff·Mermaid 다이어그램 원고
    - `## 시각·데이터 슬롯`: `[측정 필요]` 실험 지표 슬롯, `[실행 결과 확정 후 갱신]` 데모 출력 슬롯, `[소속/과목명 기입]` 메타 슬롯, 강조 하이라이트 조건 등
- **시각 밀도 및 코드 비교 규칙**:
  - 시각 자료 중심 균형형(사용자 결정): 줄글을 피하고 아키텍처·파이프라인·타임라인은 Mermaid로, 비교·실험은 표/차트 명세로, 코드 변화는 10~15줄 이내 짧은 Diff로 압축한다.
  - 코드 전후 비교 레이아웃(에이전트 임시 가정, 2026-11-18 지도교수 피드백 반영): 코드 전후를 비교하는 모든 슬라이드는 **좌측 수정 전(Before) / 우측 수정 후(After) 2단 분할 + 변경된 줄·블록 하이라이트**를 기본 배치로 명세한다.
  - 표지 슬라이드(`01-cover.md`): 학술 논문형 제목(`Aquarius: 읽기 전용 AI 어댑터와 동작 보존 변환을 결합한 규칙 기반 의미 정적 분석 및 포맷팅 시스템`, 부제 `aqlint·aqfmt의 아키텍처 설계, 안전장치, 그리고 정량 평가`)과 16:9 타이포 중심 레이아웃으로 구성한다(사용자 결정). 확인된 학술 메타정보(발표자 심수용, 지도교수 이승규, 발표 예정일 2026년 12월 9일)는 선반영하고, 확인되지 않은 소속·과목명은 `[소속/과목명 기입]` 슬롯으로 유지한다(에이전트 임시 가정).

### 3. 검증된 사실 기반 콘텐츠 통합 기준 (확인한 사실)

슬라이드 작성 시 추측이나 미확인 수치를 확정값처럼 쓰지 않고, 아래 검증된 출처의 사실만 정확히 구분해 인용한다.

- **워크스페이스 패키지 및 규칙 규모** (`packages/*/package.json`, `packages/rules/dist/index.mjs` 빌드 2026-11-25 20:54):
  - 6개 패키지 모두 `0.2.2`: `@aqtools/core`, `@aqtools/aqlint`(AI 기반 규칙 진단), `@aqtools/aqfmt`(AI 기반 동작 보존 변환), `@aqtools/rules`, `@aqtools/codex`(읽기 전용 Codex CLI 어댑터), `@aqtools/antigravity`(읽기 전용 Antigravity CLI 어댑터).
  - 빌드된 규칙 카탈로그: **진단 규칙 377개**, **포맷 규칙 48개**(구조화 양방향 옵션 47개 + `structure/organize-blocks`), **프리셋 5개**(`all`, `format-safe`, `format-recommended`, `format-tests`, `format-refactor`).
- **어댑터 보안 격리 및 옵션** (`packages/codex/src/options.ts:7, 17, 43-100`, `.aqlintrc.json`, `.aqfmtrc.json`):
  - `@aqtools/codex`는 `serviceTier: "ultrafast"`를 1급 옵션으로 지원하며, `DISABLED_FEATURES` 17개 비활성화와 `protectedConfig` 33개 키 보호를 통해 읽기 전용·샌드박스 격리를 강제한다.
  - `.aqfmtrc.json`에는 `@aqtools/antigravity`(`effort: "low"`, `fileBatchSize: 4`, `maxConcurrency: 4`)가 설정되어 있다.
- **개발 이력, 지도교수 피드백 및 기존 실측 기록** (`/Users/suyong/Documents/khu/4-2/project/docs/reports/aquarius-project-history.ko.md`, `git log`, `docs/specs/*-spec.md`):
  - 초기 취지·목표·계획: 바이브 코딩 반복으로 인한 코드 복잡화·의도치 않은 구조 변경·프롬프트 반복 설명 문제 해결 → 가칭 AgentLint v0.1·v0.2(9/15) → 9/30 기초조사서 → 11/13 중간보고서(4패키지·진단 377·변환 3) → 11월 하순 6패키지·변환 48·`v0.2.2`.
  - 품질 분류 조사(9/21~23): 57개 출처·157개 관찰 → 46개 규칙군, 7개 보호 목적, 분석 능력 L0~L5 + 증거 축 분리.
  - 룰 참조 로딩 검증(11/5): 377개 활성 룰·12개 파일 실행에서 `unknown` 203건이 발생한 문제를 계기로 목록·상세 파일 분리 및 해시 캐싱을 도입해 동일 377개 룰 JSON을 **1,220,558자 → 159,630자(86.9% 감소)**로 축소(초기 안내 포함 프롬프트 166,222자).
  - 실제 Windows/Codex 영화 예매 데모(11/18): 3개 파일 변환, 오류 0, 전후 13개 테스트 100% 일치, 약 65초, Git 밖 실행 시 `--undo` 불가 경고 확인.
  - Antigravity 어댑터 보정(11/26): 중간 업데이트 반복으로 최종 JSON이 누락된 배치 발견 → 해당 어댑터는 최종 JSON만 요청하도록 보정, 기록 응답 재생 `--check`에서 7파일 검토·5개 제안·0실패 확인.
  - 9/29 합성 구조 비교(수작업 Before/After): Aquarius 자동 수정 성능이 아니라 "구조 차이를 관찰 가능한 지표로 정의하는 초기 배경 사례"로만 구분 표기.
  - 지도교수 6회 면담 핵심 피드백: 전후 차이 사례(9/16), 눈에 띄는 Before/After·관찰 가능한 지표·영감 문헌 정식 출판본 우선 표기(9/23), "잃는 것" 답변과 직전 실행 `--undo` 롤백(9/30·10/7), 룰 증가 시 속도와 검사 단위(10/14), 배치 병렬 처리와 좌/우 비교·변경 강조(11/11·11/18), 최종 발표 순차 구성(11/25).
- **기존 보고서 정식 검증 참고문헌** (`aquarius-project-history.ko.md` §4):
  - `Sadowski et al., Modern Code Review: A Case Study at Google, ICSE-SEIP 2018, DOI: 10.1145/3183519.3183525`
  - `Oliveira et al., Evaluating Code Readability and Legibility: An Examination of Human-centric Studies, ICSME 2020, DOI: 10.1109/ICSME46990.2020.00041` (arXiv 대신 ICSME 2020 정식 출판본 우선 표기)
  - `ESLint Custom Rules`, `GitHub CodeQL (About data flow analysis)`, `Semgrep (Taint analysis overview)`

### 4. 전체 28장 논문형 슬라이드 구성 및 연구 질문 1:1 매핑 (사용자 결정)

| 번호 | 파일명 (`docs/presentation/slides/`) | 한국어 논문 섹션 | 슬라이드 주제 및 핵심 역할 |
| --- | --- | --- | --- |
| 01 | `01-cover.md` | 1. 서론 | 학술 논문형 표지(16:9 타이포 중심, `docs/aquarius-cover.png` 제외, 발표자 심수용·지도교수 이승규·2026-12-09·`[소속/과목명 기입]`) |
| 02 | `02-motivation.md` | 1. 서론 | 취지 및 배경: 바이브 코딩 반복에 따른 구조 붕괴와 정적 린터·포매터의 표현 한계 |
| 03 | `03-problem-statement.md` | 1. 서론 | 문제 정의: 비제약 LLM 직접 적용의 4대 위험(비결정성·범위 외 수정·컨텍스트 비대화·벤더 종속성)과 "잃는 것·롤백" 문제 |
| 04 | `04-related-work-gap.md` | 1. 서론 | 선행 도구·연구 비교와 공백(ESLint/Oxlint/Prettier/CodeQL/Semgrep, Sadowski 2018, Oliveira 2020, 57출처·46규칙군·L0~L5 분류 조사 대비 Aquarius 위치) |
| 05 | `05-objectives-rq.md` | 2. 목표 및 계획 | 프로젝트 목표("뭘 하려고 했는지")와 5개 연구 질문(효과성·안전성·실용성·차별성·수렴성/가역성) 정의 |
| 06 | `06-plan-architecture.md` | 2. 목표 및 계획 | 초기 계획("계획한 것", AgentLint v0.1/v0.2 → 기초조사서 → 중간보고서 → 최종)과 `@aqtools/*` 6개 패키지 전체 청사진 |
| 07 | `07-functional-overview.md` | 3. 기능 명세 | 데모 전 기능적 개요: 설정 → 진단(`aqlint`) → 검사/변환(`aqfmt`) → 복원(`--undo`) 전체 사용자 워크플로 |
| 08 | `08-aqlint-spec.md` | 3. 기능 명세 | `aqlint` 기능 명세: 377개 의미·계약·아키텍처 규칙, 위치·근거·심각도 리포트, 텍스트/JSON 출력 |
| 09 | `09-aqfmt-spec.md` | 3. 기능 명세 | `aqfmt` 기능 명세: 48개 동작 보존·양방향 규칙, `--check` 미리보기, 적용 및 `--undo` 안전 복원 |
| 10 | `10-extensibility-ux.md` | 3. 기능 명세 | 확장성과 도입 경험: 플러그인·5개 프리셋 분리, `extract-config` 설정 자동 추출, 멀티 어댑터 교체 |
| 11 | `11-method-readonly-adapter.md` | 4. 핵심 방법론 | 방법론 1: 읽기 전용 샌드박스 어댑터 계약(`@aqtools/codex` 17개 비활성화·33개 보호 키·`ultrafast`, `@aqtools/antigravity` 공통 계약) |
| 12 | `12-method-rule-loading.md` | 4. 핵심 방법론 | 방법론 2: 377개 대량 룰의 2단계 참조 로딩 및 해시 캐싱(11/5 실측: 1,220,558→159,630자, 86.9% 축소) |
| 13 | `13-method-unified-diff-apply.md` | 4. 핵심 방법론 | 방법론 3: Unified Diff 치환, 파일 스코프 부분 적용, 1회 AI 충돌 병합 복구 및 Git 기반 `--undo` 안전 중단 |
| 14 | `14-method-bidirectional-rules.md` | 4. 핵심 방법론 | 방법론 4: 구조화 양방향 포맷 규칙 v2(48개)와 실행 순서 보존 관심사 블록 정리(`structure/organize-blocks`) |
| 15 | `15-method-provisional-update.md` | 4. 핵심 방법론 | 방법론 5: 스코프별 배치 병렬 실행 및 잠정 분석 업데이트(Codex 실시간 갱신·미완료 스냅샷 및 Antigravity 최종 JSON 보정 사례) |
| 16 | `16-dev-timeline-early.md` | 5. 개발 단계 및 의사결정 | 전반기 개발·고민 타임라인(9~10월): 취지·AgentLint 피벗·57출처 분류 조사·9/29 합성 지표·`--undo` 범위 확정·10/28 첫 PoC |
| 17 | `17-dev-timeline-late.md` | 5. 개발 단계 및 의사결정 | 후반기 개발·고민 타임라인(11월): 377규칙·`unknown` 203건→분리 캐싱·프리셋/배치·중간보고서·11/18 영화 예매 데모·v2/부분 적용/`extract-config`/`v0.2.2`/Antigravity |
| 18 | `18-design-tradeoffs-feedback.md` | 5. 개발 단계 및 의사결정 | 핵심 설계 트레이드오프(문제→검토 대안→최종 결정 5~6건) 및 6회 지도교수 면담 피드백 반영 매트릭스 |
| 19 | `19-demo-scenario.md` | 6. 라이브 데모 | 라이브 데모 설계(`@aqtools/codex` `serviceTier: "ultrafast"`): 단일 도메인 1~2파일 + Vitest, 5단계 풀 사이클 + 양방향 옵션 1줄 반전 시연 흐름과 코드 초안 |
| 20 | `20-demo-fallback-summary.md` | 6. 라이브 데모 | 데모 핵심 결과 요약 및 현장 지연/장애 폴백 스냅샷(좌측 수정 전 / 우측 수정 후 + 변경 강조, 예상 출력·Diff, `[실행 결과 확정 후 갱신]`) |
| 21 | `21-eval-setup.md` | 7. 실험 및 평가 | 실험 설계: 연구 질문 1~5 매핑, 혼합 벤치마크(통제 합성 스위트 + `packages/` 일부), 대조군, 지표 정의 |
| 22 | `22-eval-effectiveness.md` | 7. 실험 및 평가 | 실험 1(연구 질문 1 — 효과성): `oxlint`/`oxfmt` vs `aqlint`/`aqfmt` 규칙 카테고리별 탐지·변환 비교 (`[측정 필요]`) |
| 23 | `23-eval-safety.md` | 7. 실험 및 평가 | 실험 2(연구 질문 2 — 안전성): 변환 전후 `tsc`·단위 테스트 동작 보존률 및 부분 적용·충돌 복구 성공률 (`[측정 필요]`, 11/18 13/13 사전 사례 구분) |
| 24 | `24-eval-practicality.md` | 7. 실험 및 평가 | 실험 3(연구 질문 3 — 실용성): `@aqtools/codex`(`ultrafast` 등) vs `@aqtools/antigravity` 실행 시간 및 반복 일관성 (`[측정 필요]`) |
| 25 | `25-eval-raw-llm-ablation.md` | 7. 실험 및 평가 | 실험 4-1(연구 질문 4 — 차별성 제거 비교): 비제약 일반 LLM 직접 프롬프트 vs Aquarius 파이프라인(규칙 준수·범위 외 수정·출력 일관성·테스트 통과율, `[측정 필요]`) |
| 26 | `26-eval-idempotency-roundtrip.md` | 7. 실험 및 평가 | 실험 4-2(연구 질문 5 — 수렴성·가역성): `aqfmt` 2~3회 반복 0-diff 멱등성 수렴률 및 양방향 옵션 왕복 변환 동작 보존률 (`[측정 필요]`) |
| 27 | `27-discussion-limitations.md` | 8. 고찰·결론 및 참고문헌 | 고찰 3단 구조: 타당성 위협(내적·외적·구성) + 현재 한계 및 정적 도구 상호 보완 계층 포지셔닝 + 향후 연구 과제 |
| 28 | `28-conclusion-references.md` | 8. 고찰·결론 및 참고문헌 | 결론 요약(상단 40%, 연구 질문 1~5 종합) + 핵심 참고문헌 7~8건(하단 60%, 좌측 도구 문서 3~4건 / 우측 정식 출판 학술 논문 3~4편 2열) |

## 구현 할 일

- [ ] 1. LLM 기반 코드 분석·리팩토링 분야 정식 출판 학술 논문 1~2편 웹 서지 검증하기
  - 동작과 조건: 마지막 슬라이드(`28-conclusion-references.md`)와 선행 연구(`04-related-work-gap.md`)에 추가할 LLM 기반 코드 리뷰·정적 분석 보완·동작 보존 리팩토링 관련 정식 출판 논문 1~2편을 웹 검색으로 조회해 제목, 저자, 정식 출판 학회/저널, 연도, DOI/공식 URL을 확인한다. 9/23 지도교수 지침에 따라 arXiv 프리프린트보다 정식 출판본을 우선하며, 기존 보고서에서 이미 검증된 `Sadowski et al. (ICSE-SEIP 2018)`·`Oliveira et al. (ICSME 2020)` 및 도구 공식 문서(`ESLint`, `CodeQL`/`Semgrep`, `Oxc`, `OpenAI Codex CLI`)와 합쳐 7~8건 세트를 확정한다.
  - 구현 위치: 신규 생성할 `docs/presentation/slides/04-related-work-gap.md`, `docs/presentation/slides/28-conclusion-references.md` 및 참조 출처 기록용 `docs/presentation/README.md`
  - 순서와 의존성: `04`, `28`번 슬라이드 작성 전에 먼저 완료해야 한다.
  - 완료 기준: 추가 선정된 1~2편 모두 실제 출판 학회/저널·저자·연도·DOI(또는 공식 퍼블리셔 URL)가 웹 검색으로 교차 검증되어 있고, 미검증 추측 서지가 0건이다.

- [ ] 2. 전체 목차·관리 인덱스 문서 `docs/presentation/README.md` 작성하기
  - 동작과 조건: 28장 전체 슬라이드 목차표(순번, 영문 슬러그 파일 링크, 한국어 논문 섹션, 한국어 슬라이드 제목, 레이아웃 타입), 5개 연구 질문↔평가 슬라이드 1:1 매핑표, 16:9 순수 렌더링 소스 `.md` 작성 규약(YAML 키·한국어 4개 섹션·좌/우 Before/After 규칙·색상 토큰 미지정 정책), 별도 후속 작업용 라이브 데모(`@aqtools/codex` `ultrafast`) 개편·리허설 체크리스트, 실험 1~5의 `[측정 필요]` 항목 종합 추적표를 한 문서에 정리한다.
  - 구현 위치: `docs/presentation/README.md` (신규 제안 위치)
  - 순서와 의존성: 28장 전체 구조를 먼저 고정하는 기준 문서로 초안을 작성하고, 작업 3~7 완료 후 링크와 슬롯 개수를 최종 동기화한다.
  - 완료 기준: 28개 슬라이드 파일 전부의 상대 링크와 한국어 제목이 일치하고, 데모 준비표와 실험 1~5 측정 체크리스트가 각 해당 슬라이드의 슬롯 표기와 1:1로 대응한다.

- [ ] 3. 서론 및 목표·계획 슬라이드 6장(`01`~`06`) 작성하기
  - 동작과 조건:
    - `01-cover.md`: 16:9 타이포 중심 학술 논문 표지 레이아웃(`docs/aquarius-cover.png` 제외), 확정된 학술 제목·부제, 확인된 학술 메타정보(심수용, 지도교수 이승규, 2026년 12월 9일) 및 `[소속/과목명 기입]` 슬롯을 배치한다.
    - `02-motivation.md`~`04-related-work-gap.md`: 바이브 코딩 반복으로 인한 설계 붕괴·정적 도구의 표현 한계(취지), 비제약 LLM 직접 적용의 4대 위험과 "잃는 것·롤백" 문제, 기존 도구(`ESLint`/`Oxlint`/`Prettier`/`CodeQL`/`Semgrep`)·선행 연구(`Sadowski 2018`, `Oliveira 2020`, 검증 논문) 및 9/21~23 품질 분류 조사(57출처·157관찰→46규칙군·7보호 목적·L0~L5) 대비 Aquarius의 연구 공백을 Mermaid/비교표로 작성한다.
    - `05-objectives-rq.md`~`06-plan-architecture.md`: 프로젝트 목표("뭘 하려고 했는지")와 5개 연구 질문(효과성·안전성·실용성·차별성·수렴성/가역성), 초기 계획(AgentLint v0.1/v0.2 → 기초조사서 → 중간보고서 → 최종) 및 `@aqtools/*` 6개 패키지 의존 경계 청사진을 작성한다.
  - 구현 위치: `docs/presentation/slides/01-cover.md` ~ `06-plan-architecture.md` (신규 제안 위치; 근거 출처는 `/Users/suyong/Documents/khu/4-2/project/docs/reports/aquarius-project-history.ko.md`, `packages/*/package.json`)
  - 순서와 의존성: 작업 1(선행 연구 문헌 검증) 완료 후 `04`를 확정한다.
  - 완료 기준: 6장 모두 순수 렌더링 소스 스키마(YAML frontmatter + 4개 한국어 섹션, 대본 없음, 전면 한국어 표기)를 지키며, `01`에 폐기 이미지 참조가 없고, `05`의 5개 연구 질문이 `21~26`과 정확히 같은 명칭으로 대응한다.

- [ ] 4. 데모 전 기능 명세 4장(`07`~`10`) 및 핵심 방법론 5장(`11`~`15`) 작성하기
  - 동작과 조건:
    - `07-functional-overview.md`~`10-extensibility-ux.md`: 교수님 가이드("데모 전 너무 강하지 않은 기능적 측면 정리")에 맞춰 전체 워크플로, `aqlint`(진단 377개·위치/근거/심각도·텍스트/JSON), `aqfmt`(변환 48개·`--check`·`--undo`), 확장성(플러그인·5개 프리셋 분리·`extract-config`·멀티 어댑터)을 간결하게 정리한다.
    - `11-method-readonly-adapter.md`~`15-method-provisional-update.md`: 단순 구현 나열을 피하고 논문 방법론 형식으로 5대 기술 기여를 작성하되, 각 장에 실제 저장소에서 발췌한 10~15줄 이내 설정/프로토콜 스니펫과 Mermaid 다이어그램을 결합한다. 구체적으로 `11`은 `packages/codex/src/options.ts`의 17개 비활성화 기능·33개 보호 키·`serviceTier: "ultrafast"` 및 `@aqtools/antigravity` 공통 계약, `12`는 2단계 룰 참조 로딩·해시 캐싱과 11/5 실측 `1,220,558→159,630자`(86.9% 축소), `13`은 Unified Diff 치환·파일 스코프 부분 적용·1회 충돌 복구·Git 기반 `--undo` 안전 중단, `14`는 양방향 규칙 v2와 `structure/organize-blocks` 실행 순서 보존, `15`는 스코프별 배치 병렬 실행·잠정 분석 업데이트 및 11/26 Antigravity 최종 JSON 보정 사례를 담는다. 코드 비교가 있는 장표는 좌측 수정 전 / 우측 수정 후 + 변경 강조 레이아웃을 따른다.
  - 구현 위치: `docs/presentation/slides/07-functional-overview.md` ~ `15-method-provisional-update.md` (신규 제안 위치; 스니펫 발췌 기준은 `packages/codex/src/options.ts`, `.aqlintrc.json`, `.aqfmtrc.json`, `packages/rules/dist/index.mjs`, `docs/specs/*.md`, `aquarius-project-history.ko.md`)
  - 순서와 의존성: 작업 2와 병행 가능하며, 실제 저장소 파일의 식별자·옵션명을 재확인해 정확히 인용한다.
  - 완료 기준: 9장 모두 실제 확인된 수치(377/48/5/17/33/86.9%)와 코드 스니펫(15줄 이내)이 저장소 사실과 일치하며, 미확인 수치를 단정하지 않는다.

- [ ] 5. 개발 단계·주간 고민 타임라인 및 의사결정 3장(`16`~`18`) 작성하기
  - 동작과 조건:
    - `16-dev-timeline-early.md`: 9~10월 전반기 시기별 작업·핵심 고민·결정 타임라인(9/4~14 배정, 9/15~16 AgentLint v0.1/v0.2·1차 면담, 9/21~23 모노레포 초기화·57출처 46규칙군 L0~L5 분류 조사·2차 면담, 9/23~30 합성 정량 지표 탐색·기초조사서, 10/7 `--undo` 범위 확정, 10/14 검사 단위·속도 고민, 10/19~21 중간고사 휴회, 10/28 코어 구현·첫 실제 PoC).
    - `17-dev-timeline-late.md`: 11월 후반기 시기별 타임라인(11/4~5 377규칙·`unknown` 203건→분리 캐싱 86.9% 축소·Oxc 도입, 11/10~11 프리셋 분리·스코프별 배치·`aqfmt` 패리티, 11/13 중간보고서, 11/18 Windows/Codex 영화 예매 데모 3파일·13테스트·65초, 11/23~25 어댑터 분리·규칙 v2 48개·관심사 그룹핑·Unified Diff 부분 적용·`extract-config`·`v0.2.2`, 11/26~28 `@aqtools/antigravity` 추가 및 JSON 누락 보정).
    - `18-design-tradeoffs-feedback.md`: 개발 중 부딪힌 핵심 설계 트레이드오프 5~6건(문제 → 검토 대안 → 최종 결정)과 6회 지도교수 면담 피드백("잃는 것·롤백", "대기 시간 배치", "좌우 Before/After 강조", "정식 출판본 우선 표기", "발표 흐름")이 실제 설계·발표에 반영된 결과를 매트릭스 표로 정리한다.
  - 구현 위치: `docs/presentation/slides/16-dev-timeline-early.md` ~ `18-design-tradeoffs-feedback.md` (신규 제안 위치; 출처는 `/Users/suyong/Documents/khu/4-2/project/docs/reports/aquarius-project-history.ko.md`, `git log`, `docs/specs/*-spec.md`)
  - 순서와 의존성: 작업 3·4와 병행 가능하다.
  - 완료 기준: 기록이 없는 항목(예: 10/14 Jev 실험 결과, 중간고사 주간 구현)을 임의로 꾸며내지 않고 확인된 사실만 표기하며, 9월~11월 전 기간의 고민과 지도교수 피드백이 빠짐없이 연결된다.

- [ ] 6. 라이브 데모 시나리오 및 현장 폴백 2장(`19`~`20`) 작성하기
  - 동작과 조건:
    - `19-demo-scenario.md`: `@aqtools/codex` `serviceTier: "ultrafast"` 환경과 개편 예정 단일 도메인 미니 모듈(1~2파일 + Vitest 단위 테스트)을 기준으로, ① 정적 검사(`tsc`/`oxlint`/`oxfmt`) 0에러 통과 → ② `aqlint` 3건 의미 결함 탐지(`contracts/no-input-mutation`, `resource/release-on-exit`, `error/no-failure-as-success`) → ③ `aqfmt` 동작 보존 변환(`control-flow/exit-style`, `expressions/condition-readability`, `structure/organize-blocks`) + `vitest` 100% 통과 → ④ `aqfmt --undo` 즉시 복원 → ⑤ 양방향 포맷 옵션 1줄 반전 재실행의 5단계 CLI 흐름과 대표 Before 코드 초안을 작성한다.
    - `20-demo-fallback-summary.md`: 발표 현장 지연·네트워크 오류 시 즉시 대체할 정적 폴백 슬라이드로, 좌측 수정 전 / 우측 수정 후 코드 Diff(변경 줄·블록 하이라이트 명세), 예상 `aqlint` 진단 요약, `vitest` 통과·`--undo`·양방향 반전 결과를 렌더링 가능한 형태로 작성하되 실제 라이브 실행 후 교체할 출력 영역에 `[실행 결과 확정 후 갱신]` 슬롯을 명확히 표시한다.
  - 구현 위치: `docs/presentation/slides/19-demo-scenario.md`, `docs/presentation/slides/20-demo-fallback-summary.md` (신규 제안 위치)
  - 순서와 의존성: 작업 4(규칙 ID 및 `codex` 옵션 확인)와 일치시켜 작성하며, 실제 `demo/` 코드 개편은 별도 후속 작업으로 남긴다.
  - 완료 기준: 5단계 명령어·규칙 ID·`serviceTier: "ultrafast"` 옵션명이 실제 구현과 일치하고, 좌/우 Before/After 비교 구조와 `[실행 결과 확정 후 갱신]` 슬롯이 누락 없이 포함된다.

- [ ] 7. 실험 설계·5축 평가 6장(`21`~`26`) 및 고찰·결론·참고문헌 2장(`27`~`28`) 작성하기
  - 동작과 조건:
    - `21-eval-setup.md`: 연구 질문 1~5와 5개 평가 슬라이드 매핑표, 혼합 벤치마크 코드셋(통제 합성 테스트 스위트 + Aquarius `packages/` 일부) 구성, 대조군(`oxlint`/`oxfmt`, 비제약 일반 LLM 직접 프롬프트, `@aqtools/codex` vs `@aqtools/antigravity`), 평가 지표 및 `unknown`의 재현율 처리 기준(기초조사서 기준: 실제 위반을 `unknown`으로 남기면 놓침으로 집계)을 명세한다.
    - `22-eval-effectiveness.md`~`26-eval-idempotency-roundtrip.md`: 연구 질문 1~5 각각에 1:1 대응하는 결과 표·차트 명세 슬라이드를 작성한다. 본 실험 수치는 임의로 채우지 않고 `[측정 필요]` 슬롯으로 명시하며, `23`에 11/18 영화 예매 데모(3파일·13/13 테스트 일치) 같은 사전 확인 사례를 언급할 때는 본 벤치마크 실측과 명확히 구분한다.
    - `27-discussion-limitations.md`: 논문 표준 3단 구조(타당성 위협 — 내적·외적·구성 / 현재 한계 및 정적 도구 상호 보완 계층 포지셔닝 / 향후 과제 — 로컬·경량 모델, Git diff 증분 분석, IDE·CI 연동 등)로 작성한다.
    - `28-conclusion-references.md`: 상단 40%에 연구 질문 1~5 중심 결론 요약 3~4줄을 배치하고, 하단 60%에 2열 참고문헌 7~8건(좌측: `ESLint`, `CodeQL` 또는 `Semgrep`, `Oxc`, `OpenAI Codex CLI` 등 도구 문서 3~4건 / 우측: `Sadowski et al. ICSE-SEIP 2018`, `Oliveira et al. ICSME 2020`, 작업 1에서 웹 검증한 LLM 코드 분석·리팩토링 정식 출판 논문 1~2편)을 배치한다.
  - 구현 위치: `docs/presentation/slides/21-eval-setup.md` ~ `28-conclusion-references.md` (신규 제안 위치)
  - 순서와 의존성: 작업 1(웹 검증 논문 1~2편 확정) 완료 후 `28`을 완성하고, 작업 3(`05-objectives-rq.md`)의 연구 질문 문구와 정확히 일치시킨다.
  - 완료 기준: 5개 연구 질문이 `05` → `21` → `22~26` → `28`에 걸쳐 명칭·순서가 일관되고, 미측정 실험 수치가 모두 `[측정 필요]`로 표기되며, 참고문헌 전체가 정식 출판본 우선 규칙을 충족한다.

- [ ] 8. 전체 28장 + `README.md` 정합성 및 스키마 검수하기
  - 동작과 조건: 28개 슬라이드 파일과 `docs/presentation/README.md` 전체를 점검해 ① 순번(`01`~`28`)·파일명·링크 일치, ② YAML frontmatter 필수 키 및 한국어 4개 섹션 누락 없음, ③ 구어체 대본·`docs/aquarius-cover.png` 참조·색상 디자인 토큰·미확인 허위 수치 없음, ④ 전면 한국어 표기 준수(코드·CLI·패키지명·YAML 키 제외), ⑤ 모든 Mermaid 블록 문법 유효성, ⑥ `README.md`의 데모·실험 체크리스트와 슬라이드 내 `[측정 필요]`/`[실행 결과 확정 후 갱신]` 슬롯 간 누락 없음을 확인한다.
  - 구현 위치: `docs/presentation/README.md` 및 `docs/presentation/slides/01-cover.md` ~ `28-conclusion-references.md`
  - 순서와 의존성: 작업 1~7이 모두 완료된 뒤 마지막 단계로 수행한다.
  - 완료 기준: 위 6개 검수 항목에서 불일치·깨진 링크·문법 오류·스키마 위반이 0건이다.

## 미결정 사항과 남은 가정

- **미결정 사항 (사용자 결정 보류 또는 후속 입력 필요)**:
  - `docs/aquarius-cover.png` 실제 파일 삭제 여부: 모든 슬라이드 기획에서 제외하기로 확정했으나, 저장소에서 해당 파일을 실제로 삭제할지 여부는 명시되지 않았으므로 구현 단계에서 임의로 삭제하지 않고 사용자 확인 후 처리한다.
  - 표지 소속·학과·과목명: 확보한 기록에서 확인되지 않아 `01-cover.md`에 `[소속/과목명 기입]` 슬롯으로 남긴다.
  - 추가 학술 논문 1~2편의 최종 선정 서지: 구현 단계(작업 1)에서 웹 검색으로 정식 출판본 DOI까지 검증한 뒤 확정한다.
- **에이전트의 임시 가정 (확정 전 언제든 변경 가능)**:
  - 슬라이드 `.md` 파일의 YAML frontmatter 키(`slide`, `id`, `section`, `title`, `subtitle`, `layout`, `assets`)는 렌더러 파싱 호환을 위해 영문을 유지하고, 본문 4개 섹션 제목(`## 핵심 메시지`, `## 레이아웃 명세`, `## 슬라이드 콘텐츠`, `## 시각·데이터 슬롯`)과 논문 섹션명은 전면 한국어로 통일한다.
  - 코드 전후를 비교하는 모든 슬라이드의 `레이아웃 명세`는 2026-11-18 지도교수 피드백에 따라 **좌측 수정 전(Before) / 우측 수정 후(After) 2단 분할 + 변경된 줄·블록 하이라이트**를 기본 표준으로 적용한다.
  - `01-cover.md`의 학술 메타정보에 개발 기록에서 확인된 사실(발표자 심수용, 지도교수 이승규, 최종 발표 예정일 2026년 12월 9일)을 선반영한다.
- **이번 구현 범위 밖의 별도 후속 작업 (영향 명시)**:
  - 발표용 `demo/` 코드 개편(단일 도메인 1~2파일 + Vitest 테스트) 및 `@aqtools/codex` `serviceTier: "ultrafast"` 실측 실행은 별도 작업으로 진행한다. 완료 전까지 `19~20`번 슬라이드의 예상 출력·Diff 영역은 `[실행 결과 확정 후 갱신]` 상태로 유지된다.
  - 혼합 벤치마크 코드셋 구축과 실험 1~5(정적 도구 비교, 동작 보존·부분 적용, 어댑터 실용성, 일반 LLM 대비 제거 비교, 멱등성·양방향 왕복 안정성) 실측 실행은 별도 작업으로 진행한다. 완료 전까지 `22~26`번 슬라이드의 수치 칸은 `[측정 필요]` 슬롯으로 유지된다.
