---
id: SPEC-20261216-ko-view-bar
title: "한국어 페이지에 조회수·AI 유입 지표 표시"
status: approved
revision: 1
created: 2026-12-16
branch: spec/ja-admin-view-bar-20261215
approval: {by: user, at: 2026-12-16, basis: "관리자 로그인했는데도 한국어 페이지에 안보여.. / 조회수·AI 유입 지표 (Recommended)", digest: "sha256:c581fdc55a6b9dc3f621a6198c3fc953b152a97a1ff3497701815dd9dfea4590"}
---

# 한국어 페이지에 조회수·AI 유입 지표 표시

## Intent

- 일본어판과 같은 조회수·AI 유입 지표를 한국어 페이지에도 보인다. 한국어 페이지는 관리자만 들어오므로(SPEC-20261215-ko-admin-gate) 결과적으로 관리자 전용 지표가 된다.
- 모든 한국어 페이지 오른쪽 아래에 그 페이지 자신의 30일 수치를, 제품·블로그 목록 썸네일 아래에 바를 둔다.

## Docs

- SPEC-20261215-ja-view-bar(일본어판 바·PageStat), `src/lib/ja/page-metrics.ts`, `src/lib/ga4.ts` `fetchJaPageMetrics`.

## Non-goals

- 제품·블로그 외 한국어 목록(홈·미디어·주제 허브 등)의 썸네일 바, 새 GA4 지표, 일본어판 동작 변경.

## Requirements

- REQ-1: When 한국어 페이지가 렌더되며 지표를 필요로 할 때, 서버는 `'/'` 전체 경로의 GA4 지표를 별도 캐시 키(`['ga4','ko-page-metrics','v1']`, 1시간)로 shall 읽는다.
- REQ-2 (REQ-1): IF GA4 설정이 없거나 조회가 실패·지연되면, THEN 한국어 페이지는 지표 없이 평소처럼 shall 렌더한다.
- REQ-3: Where 경로가 `/ja` 아래가 아니고 ChromeGate가 숨기는 몰입형 경로도 아니면, 루트 레이아웃은 그 페이지 자신의 30일 PV·AI 유입을 한국어 문구로 shall 띄운다.
- REQ-4: Where 한국어 제품 목록·블로그 목록 카드이면, 썸네일 아래에 그 목록 안 최대 30일 PV 대비 바와 한국어 숫자 줄을 shall 그린다.

## Acceptance

- AC-1 (REQ-1, REQ-2): 한국어 지표가 `prefix '/'`, `KO_METRICS_SINCE`, 행 한도 20000, 별도 캐시 키로 조회되고 실패하면 null이다. · verify: `npx vitest run src/lib/__tests__/ja-page-metrics.test.ts`
- AC-2 (REQ-4): 한국어 바 문구와 누적 툴팁이 맞다. · verify: `npx vitest run src/lib/__tests__/ko-view-bar.test.ts`
- AC-3 (REQ-3): 한국어 PageStat이 현재 경로 수치를 보이고 `/ja`에서는 그리지 않는다. · verify: `npx vitest run src/lib/__tests__/ko-view-bar.test.ts`
- AC-4 (REQ-4): 한국어 블로그 카드는 지표가 있을 때만 바를 그린다. · verify: `npx vitest run src/lib/__tests__/ko-view-bar.test.ts`
- AC-5 (REQ-3, REQ-4): 운영에서 관리자로 `/products`를 열면 바와 페이지 수치가 보인다. · verify: 관리자 브라우저 확인

## Scope

- write: `src/lib/ga4.ts`
- write: `src/lib/ja/page-metrics.ts`
- write: `src/app/ja/_components/ViewBar.tsx`
- write: `src/app/ja/_components/PageStat.tsx`
- write: `src/app/layout.tsx`
- write: `src/app/products/page.tsx`
- write: `src/app/products/ProductsPageClient.tsx`
- write: `src/app/products/ProductsClient.tsx`
- write: `src/app/blog/page.tsx`
- write: `src/app/blog/BlogCard.tsx`
- write: `src/lib/__tests__/ja-page-metrics.test.ts`
- write: `src/lib/__tests__/ko-view-bar.test.ts`

## Plan

1. 지표 조회를 원천(ja·ko)별 설정으로 일반화하고 `getKoPageMetrics`를 추가한다.
2. ViewBar·PageStat에 `locale` 옵션을 넣는다.
3. 루트 레이아웃, 한국어 제품·블로그 목록에 연결한다.
4. 테스트, typecheck, 로컬 화면 확인.

## Risks

- 루트 레이아웃이 모든 페이지에서 한국어 지표 캐시를 읽는다(1시간 캐시, 실패 시 5분 쿨다운이라 GA4 호출은 늘지 않음).
- GA4 경로 행이 20000을 넘으면 일부 경로가 0으로 보인다.
- 되돌리기: 이 SPEC의 커밋을 revert한다.

## Decisions

| ID | 결정 | 근거 | 되돌리는 법 |
|---|---|---|---|
| D-1 | 한국어 누적 시작일 2025-01-01 | 일본어판 공개일과 달리 한국어판은 운영 기간이 길다 | 상수 3곳을 바꾼다 |
| D-2 | 1단계는 PageStat 전 페이지 + 제품·블로그 목록 바 | 사용자 스크린샷이 제품 목록 | 다른 목록은 후속 |

## Interview

- Q1: 관리자로 로그인한 한국어 페이지에서 안 보이는 것? → A: 조회수·AI 유입 지표 (Recommended)
