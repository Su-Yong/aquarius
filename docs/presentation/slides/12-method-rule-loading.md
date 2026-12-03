---
slide: 12
id: method-rule-loading
section: 핵심 방법론
title: 대량 규칙의 2단계 참조 로딩
subtitle: 초기 규칙 목록과 적용 후보의 상세 명세를 분리해 입력 크기를 줄이는 구조
layout: 흐름도와 수치 비교
assets: []
---

## 핵심 메시지

진단 규칙 377개를 그대로 유지하면서도 2단계 참조 로딩으로 초기 규칙 자료를 1,220,558자에서 159,630자로 86.9% 줄였습니다.

## 레이아웃 명세

16:9 화면의 상단 18%에 제목과 핵심 메시지를 두고, 중앙 62%를 왼쪽 52% 참조 흐름도와 오른쪽 48% 구현 발췌 코드로 나눕니다. 하단 20%에는 초기 규칙 자료 문자 수 비교 막대와 설계 경과를 배치합니다.

## 슬라이드 콘텐츠

### 대량 규칙의 2단계 참조 로딩

```mermaid
flowchart LR
    A["초기 규칙 목록"] --> B["적용 가능성 판별"]
    B -->|적용 가능 또는 불확실| C["해당 규칙 상세 파일 읽기"]
    C --> D["근거 확인 후 판정"]
```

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

- 도입 계기: 파일 12개와 활성 규칙 377개를 함께 실행했을 때 판단 보류(`unknown`)가 203건 발생했습니다.
- 11월 5일 초기 설계에서는 상세 명세의 내용 해시가 같으면 캐시를 재사용하는 구조를 검증했습니다.
- 현행 구현은 실행마다 독립된 상세 규칙 자료를 생성하고, SHA-256 내용 해시를 검증한 뒤 읽기 전용 스냅샷에 제공합니다.

## 시각 및 데이터 슬롯

| 11월 5일 측정 대상 | 문자 수 |
| --- | ---: |
| 전체 상세를 포함한 규칙 JSON | 1,220,558 |
| 참조 목록으로 축약한 규칙 JSON | 159,630 |
| 안내 문구를 포함한 개편 후 초기 프롬프트 | 166,222 |

- 가로 막대는 위 두 규칙 JSON 수치를 같은 축으로 비교하고 감소율 86.9%와 단위(문자 수)를 명시합니다.
- 발췌 출처: `packages/core/src/adapter/rule-resources.ts:53-62`.
- 참조 순서 및 측정 근거: `packages/core/src/execution/prompt.ts:20-25`, 11월 5일 규칙 참조 로딩 구현 기록, 저장소 외부 개발 기록(`aquarius-project-history.ko.md` 제2절, 제4절).
