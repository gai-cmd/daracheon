---
id: SPEC-20261216-thumb-clicks
title: "썸네일 클릭·영상 재생 측정 + 관리자용 클릭 수치"
status: approved
revision: 1
created: 2026-12-16
branch: spec/page-summary-20261216
approval: {by: user, at: 2026-12-16, basis: "이런 썸네일에도 클릭을 했는지 안했는지 파악은 안되건가 / 측정 + 관리자용 수치 표시 (Recommended)", digest: "sha256:bb1a1bf0fafae84ac655b186590d8f9becb42ac8b1e3191e9933b49da019d8e7"}
---

# 썸네일 클릭·영상 재생 측정 + 관리자용 클릭 수치

## Intent

- 페이지를 바꾸지 않는 썸네일(네이버 라이브 장면 클립, 홈 '새로 올라온 소식' 카드)도 클릭됐는지 알 수 있게 한다.
- 클릭·재생을 GA4 권장 이벤트 `select_content`(`content_type: 'thumb'`, `content_id`)로 보내고, 관리자에게만 썸네일 아래에 30일·누적 클릭 수를 보인다. 한국어·일본어 같은 썸네일 모두.

## Docs

- GA4 Data API 스키마: `contentId` ← 이벤트 매개변수 `content_id`, `contentType` ← `content_type`. GA4 관리 화면 설정 변경 없이 조회된다.
- SPEC-20261216-page-summary(관리자 API·401 대기 공유), `src/lib/ga4.ts`, `src/lib/ja/page-metrics.ts`.

## Non-goals

- 과거 클릭(이벤트를 심기 전)은 없다. 다른 썸네일(유튜브 채널 섹션, 상품 카드 등)은 같은 표시로 나중에 늘린다. 관리자 본인 클릭 제외는 하지 않는다.

## Requirements

- REQ-1: When 방문자가 `data-track-id`가 붙은 요소를 누르거나 그 안의 영상이 재생되면, 루트 레이아웃의 클라이언트 컴포넌트는 GA4에 `select_content`(`content_type: 'thumb'`, `content_id`)를 shall 보낸다. · failure: none — gtag가 없으면 보내지 않고 끝낸다
- REQ-2: Where 네이버 라이브 장면 클립·대표 영상과 홈 '새로 올라온 소식' 카드이면(ko·ja), 각 요소는 언어판 접두사가 붙은 고정 `content_id`를 shall 가진다.
- REQ-3: When 관리자가 그 썸네일을 보면, 썸네일 아래에 관리자 전용 `/api/admin/click-stats`에서 받은 30일·누적 클릭 수를 shall 보인다.
- REQ-4 (REQ-3): IF 관리자 세션이 없으면, THEN API는 401만 shall 돌려주고 수치는 그려지지 않는다(기존 10분 대기 공유).
- REQ-5 (REQ-3): IF GA4 설정이 없거나 조회가 실패·지연되면, THEN 수치 없이 평소처럼 shall 렌더한다.

## Acceptance

- AC-1 (REQ-1): 클릭·재생 시 `select_content`가 올바른 매개변수로 나가고, 추적 요소 밖 클릭은 보내지 않는다. · verify: `npx vitest run src/lib/__tests__/thumb-clicks.test.ts`
- AC-2 (REQ-3, REQ-4, REQ-5): API가 세션 없으면 401, 관리자에게 클릭 맵, GA4 실패 시 null. 조회는 `eventName = select_content`, `contentType = thumb`, 30일·since 두 기간. · verify: `npx vitest run src/lib/__tests__/thumb-clicks.test.ts`
- AC-3 (REQ-2): 네이버 라이브·홈 소식 카드(ko·ja)가 `data-track-id`와 클릭 수치 자리를 가진다. · verify: `npx vitest run src/lib/__tests__/thumb-clicks.test.ts`
- AC-4 (REQ-3): 운영에서 관리자로 `/naver-live`를 열고 장면을 누르면, 다음 날(GA4 집계 후) 썸네일 아래 클릭 수가 오른다. · verify: 관리자 브라우저 확인

## Scope

- write: `src/lib/ga4.ts`
- write: `src/lib/ja/page-metrics.ts`
- write: `src/app/api/admin/click-stats/route.ts`
- write: `src/components/analytics/ClickTracker.tsx`
- write: `src/components/analytics/ClickStat.tsx`
- write: `src/components/layout/AdminPageSummary.tsx`
- write: `src/app/layout.tsx`
- write: `src/app/naver-live/PromoFilm.tsx`
- write: `src/app/ja/naver-live/_components/PromoFilm.tsx`
- write: `src/app/BentoClient.tsx`
- write: `src/app/ja/_home/BentoClientJa.tsx`
- write: `src/lib/__tests__/thumb-clicks.test.ts`

## Plan

1. GA4 `contentId`별 `eventCount` 조회와 캐시(10분)·쿨다운을 추가한다.
2. 관리자 전용 API, 전역 클릭·재생 추적기, 썸네일 아래 클릭 수치 컴포넌트를 만든다.
3. 네이버 라이브(ko·ja)·홈 소식 카드(ko·ja)에 `data-track-id`와 수치를 단다.
4. 테스트, typecheck, 로컬 화면 확인.

## Risks

- 수치는 GA4 처리 지연(보통 수 시간~하루) 뒤에 반영된다.
- 관리자 본인의 클릭도 집계된다.
- 되돌리기: 이 SPEC의 커밋을 revert한다(GA4에 쌓인 이벤트는 남는다).

## Decisions

| ID | 결정 | 근거 | 되돌리는 법 |
|---|---|---|---|
| D-1 | GA4 권장 이벤트 `select_content` + `content_id` | Data API 기본 차원 `contentId`로 바로 조회, GA4 관리 설정 변경 불필요 | 이벤트 이름 상수 |
| D-2 | 1단계 대상: 네이버 라이브 장면·대표 영상, 홈 소식 카드 (ko·ja) | 사용자 스크린샷 두 장 | 다른 썸네일에 `data-track-id` 추가 |
| D-3 | 클릭 누적 시작일 2026-12-16 | 이벤트를 심은 날 | 상수 |

## Interview

- Q1: 썸네일 클릭·재생을 어디까지 할까? → A: 측정 + 관리자용 수치 표시 (Recommended)
