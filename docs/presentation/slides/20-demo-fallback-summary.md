---
slide: 20
id: demo-fallback-summary
section: 라이브 데모
title: 현장 대체 화면과 예상 결과
subtitle: 주문 보고서 함수의 좌우 전후 비교와 리허설 결과 요약
layout: 코드 비교 및 결과표
assets: []
---

## 핵심 메시지

발표 현장에서 응답 지연이나 네트워크 오류가 발생하면 동일한 코드의 좌우 비교 화면과 리허설 요약으로 발표를 끊김 없이 이어 갑니다.

## 레이아웃 명세

16:9 화면의 상단 15%에 제목과 시연 예시 상태를 두고, 중단 48%를 같은 너비의 왼쪽 수정 전 코드와 오른쪽 수정 후 코드로 나눕니다. 두 함수 선언부의 높이를 맞추고 변경된 줄과 빈 줄 블록을 하이라이트로 강조합니다. 하단 37%에는 단계별 예상 결과 표를 배치합니다.

## 슬라이드 콘텐츠

### 현장 대체 화면과 예상 결과

- 시연 설계 예시: `D20-1` 수정 전후 코드와 변경 내역 [실행 결과 확정 후 갱신]

#### 왼쪽: 수정 전 (`reportTitle`)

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

#### 오른쪽: 수정 후 (`reportTitle`)

```ts
export function reportTitle(report: Report): string {
  if (!report.enabled) return "";
  const canExport = report.approved && !report.archived && report.rows.length > 0;
  if (!canExport) return "";

  return report.title.trim();
}
```

| 관찰 항목 | 예상 결과 | 갱신 슬롯 |
| --- | --- | --- |
| `aqlint` | `contracts/no-input-mutation`(입력 정렬), `resource/release-on-exit`(예외 시 미해제), `error/no-failure-as-success`(실패 은폐) | `D20-2` [실행 결과 확정 후 갱신] |
| `vitest` | 변환 전후 동일한 단위 테스트 100% 통과 | `D20-3` [실행 결과 확정 후 갱신] |
| `aqfmt --undo` | `src/report-export.ts` 복원 완료 및 원본과 바이트 일치 | `D20-4` [실행 결과 확정 후 갱신] |
| 옵션 반전 | `prefer: "single-exit"`에서 최종 반환 지점 1개 유지 및 동일 테스트 통과 | `D20-5` [실행 결과 확정 후 갱신] |

## 시각 및 데이터 슬롯

- 왼쪽 수정 전 블록에서는 2~7행(중첩 `if`와 하단 빈 문자열 반환)을, 오른쪽 수정 후 블록에서는 2~6행(조기 반환, 조건 변수 `canExport`, 관심사 구분 빈 줄)을 변경 강조로 표시합니다.
- 실제 리허설 결과를 반영할 때는 `D20-1`에 실제 적용된 Diff 기준 코드를 채우고, `D20-2`에 위치와 근거 요약을, `D20-3`에 통과 건수/전체 건수를, `D20-4`에 복원 파일명과 `cmp` 결과를, `D20-5`에 단일 종료점 반환 줄과 재시험 결과를 기록합니다.
