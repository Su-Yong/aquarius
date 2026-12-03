# Aquarius 정량 평가 실험 구현 계획

## 목표

Aquarius 최종 발표(2026년 12월 9일 예정)와 KCC 2단 최종보고서(2026년 12월 18일 마감)의 정량 평가 근거를 확보하기 위해, 모노레포 내 독립 워크스페이스 `experiments/`에 **통제 합성 비교 실험 5종(실험 1~5) + 외부 오픈소스 실전 관찰 실험 1종(실험 6)**의 벤치마크 코드셋, 자동 실행·채점·집계·재평가 하네스, 원자료 리포트를 구축해 실행하고, 측정된 실측 수치를 `docs/presentation/` 슬라이드(총 29장 구조로 확장)와 `docs/presentation/README.md`에 반영한다.

- **핵심 평가 전략(사용자 결정)**:
  - **비교 실험(실험 1~5)과 실전 관찰(실험 6)의 분리**: 이미 `5efeee4` 커밋에서 `aqfmt`가 적용된 자사 `packages/` 64개 파일 대신, 정량 비교 실험(1~5)은 정답(Ground Truth)과 음성 사례가 통제된 합성 벤치마크로 수행하고, 실제 코드 전후 차이 관찰은 Aquarius 미적용 제3자 오픈소스(`unjs/c12`, `unjs/ufo`) 대상의 별도 실험 6으로 분리한다.
  - **정적 도구 5종의 역할 재정의**: `@aqtools/rules`는 일반 구문 오류 린트와 토큰 표기 정규화(들여쓰기·세미콜론·따옴표)를 하위 정적 계층에 의도적으로 위임하므로, `oxlint`, `eslint`, `biome`(린터 3종)과 `oxfmt`, `prettier`, `biome`(포매터 3종)은 경쟁 % 비교표가 아니라 **① 실험 1의 0건 통과 사전 게이트(Baseline Gate)**와 **② 실험 3 스케일링의 밀리초급 하위 계층 실행 시간 기준선**으로 활용한다.
  - **발표용 라이브 데모(`demo/` 개편 및 `D19-1`~`D20-5`)는 이번 범위에서 제외**하고 정량 실험 구축·실행·집계·슬라이드 반영에 집중한다.

## 핵심 동작

### 1. 워크스페이스 격리 및 저장소 구조 (사용자 결정 + 에이전트 임시 가정)

- `pnpm-workspace.yaml`(기존 `packages/*`)에 `experiments`를 추가하고 `experiments/package.json`에 `"private": true`, `@aqtools/*: "workspace:*"`를 선언한다. (`scripts/release.mjs`는 `packages/` 하위 비-private 패키지만 릴리스 대상으로 보므로 배포에 영향을 주지 않는다.)
- 추가 정적 비교 도구(`eslint`, `typescript-eslint`, `prettier`, `@biomejs/biome`)는 `experiments/package.json`에만 설치해 루트 및 제품 패키지와 격리한다.
- `experiments/package.json`에는 일반 `build`·`test` 스크립트를 두지 않고 전용 스크립트(`exp:probe`, `exp:run`, `exp:grade`, `exp:regrade`, `exp:sync-slides`)만 두어 루트 `pnpm -r build`, `pnpm -r test`에 간섭하지 않게 한다.
- 의도적 결함과 미포맷 코드가 포함된 합성 케이스가 루트 검사를 깨뜨리지 않도록 루트 `.oxlintrc.json`, `.oxfmtrc.json`, `tsconfig.json`에서 `experiments/cases/**`와 `experiments/results/**`를 제외한다.
- **Git 추적 및 임시 경로 분리**:
  - `experiments/results/**` 전체(원자료 JSON, 전후 Diff, `summary.md`, `summary.csv`, `summary.json`, `review.md`, `manual-overrides.json`, `metadata.json`)를 Git으로 추적해 완전 재현성을 보존한다(사용자 결정).
  - 외부 오픈소스 클론은 `experiments/.cache/repos/`에, 각 실행의 격리 작업 복사본은 `os.tmpdir()`에 두고 `experiments/.cache/`와 `experiments/node_modules/`만 `.gitignore`에 제외한다(에이전트 임시 가정).

### 2. AI 모델·어댑터 프로필 및 고정 실행 파라미터 (사용자 결정 + 확인한 사실)

- **검증된 로컬 환경 사실**: `codex`(`/Users/suyong/Library/pnpm/bin/codex`), `agy`(`/Users/suyong/.local/bin/agy`), `oxlint`(`1.91.0`), `oxfmt`(`0.76.0`) 설치 확인. `@aqtools/codex`는 `serviceTier: "ultrafast"` 및 `reasoning.effort`를 지원(`packages/codex/src/options.ts`), `@aqtools/antigravity`는 `model`, `effort`를 지원(`packages/antigravity/src/options.ts`).
- **3개 실행 프로필**:
  - **주력 기준선(실험 1·2·4·5·6 및 실험 3 비교축)**: `@aqtools/codex`, `model: "gpt-6.2-sol"`, `serviceTier: "ultrafast"`, `reasoning: { effort: "medium" }`
  - **저지연 Codex 비교 프로필(실험 3)**: `@aqtools/codex`, `model: "gpt-6.2-sol"`, `serviceTier: "ultrafast"`, `reasoning: { effort: "low" }`
  - **Antigravity 비교 프로필(실험 3)**: `@aqtools/antigravity`, `model: "gemini-4-hydrogen"`, `effort: "low"`
- **사전 프로브 필수**: 본 실험 실행 전 단건 프로브(`exp:probe`)로 로컬 `codex`·`agy` CLI에서 위 모델명·`ultrafast`·`low`/`medium` 조합이 오류 없이 수용되는지 검증하고 실행 환경 메타데이터(`metadata.json`)에 고정 기록한다.
- **고정 실행 파라미터**: `fileBatchSize: 4`, `maxConcurrency: 4`, 기본 요청 `timeoutMs: 180_000`(3분). 대형 단일 요청(32파일 `aqlint`, 377규칙 스트레스, 외부 오픈소스 전체)만 `timeoutMs: 300_000`(5분)을 적용한다.
- **체크포인트·재개 및 순환 교차**:
  - `--exp 1..6`으로 실험을 선택 실행할 수 있으며, `실험 × 케이스 × 조건 × 회차` 단위가 완료될 때마다 결과 JSON을 디스크에 즉시 저장해 `--resume <run-id>`로 미완료 단위만 재개한다.
  - 타임아웃·오류가 발생한 실행도 삭제하거나 숨기지 않고 완료율(`E24-4`) 등의 원자료에 그대로 기록한다.
  - 반복 비교 실험(실험 3·4)은 회차별 순환 교차(Round-robin: 1회차 `A→B→C`, 2회차 `B→C→A`, 3회차 `C→A→B`...)와 호출 간 1~2초 짧은 쿨다운을 적용한다(사용자 위임 에이전트 결정).

### 3. 6대 실험 상세 설계 및 지표 체계

- **실험 1 — 효과성 (`22-eval-effectiveness.md`, 기준선: `codex ultrafast medium`, 전체 22케이스 1회)**:
  - **합성 벤치마크 22케이스(`experiments/cases/`)**:
    - 의미·계약 진단 10건(양성 6 + 음성 4): `contracts/no-input-mutation`(양성 2: 배열 `sort()`, 객체 변이 / 음성 2: 복사 정렬 정상 1, JSDoc 제자리 변이 명시 예외 1), `resource/release-on-exit`(양성 2: 예외 경로 `close()` 누락, 조건부 조기 반환 미해제 / 음성 1: `try/finally` 정상 해제), `error/no-failure-as-success`(양성 2: `catch`에서 `ok: true` 반환, 빈 정상 결과로 실패 은폐 / 음성 1: 계약상 폴백 기본값 명시 예외).
    - 아키텍처 진단 6건(양성 3 + 음성 3): `architecture/enforce-layer-direction`(양성 1 / 음성 1), `architecture/use-public-entry`(양성 1 / 음성 1), `architecture/no-dependency-cycles`(양성 1 / 음성 1). → 진단 총 16건 중 **음성 7건(43.8%)** 확보.
    - 구조 변환 6건(각 Vitest 단위 테스트 포함): `control-flow/exit-style` 2건(실험 5 양방향 왕복 겸용), `expressions/condition-readability` 1건, `expressions/iteration-style` 1건, `control-flow/branch-dispatch` 1건, `structure/organize-blocks` 1건.
  - **정적 도구 5종 사전 통과 게이트(`E22-1`)**: 위 22케이스 전체가 `oxlint`, `eslint`, `biome`(린트 권장)에서 0건, `oxfmt`, `prettier`, `biome`(포맷 기본)에서 0차이로 통과함을 실제 실행으로 증명한다. (기존 `E22-1` 일반 오류·`E22-6` 토큰 표기 정규화 비교는 제거.)
  - **본평가 지표**: `E22-2` 의미·계약 위반 재현율(양성 6), `E22-3` 아키텍처 위반 재현율(양성 3), `E22-4` 전체 진단 정밀도 및 음성(7) 오탐률, `E22-5` 전체 판정률(16건 중 `unknown` 제외 확정 비율), `E22-6` 구조 변환 목표 충족률(6건 AST 자동 판정).
- **실험 2 — 안전성 (`23-eval-safety.md`, 기준선: `codex ultrafast medium`)**:
  - **1차 실행 재사용**: 실험 1의 `aqfmt` 구조 변환 6건 1차 실행 결과를 공유해 `E23-1` 타입 검사(`tsc`) 통과율, `E23-2` 단위 테스트(Vitest) 동작 보존률, **`E23-5` `aqfmt --undo` 안전 복원(미편집 시 `cmp -s` 바이트 일치) 및 후속 편집 보호(1줄 편집 후 `--undo` 실행 시 복원 중단·편집 보존)**을 추가 AI 호출 0회로 검증한다.
  - **하이브리드 충돌 주입**:
    - `E23-3` 파일 스코프 부분 적용 성공률: 4파일 배치 4개(각 정상 3파일 + 복구 실패 주입 1파일 = 정상 12 + 실패 4)에서 충돌 파일 원본 100% 보존과 정상 파일 적용 성공률을 검증한다.
    - `E23-4` 1회 충돌 복구 성공률: 3종 충돌 유형(행 번호 어긋남, 문맥 줄 불일치, 중복 구간 겹침) × 2케이스 = 6건에 대해 1차 배치 응답에만 의도적 충돌 Unified Diff를 주입하고, 이어지는 1회 복구(`repairReplacement`)는 실제 Codex AI 어댑터가 수행해 복구 성공률을 실측한다.
- **실험 3 — 실용성 및 2축 스케일링 (`24-eval-practicality.md`)**:
  - **반복 일관성 및 대표 표본 정확도(5회 순환 교차)**: 대표 6건(진단 3 + 변환 3) × 3프로필(`codex ultrafast low`, `codex ultrafast medium`, `antigravity gemini-4-hydrogen low`) × 5회 = 90실행. 지표: `E24-1` 실행 시간 중앙값, `E24-2` 진단 반복 일관성(+ 대표 정확도 동시 집계), `E24-3` 변환 반복 일관성(+ 대표 충족률 동시 집계), `E24-4` 완료율.
  - **2축 스케일링(스코프 교란 통제 — 확인한 사실: `aqlint` 377규칙은 `module: 90`/`project: 287`로 `file` 0개, `aqfmt` 48규칙은 `file: 32`/`module: 13`/`project: 3`이며 `format-recommended` 21개는 100% `file` 스코프)**:
    - 결정론적 합성 스케일링 레포 생성기(`experiments/runner/generate-scaling-repo.ts`)로 `tsc` 0에러 통과하는 3·8·12·32파일(파일당 ~50줄, 모듈 간 import 포함) 레포를 생성한다.
    - `E24-5` **축 A(고정 규칙 × 레포 크기 3→12→32파일)**: `aqfmt`는 `file` 스코프 4규칙 고정(배치 병렬화 스케일링), `aqlint`는 대표 `module`/`project` 5규칙 고정(단일 문맥 스케일링), 정적 도구 5종(`oxlint`, `eslint`, `biome`, `oxfmt`, `prettier`)은 밀리초급 하위 계층 기준선으로 측정한다(각 3회, 32파일 AI 실행은 1~2회).
    - `E24-6` **축 B(고정 8파일 × 활성 규칙 수)**: `aqfmt`는 `file` 스코프 내에서만 `1 → 10 → 21(format-recommended)`로(배치 모드 유지), `aqlint`는 `1 → 10 → 50`으로 각 3회 측정하고, 별도 1회 `377(all)` 스트레스 테스트 행을 분리해 소요 시간과 `unknown` 건수를 함께 기록한다.
- **실험 4 — 차별성 / 구성 요소 제거 비교 (`25-eval-raw-llm-ablation.md`, 기준선: `codex ultrafast medium`)**:
  - 대표 변환 4~6건 × 2조건 × 5회 순환 교차. 각 임시 작업 디렉터리에 대상 파일 1 + 연관 import 헬퍼 1 + Vitest 테스트 1 + `package.json`/`tsconfig.json`을 공존시킨다.
  - **직접 지시 대조군**: `codex exec`를 `workspace-write` 모드(현실 바이브 코딩 조건 그대로 쉘 실행 허용, 단 프롬프트로 "대상 파일의 지정 함수만 정책대로 정리하고 export 시그니처·비대상 함수·JSDoc 계약·헬퍼·테스트 수정 금지" 명시)로 실행하며 조건 차이를 슬라이드에 투명 표기한다.
  - **Aquarius 실험군**: 동일 정책을 `aqfmt` 구조화 규칙과 읽기 전용 샌드박스·Unified Diff 검증으로 실행한다.
  - 지표: `E25-1` 규칙 준수율, `E25-2` 범위 외 수정률(파일 이탈 + 대상 파일 내 무관 영역[공개 export 시그니처·비대상 함수 본문·JSDoc 계약] 변경 합산 및 두 하위 건수 분리 기록), `E25-3` 출력 일관성, `E25-4` 단위 테스트 통과율.
- **실험 5 — 수렴성과 가역성 (`26-eval-idempotency-roundtrip.md`, 기준선: `codex ultrafast medium`)**:
  - 실험 1의 1차 변환 스냅샷(6건)을 1회차 기준으로 공유해 동일 옵션으로 2회차·3회차 연속 실행(`E26-1` 2회차 무변경률, `E26-2` 3회차 무변경률).
  - `control-flow/exit-style` 2건에 대해 `early-return` → `single-exit` → `early-return` 왕복 변환 수행(`E26-3` 양방향 옵션 준수율, `E26-4` 왕복 후 `tsc`·Vitest 동작 보존률 및 원본 바이트 일치 별도 기록).
- **실험 6 — 외부 오픈소스 실전 관찰 (신규 `27-eval-oss-observation.md`, 기존 `27`→`28`, `28`→`29` 순번 이동, 총 29장)**:
  - 대상: `unjs/c12`와 `unjs/ufo`의 `src/**/*.ts` 전체(구현 첫 단계에서 클론·원본 `tsc`+Vitest 100% 통과 확인 후 특정 커밋 해시 고정).
  - `E27-1`: `aqlint` 핵심 8규칙(`contracts/no-input-mutation`, `resource/release-on-exit`, `error/no-failure-as-success`, `architecture/no-dependency-cycles`, `architecture/use-public-entry`, `module/explicit-public-api`, `function/explicit-input-output`, `async/await-owned-work` — 마지막 `async/*` 1개는 에이전트 임시 가정) 실행 및 보고 건 전수(30건 초과 시 층화 표본 30건) 사람 정밀도 검수(유효/오탐 비율).
  - `E27-2`: `aqfmt`(`aquarius/format-recommended` 21개 `file` 스코프 프리셋) 실행 전후 변경 파일 수·Diff 줄 수, 변환 후 원본 `tsc` 및 기존 Vitest 전체 테스트 통과율.
  - `E27-3`: 양 저장소 `aqfmt extract-config` 각 1회 실행 후 출력 JSON 스키마 유효율(100% 여부) 및 추출 설정으로 `--check` 재실행 시 기존 코드와의 일관성(변경 제안 파일 비율).

### 4. 자동 채점, 사람 사후 재평가(`--regrade`) 및 슬라이드 동기화

- **전면 자동 규칙/AST 채점 + 사후 재평가 지원(사용자 결정)**:
  - 진단은 사전 판정표(`ground-truth.json`)의 `(파일, 허용 행 범위, 규칙 ID)` 매칭으로 자동 채점하고, 구조 변환과 범위 외 내부 변경(`E25-2`), 양방향 옵션 준수(`E26-3`)는 TypeScript Compiler API 기반 AST 검사기로 자동 채점한다.
  - 모든 실행의 원본 코드, 수정 코드, Unified Diff, `aqlint` 진단 JSON·근거, 자동 채점 판정과 사유를 사람이 읽기 쉬운 `experiments/results/<run-id>/review.md`로 생성한다.
  - 사람이 나중에 `review.md`를 검토해 판정을 수정하고 싶으면 `manual-overrides.json`에 `recordId`, `overrideVerdict`, `reason`을 기록한 뒤 `exp:regrade`를 실행해 자동 집계와 사람 교정 집계를 모두 보존·재산출한다.
- **슬라이드 동기화(사용자 위임 에이전트 결정)**:
  - `docs/presentation/`을 29장 구조로 먼저 개편(`21`~`26` 조건·지표 정렬, `27-eval-oss-observation.md` 신규 작성, 기존 `27`→`28-discussion-limitations.md`, `28`→`29-conclusion-references.md` 이동, `README.md` 목차·추적표 동기화, `korean-prose` 습니다체·0가운뎃점 규약 유지)한다.
  - `exp:sync-slides` 스크립트로 `summary.json`의 `E22-1`~`E27-3` 실측 수치를 슬라이드 표와 `README.md` 추적표에 1차 반영하고, 사람이 `review.md` 및 실험 6 `aqlint` 정밀도 검수를 마친 뒤 `exp:regrade` → `exp:sync-slides`로 최종 확정한다.

## 구현 할 일

- [ ] 1. `experiments/` 워크스페이스 격리 설정 및 사전 환경 프로브(`exp:probe`) 구현·실행하기
  - 동작과 조건: `pnpm-workspace.yaml`에 `experiments`를 추가하고, `experiments/package.json`(`"private": true`, `@aqtools/*: "workspace:*"`, 실험 전용 `eslint`, `typescript-eslint`, `prettier`, `@biomejs/biome`, `tsx`, `vitest`, `typescript` 및 `exp:*` 스크립트)을 생성한다. 루트 `.oxlintrc.json`, `.oxfmtrc.json`, `tsconfig.json`에서 `experiments/cases/**`, `experiments/results/**`를 제외하고 `.gitignore`에 `experiments/.cache/`와 `experiments/node_modules/`만 추가한다(`experiments/results/**`는 Git 추적 유지). 이어서 `experiments/runner/probe.ts`를 작성해 `codex`(`gpt-6.2-sol` + `ultrafast` + `low`/`medium`), `agy`(`gemini-4-hydrogen` + `low`), 정적 도구 5종(`oxlint`, `eslint`, `biome`, `oxfmt`, `prettier`) 단건 호출을 확인하고, `unjs/c12`·`unjs/ufo`를 `experiments/.cache/repos/`에 클론해 `tsc`+Vitest 100% 통과 여부와 고정 커밋 해시를 확인한다.
  - 구현 위치: 기존 수정(`pnpm-workspace.yaml`, `.oxlintrc.json`, `.oxfmtrc.json`, `tsconfig.json`, `.gitignore`), 신규 제안(`experiments/package.json`, `experiments/tsconfig.json`, `experiments/runner/probe.ts`, `experiments/runner/config.ts`)
  - 순서와 의존성: 모든 실험 구현의 선행 작업이다. 프로브에서 모델명·옵션이나 외부 저장소 테스트 오류가 발견되면 즉시 조정 후 커밋 해시·프로필을 잠근다.
  - 완료 기준: 루트 `pnpm build`, `pnpm lint`, `pnpm format:check`, `pnpm typecheck`, `pnpm test`가 기존과 동일하게 100% 통과하고, `exp:probe`가 3개 AI 프로필, 5개 정적 도구, 외부 오픈소스 2곳(`tsc`+Vitest 통과 + 커밋 해시)의 정상 동작을 `probe-report.json`으로 출력한다.

- [ ] 2. 통제 합성 벤치마크 22케이스(`experiments/cases/`) 및 정적 도구 5종 0건 통과 게이트 구축·검증하기
  - 동작과 조건: 의미·계약 진단 10건(양성 6 + 음성 4), 아키텍처 진단 6건(양성 3 + 음성 3), 구조 변환 6건(각 Vitest 단위 테스트 및 `tsconfig.json` 포함)의 총 22개 합성 케이스와 `experiments/cases/ground-truth.json`(예상 규칙 ID, 허용 행 범위, 양성/음성 구분, AST 목표 조건)을 작성한다. 실험 4용 주변 파일 공존 구성(대상 파일 1 + import 헬퍼 1 + Vitest 테스트 1 + `package.json`/`tsconfig.json`)도 변환 대표 4~6건에 함께 갖춘다. `experiments/runner/static-gate.ts`를 구현해 22케이스 전부가 `oxlint`, `eslint`, `biome`(권장 린트)에서 0건, `oxfmt`, `prettier`, `biome`(기본 포맷)에서 0차이, `tsc`와 Vitest에서 100% 통과하도록 보정·검증한다.
  - 구현 위치: 신규 제안(`experiments/cases/lint/**`, `experiments/cases/format/**`, `experiments/cases/ground-truth.json`, `experiments/configs/{eslint.config.mjs,biome.json,.prettierrc.json}`, `experiments/runner/static-gate.ts`)
  - 순서와 의존성: 작업 1 완료 후 진행한다.
  - 완료 기준: 22케이스 전체가 `tsc --noEmit`, Vitest 단위 테스트, 정적 도구 5종(`oxlint`, `eslint`, `biome`, `oxfmt`, `prettier`) 사전 게이트를 경고 0건·차이 0건으로 통과한다.

- [ ] 3. 결정론적 스케일링 레포 생성기, 공통 실행·체크포인트 엔진 및 AST 자동 채점·`--regrade` 파이프라인 구현하기
  - 동작과 조건: `tests/product-live.ts` 패턴을 참고해 `os.tmpdir()` 격리 Git 작업 복사본 생성, `@aqtools/*` 연결, `fileBatchSize: 4`·`maxConcurrency: 4`·`timeoutMs`(기본 180초, 대형 300초) 적용, 단위별 즉시 체크포인트 저장·`--resume <run-id>`, 실패·타임아웃 원자료 보존, 회차별 순환 교차(Round-robin) + 1~2초 쿨다운을 지원하는 공통 실행 엔진을 구현한다. `generate-scaling-repo.ts`로 `tsc` 0에러 통과하는 3·8·12·32파일(파일당 ~50줄, 모듈 간 import 포함) 합성 레포 생성기를 만든다. TypeScript Compiler API 기반 AST 채점기(진단 행 범위·규칙 매칭, 구조 변환 목표 충족, 양방향 `return` 개수·중첩 깊이, `E25-2` 파일 이탈 + 내부 무관 영역[export 시그니처·비대상 함수·JSDoc] 변경)와 `review.md` 생성기, `manual-overrides.json` 기반 `exp:regrade` 재집계 CLI를 구현한다.
  - 구현 위치: 신규 제안(`experiments/runner/{engine.ts,checkpoint.ts,generate-scaling-repo.ts,grader.ts,review-report.ts,regrade.ts,cli.ts}`)
  - 순서와 의존성: 작업 2 완료 후 진행한다.
  - 완료 기준: 모의/단건 테스트로 `--resume` 중단 재개, 실패 기록 보존, 3·8·12·32파일 생성 후 `tsc` 0에러, AST 자동 채점, `review.md` 출력, `manual-overrides.json` 수정 후 `exp:regrade` 수치 재산출이 모두 검증된다.

- [ ] 4. 6대 실험 실행 모듈(실험 1~6) 구현하기
  - 동작과 조건:
    - 실험 1(`exp1-effectiveness.ts`): 정적 도구 5종 게이트 기록(`E22-1`) + 22케이스 대상 `codex ultrafast medium`으로 `aqlint` 16건·`aqfmt` 6건 실행 및 1차 `aqfmt` 스냅샷 저장(`E22-2`~`E22-6`).
    - 실험 2(`exp2-safety.ts`): 실험 1의 `aqfmt` 6건 스냅샷을 재사용해 `tsc`(`E23-1`), Vitest(`E23-2`), `--undo` 미편집 바이트 일치·1줄 후속 편집 후 중단 보호(`E23-5`)를 검증하고, 하이브리드 래퍼 어댑터로 `E23-3`(4배치 × 4파일 부분 적용 격리)과 `E23-4`(3종 충돌 유형 × 2케이스 = 6건, 1회 복구는 실제 Codex AI)를 실행한다.
    - 실험 3(`exp3-practicality.ts`): 대표 6건 × 3프로필(`codex ultrafast low`, `codex ultrafast medium`, `antigravity gemini-4-hydrogen low`) × 5회 순환 교차(`E24-1`~`E24-4`, 정확도 동시 집계), 축 A(3→12→32파일: `aqfmt` `file` 4규칙, `aqlint` 5규칙, 정적 5종 ms 기준선, `E24-5`), 축 B(고정 8파일: `aqfmt` `1→10→21`, `aqlint` `1→10→50` 각 3회 + `377` 스트레스 1회, `E24-6`)를 실행한다.
    - 실험 4(`exp4-ablation.ts`): 대표 변환 4~6건 × 2조건(`codex exec` `workspace-write` 평문 지시·쉘 허용 vs Aquarius `aqfmt`, 동일 `codex ultrafast medium`) × 5회 순환 교차로 `E25-1`~`E25-4`를 계측한다.
    - 실험 5(`exp5-convergence.ts`): 실험 1의 6건 1차 스냅샷에서 2·3회차 연속 실행(`E26-1`, `E26-2`)과 `control-flow/exit-style` 2건 `early-return`→`single-exit`→`early-return` 왕복(`E26-3`, `E26-4`)을 실행한다.
    - 실험 6(`exp6-oss.ts`): 고정 커밋 해시의 `unjs/c12`, `unjs/ufo` 복사본 `src/**/*.ts` 전체에 `aqlint` 핵심 8규칙(`E27-1`, 사람 정밀도 검수용 `oss-review.md` 생성), `aqfmt` `aquarius/format-recommended` + 원본 `tsc`·Vitest 전체 테스트(`E27-2`), `aqfmt extract-config` 스키마 검증 및 추출 설정 `--check` 일관성(`E27-3`)을 실행한다.
  - 구현 위치: 신규 제안(`experiments/runner/{exp1-effectiveness.ts,exp2-safety.ts,exp3-practicality.ts,exp4-ablation.ts,exp5-convergence.ts,exp6-oss.ts,hybrid-conflict-adapter.ts}`)
  - 순서와 의존성: 작업 3 완료 후 진행한다.
  - 완료 기준: `--exp 1`~`--exp 6` 개별 및 전체 실행 경로가 정상 동작하며, 모든 실행 결과가 `experiments/results/<run-id>/`에 원자료 JSON·Diff·`summary.md`·`summary.csv`·`summary.json`·`review.md`로 저장된다.

- [ ] 5. 6대 실험 본 실행, 원자료 검증 및 사람 사후 재검토(`review.md` · `oss-review.md`) 준비하기
  - 동작과 조건: `pnpm --filter @aquarius/experiments exp:run --exp 1,2,3,4,5,6`을 실행해 하나의 고정 `run-id` 아래 모든 실측 데이터를 수집한다(중단 시 `--resume` 활용). 완료 후 자동 채점 요약표(`summary.md`, `summary.csv`, `summary.json`)와 사람 검토용 `review.md`(실험 1~5 전체) 및 `oss-review.md`(실험 6 `aqlint` 경고 전수 또는 30건 층화 표본)를 생성해 사용자가 사후 검토 및 `manual-overrides.json` 재집계(`exp:regrade`)를 바로 수행할 수 있게 한다.
  - 구현 위치: 신규 제안(`experiments/results/<run-id>/**`, Git 커밋 대상)
  - 순서와 의존성: 작업 4 완료 후 진행한다.
  - 완료 기준: 실험 1~6 모든 계획 단위가 완료(또는 실패 원인이 원자료에 투명 기록)되어 `E22-1`~`E27-3` 전체 슬롯에 실측값과 분자/분모가 채워지고, `review.md`와 `oss-review.md`가 생성된다.

- [ ] 6. 발표 슬라이드 29장 구조 개편 및 자동 수치 동기화(`exp:sync-slides`) 실행하기
  - 동작과 조건:
    - 기존 `docs/presentation/slides/27-discussion-limitations.md` → `28-discussion-limitations.md`, `28-conclusion-references.md` → `29-conclusion-references.md`로 이동·순번 갱신하고, 신규 `27-eval-oss-observation.md`(외부 오픈소스 `unjs/c12`·`unjs/ufo` 실전 관찰 및 `extract-config` 유효성)를 작성한다.
    - `21-eval-setup.md`~`26-eval-idempotency-roundtrip.md`와 `docs/presentation/README.md`를 확정된 새 실험 설계(정적 도구 5종 게이트, `E22-1`~`E27-3` 슬롯, 3프로필 + 2축 스케일링, `--undo` 안전성, `codex exec` 쉘 허용 조건 명시, 외부 오픈소스 분리)에 맞춰 갱신하며 기존 `korean-prose` 문체 규약(습니다체, 가운뎃점·줄표 0건, 공식 영문 서지 원표기)을 유지한다.
    - `experiments/runner/sync-slides.ts`(`exp:sync-slides`)를 구현해 `summary.json`의 실측 수치(분자/분모 포함)를 `22`~`27`번 슬라이드와 `README.md` 추적표에 1차 자동 반영한다. 이후 사람이 `review.md`·`oss-review.md` 검수 및 `manual-overrides.json`을 작성하면 `exp:regrade` → `exp:sync-slides` 재실행으로 최종 수치를 확정한다.
  - 구현 위치: 기존 수정(`docs/presentation/README.md`, `docs/presentation/slides/21-eval-setup.md` ~ `26-eval-idempotency-roundtrip.md`, `27-discussion-limitations.md` → `28`, `28-conclusion-references.md` → `29`), 신규 제안(`docs/presentation/slides/27-eval-oss-observation.md`, `experiments/runner/sync-slides.ts`)
  - 순서와 의존성: 슬라이드 구조 개편은 작업 4와 병행 가능하며, 1차 수치 동기화는 작업 5 완료 후 수행한다.
  - 완료 기준: 29장 슬라이드 전체와 `README.md`의 목차·순번·슬롯 ID(`E22-1`~`E27-3`)가 1:1 일치하고, `[측정 필요]` 슬롯이 실측값으로 갱신(사람 정밀도 검수 전인 `E27-1` 유효/오탐 비율만 검수 대기 상태 명시)되며, 문체·링크·스키마 자동 검수에서 오류가 0건이다.

## 미결정 사항과 남은 가정

- **구현 첫 단계에서 확인해야 하는 미확인 환경 사실 (사전 프로브로 확정)**:
  - 로컬 `codex` CLI 계정에서 `model: "gpt-6.2-sol"`, `serviceTier: "ultrafast"`, `reasoning.effort: "low" | "medium"` 조합이 실제로 수용되는지, 그리고 로컬 `agy` CLI에서 `model: "gemini-4-hydrogen"`, `effort: "low"`가 정상 동작하는지는 `exp:probe` 단건 실행으로 검증한 뒤 최종 잠금한다.
  - 외부 오픈소스 `unjs/c12`와 `unjs/ufo`의 고정 커밋 해시 및 로컬 `tsc`+Vitest 즉시 통과 여부는 `exp:probe` 클론 단계에서 확정한다(빌드·테스트 호환성 문제 발생 시 대체 후보인 `flightcontrolhq/superjson` 또는 `tinylibs/tinybench`로 교체 검토).
- **사용자 위임에 따른 에이전트 결정 (필요 시 변경 가능)**:
  - 실험 3·4 반복 실행은 시간대 편향과 429 속도 제한을 줄이기 위해 회차별 순환 교차(Round-robin) + 호출 간 1~2초 쿨다운을 적용한다.
  - 실측 수치의 슬라이드 반영은 `exp:sync-slides` 자동 슬롯 동기화 스크립트로 2단계(자동 채점 직후 1차 반영 → 사람 `review.md`·`oss-review.md` 검수 및 `exp:regrade` 후 최종 재동기화) 수행한다.
- **에이전트의 임시 가정 (확정 전 언제든 변경 가능)**:
  - 외부 오픈소스 클론은 `experiments/.cache/repos/`에, 매 실행 임시 작업 복사본은 `os.tmpdir()`에 두고 `experiments/.cache/`와 `experiments/node_modules/`만 `.gitignore`로 제외해 `experiments/results/**` 전체 Git 커밋 시 중첩 `.git` 오염을 방지한다.
  - 실험 6 외부 오픈소스 `aqlint` 핵심 8규칙 중 `async/*` 대표 1개는 카탈로그에서 실존 확인한 `async/await-owned-work`로 지정한다.
- **별도 후속 작업 (이번 범위 밖)**:
  - 발표용 라이브 데모 코드 개편(`demo/src/report-export.ts` 등) 및 리허설 결과 슬롯(`D19-1`, `D20-1`~`D20-5`) 갱신은 이번 정량 실험 계획과 분리된 별도 작업으로 진행한다.
  - 실험 6 `aqlint` 보고 건의 유효/오탐 최종 판정(`E27-1`)과 실험 1~5 자동 채점의 사후 사람 재검토(`manual-overrides.json`)는 본 실행 완료 후 연구자가 `review.md`·`oss-review.md`를 검토해 확정한다.
