---
id: SPEC-20261216-ko-public-restore
title: "한국어 사이트 전체 공개로 복원 (지표는 관리자 전용 유지)"
status: approved
revision: 2
created: 2026-12-16
branch: spec/page-summary-20261216
approval: {by: user, at: 2026-12-16, basis: "조엘라이프 한국어 페이지가 안떠 한국어 복원해놔 / 일본어와 한국어 별개야 / 한국어 전체 공개로 되돌리기 / 로그인한 관리자는 한국어 페이지에서 분석지표 보이게 하는 것뿐이야; rev 2 = 사후 감사 N4 수정, 범위 동일", digest: "sha256:be0ae084168765519efaebcab276bbf723e124e7ce4d7c8c3e0846f184cb6e15"}
---

# 한국어 사이트 전체 공개로 복원 (지표는 관리자 전용 유지)

## Intent

- SPEC-20261215-ko-admin-gate를 되돌린다. 한국어 페이지를 예전처럼 누구나 본다. 일본어판(/ja)은 별개 사이트로 그대로 둔다.
- 한국어 지표(목록 바, '이 페이지' 수치, 합계 패널)는 계속 관리자에게만 보인다.

## Docs

- SPEC-20261215-ko-admin-gate, SPEC-20261216-ko-view-bar, SPEC-20261216-page-summary.

## Non-goals

- 일본어판 동작 변경, 한국어 지표의 새 기능.

## Requirements

- REQ-1: When 세션 없는 방문자가 한국어 페이지를 열면, 미들웨어는 /ja로 보내지 않고 shall 그대로 통과시킨다. · failure: none — 아무 조회도 하지 않는다
- REQ-2: Where 한국어 제품·블로그 목록이면, 서버는 관리자 세션일 때만 GA4 지표를 읽어 바를 shall 그린다.
- REQ-3 (REQ-2): IF 관리자 세션이 없으면, THEN 목록은 바 없이 shall 렌더한다.
- REQ-5: When 관리자가 로그인해 /admin 화면에 들어오면, 루트 레이아웃은 지표 API 401 대기를 shall 푼다. · failure: none — 저장소 키 하나를 지운다
- REQ-4: When 관리자 지표 API가 401을 주면, '이 페이지' 수치 컴포넌트도 합계 패널과 같은 10분 대기를 shall 따른다. · failure: none — 대기 중에는 아무것도 그리지 않는다

## Acceptance

- AC-1 (REQ-1): 세션 없이 `/`, `/products`, `/blog/x`가 리다이렉트 없이 통과하고 관리자 API는 여전히 401이다. · verify: `npx vitest run src/lib/__tests__/ko-public-restore.test.ts src/lib/console/__tests__/middleware.test.ts`
- AC-2 (REQ-2, REQ-3): 방문자에게는 한국어 지표가 null, 관리자에게는 지표가 간다. · verify: `npx vitest run src/lib/__tests__/ko-public-restore.test.ts`
- AC-3 (REQ-1, REQ-3): 운영에서 비로그인으로 `/products`가 200이고 HTML에 `data-view-bar`가 없다. · verify: `test "$(curl -s -o /dev/null -w '%{http_code}' https://zoellife.com/products)" = 200 && ! curl -s https://zoellife.com/products | grep -q data-view-bar`
- AC-4 (REQ-4): '이 페이지' 수치와 합계 패널이 같은 대기 표시를 쓴다. · verify: `npx vitest run src/lib/__tests__/ko-public-restore.test.ts`
- AC-5 (REQ-5): /admin 화면(로그인·재설정 제외)에서만 대기를 푼다. · verify: `npx vitest run src/lib/__tests__/ko-public-restore.test.ts`

## Scope

- write: `src/middleware.ts`
- write: `src/lib/console/__tests__/middleware.test.ts`
- write: `src/lib/ko-gate.ts`
- write: `src/lib/__tests__/ko-gate.test.ts`
- write: `src/lib/__tests__/ko-gate-middleware.test.ts`
- write: `src/lib/ja/admin-metrics.ts`
- write: `src/app/products/page.tsx`
- write: `src/app/blog/page.tsx`
- write: `src/components/layout/KoPageStat.tsx`
- write: `src/components/layout/AdminPageSummary.tsx`
- write: `src/lib/__tests__/ko-public-restore.test.ts`
- write: `src/app/layout.tsx`

## Plan

1. 미들웨어를 게이트 이전(074b812c~1)으로 되돌리고 ko-gate 코드·테스트를 지운다.
2. 한국어 목록의 지표 조회를 관리자 세션으로 감싼다.
3. KoPageStat이 401 대기를 공유한다.
4. 테스트, typecheck.

## Risks

- 관리자 세션 연장(슬라이딩)은 한국어 페이지에서 더 이상 일어나지 않는다(게이트 이전과 같음).
- 되돌리기: 이 SPEC의 커밋을 revert한다.

## Decisions

| ID | 결정 | 근거 | 되돌리는 법 |
|---|---|---|---|
| D-1 | 한국어 전체 공개, 지표는 관리자 전용 유지 | 사용자 선택 '한국어 전체 공개로 되돌리기', "일본어와 한국어 별개야" | 게이트 커밋을 다시 적용 |

## Interview

- Q1: 한국어 페이지를 어떻게 복원하나? → A: 한국어 전체 공개로 되돌리기 (일본어와 한국어는 별개)
- Q2: 사후 감사(rev 1 PASS) 비차단 N4 — 로그인 전에 401을 받은 탭은 로그인 뒤 최대 10분 지표가 안 보인다. 어떻게 하나? → A: /admin 도착 시 대기를 푼다(rev 2, 사용자 의도 '로그인한 관리자는 한국어 페이지에서 분석지표 보이게' 그대로).

## Result

- 운영 배포: `6956c268`, 후속 `d89f6276`. 비로그인 한국어 페이지 200 확인, 2026-12-16 사용자가 관리자 화면 확인("확인했어 잘 보여").
