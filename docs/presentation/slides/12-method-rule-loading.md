---
slide: 12
id: method-rule-loading
section: 핵심 방법론
title: 대량 규칙의 2단계 참조 로딩
subtitle: 적용 가능성 선별과 상세 명세 열람의 분리
layout: 흐름도와 수치 비교
assets: []
---

## 핵심 메시지

2단계 참조 로딩으로 377개 규칙의 초기 JSON을 86.9% 줄였고, 본실험에서 전체 규칙 실행을 미확정 0건으로 마쳤다.

## 레이아웃 명세

16:9 화면 상단 18%에 제목과 핵심 메시지, 중앙 50%에 로딩 흐름도, 하단 32%에 입력 크기와 스트레스 실측을 좌우 두 칸으로 둔다.

## 슬라이드 콘텐츠

### 대량 규칙의 2단계 참조 로딩

```mermaid
flowchart LR
    A["규칙 요약 목록"] --> B{"적용 전제 확인"}
    B -->|성립·불확실| C["해시 검증 상세 JSON 열람"]
    C --> D["정밀 판정"]
    B -->|비해당| E["비적용 사유 기록"]
```

| 초기 규칙 JSON | 본실험 · 377규칙, 8파일, 1회 |
| --- | --- |
| 1,220,558자 → 159,630자 · **86.9% 축소** | **221.78초** · 미확정(`unknown`) **0건** |
| 안내 포함 초기 프롬프트 166,222자 | 비적용 340개 · 정밀 평가 37개 |

## 시각 및 데이터 슬롯

- 초기 JSON 두 값을 같은 눈금으로 비교한다. 안내 포함 166,222자는 보조 수치로 둔다.
- 스트레스 수치는 24번과 동일하다. 로딩과 실측은 [최종 보고서 §3.3·§5.2](../../final-report-new/Aquarius_최종보고서_2020105627.md)에 제시되어 있다. 해시와 프롬프트 구현은 `packages/core/src/adapter/rule-resources.ts`와 `packages/core/src/execution/prompt.ts`에 둔다.

- 보조 구현 발췌 `packages/core/src/adapter/rule-resources.ts:53–62`

```ts
seen.add(rule.id);
const content = `${JSON.stringify(parsed.data, null, 2)}\n`;
return {
  ruleId: rule.id,
  scope: parsed.data.scope,
  applicability: parsed.data.instructions.applicability,
  detailsPath: `${runDirectory}/${tool}-${hashContent(rule.id)}.json`,
  content,
  contentHash: hashContent(content),
};
```

## 발표 포인트(스피커 노트)

- 초기 개발 실행에서는 12파일에 전체 상세 지침을 전달했고 미확정 판정이 203건 발생했다.
- 요약에는 규칙 ID·스코프·적용 전제·상세 경로만 넣는다. 적용 전제가 성립하거나 모호한 규칙은 상세를 읽고, 해당하지 않는 규칙은 사유를 남긴다.
- 상세 JSON은 내용의 SHA-256 해시로 무결성을 검사한다. 86.9%는 규칙 JSON의 문자 수 감소율이다.
- 8파일 본실험의 1회 스트레스 실행은 전체 377개 규칙을 비적용 340개와 정밀 평가 37개로 분류했다.

### 예상 Q&A

- 203건과 0건을 개선 전후 비교로 볼 수 있는가? 203건은 12파일 초기 개발 실행이고, 0건은 8파일 본실험 1회에서 관찰한 값이다. 처리 방식과 파일 조건을 함께 제시한다.
- 86.9%가 실행 시간 감소율인가? 전체 상세 규칙 JSON과 참조 목록 JSON의 문자 수를 비교한 값이다.
