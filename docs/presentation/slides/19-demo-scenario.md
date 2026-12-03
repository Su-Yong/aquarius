---
slide: 19
id: demo-scenario
section: 라이브 데모
title: 진단, 변환, 복원 라이브 시연
subtitle: 주문 보고서 모듈로 진행하는 다섯 단계 현장 실행 절차
layout: 절차 및 코드 2단
assets: []
---

## 핵심 메시지

하나의 주문 보고서 모듈에서 정적 검사 통과, 의미 결함 진단, 동작 보존 변환과 테스트 확인, 직전 복원, 양방향 옵션 반전까지 다섯 단계로 시연합니다.

## 레이아웃 명세

16:9 화면의 상단 16%에 제목과 부제를 두고, 중앙 72%를 왼쪽 58% 다섯 단계 명령 표와 오른쪽 42% 시연 모듈 요약 및 코드 초안으로 나눕니다. 하단 12%에는 실행 환경과 핵심 메시지를 배치합니다.

## 슬라이드 콘텐츠

### 진단, 변환, 복원 라이브 시연

| 단계 | 실행 명령 | 확인 목표 |
| --- | --- | --- |
| 1. 정적 검사 | `pnpm exec tsc -p tsconfig.json --noEmit`<br/>`pnpm exec oxlint src/report-export.ts`<br/>`pnpm exec oxfmt --check src/report-export.ts`<br/>`pnpm exec vitest run tests/report-export.test.ts` | 오류 0건 및 변환 전 기준 테스트 확보 (`D19-1` [실행 결과 확정 후 갱신]) |
| 2. 의미 진단 | `node ../packages/aqlint/dist/cli.mjs src/report-export.ts` | 입력 변이, 자원 미해제, 실패 은폐 3건 탐지 |
| 3. 동작 보존 변환 | `node ../packages/aqfmt/dist/cli.mjs src/report-export.ts`<br/>`pnpm exec vitest run tests/report-export.test.ts` | 조기 반환, 조건 명명, 블록 정리 후 단위 테스트 100% 통과 |
| 4. 직전 복원 | `node ../packages/aqfmt/dist/cli.mjs --undo`<br/>`cmp -s "$baseline" src/report-export.ts` | 변환 전 원본 파일과 바이트 단위 완전 일치 |
| 5. 옵션 반전 | `.aqfmtrc.json`의 `prefer`를 `"single-exit"`으로 변경 후 3단계 재실행 | 단일 종료점 구조로 전환 및 동일 테스트 100% 통과 |

#### 포맷 대상 함수 초안 (`reportTitle`)

```ts
export function reportTitle(report: Report): string {
  if (report.enabled) {
    if (report.approved && !report.archived && report.rows.length > 0) {
      return report.title.trim();
    }
  }
  return "";
}
```

- 같은 파일 `writeOrderReport`에 2단계 진단 대상 3건 포함: `rows.sort()` 입력 변이, `open()` 예외 경로 미해제, `catch`의 `{ ok: true }` 성공 반환.
- 실행 환경: `@aqtools/codex`, `serviceTier: "ultrafast"`, 주문 보고서 모듈 1파일과 Vitest 단위 테스트.

## 시각 및 데이터 슬롯

- `D19-1` 정적 검사와 기준 테스트 로그는 1단계 확인 목표에 연결합니다.
- 작업 경로는 `demo/`이며 준비 파일은 `demo/src/report-export.ts`, `demo/tests/report-export.test.ts`, `demo/tsconfig.json`입니다. 저장소 루트에서 `pnpm build`로 CLI를 빌드한 뒤 `cd demo`에서 시연합니다.
- 1단계 직후 같은 셸에서 `baseline=$(mktemp)`와 `cp src/report-export.ts "$baseline"`을 실행해 4단계 바이트 비교용 원본을 보관합니다.
- `reportTitle`의 `Report` 타입은 `enabled`, `approved`, `archived` 논리값과 `title`, `rows`를 가지며, 단위 테스트는 비활성, 미승인, 보관, 빈 보고서 및 파일 쓰기 성공과 실패 입력의 관찰 결과를 고정합니다.
- 두 설정 파일의 `files`에는 `src/report-export.ts`를 두고 `preset: []`, `plugins: ["@aqtools/rules"]`, `ai.adapter: "@aqtools/codex"`, `ai.options.serviceTier: "ultrafast"`를 지정합니다.
- `.aqlintrc.json`에서는 `aquarius/contracts/no-input-mutation`, `aquarius/resource/release-on-exit`, `aquarius/error/no-failure-as-success`를 `"error"`로 활성화합니다. 오류 진단이 발생하면 종료 코드가 `1`이므로 명령을 단계별로 실행합니다.
- `.aqfmtrc.json`에서는 `aquarius/control-flow/exit-style`에 `{ "prefer": "early-return", "minNestingDepth": 2 }`, `aquarius/expressions/condition-readability`에 `{ "prefer": "named-variables", "minClauses": 3 }`, `aquarius/structure/organize-blocks`에 `{ "reorder": "none", "minLines": 4 }`를 설정합니다. 5단계에서는 첫 규칙의 `prefer` 한 줄만 `"single-exit"`으로 바꿉니다.
- `--undo`는 Git 작업 트리에서 직전 적용 이후 대상 파일을 편집하지 않은 상태에서 실행합니다. 변경 비교는 `git diff --no-index -- "$baseline" src/report-export.ts`로 확인하며, 차이가 있으면 종료 코드 `1`을 반환합니다.
- 근거: `demo/README.md`, `packages/aqlint/src/lint/execute.ts`, `packages/aqfmt/src/format/execute.ts`, `packages/aqfmt/src/undo/store.ts`, `packages/codex/src/options.ts`, `packages/rules/src/format/control-flow.ts`, `packages/rules/src/format/expressions.ts`, `packages/rules/src/format/structure.ts`.
