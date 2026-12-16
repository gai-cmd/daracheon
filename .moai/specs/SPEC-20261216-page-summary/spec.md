---
id: SPEC-20261216-page-summary
title: "누적 PV 바로 표시 + 관리자 전용 페이지 합계·목록 패널"
status: approved
revision: 2
created: 2026-12-16
branch: spec/page-summary-20261216
approval: {by: user, at: 2026-12-16, basis: "누적 pv는 없네? / 우측 해당페이지 위에 각 페이지 및 합계 / 합계 줄 + 목록 / 관리자만 / 따라다니면서 / rev 2: 한국어 관리자 로그인 모두에서 우측 상세보기에 일본어 버전도 추가, 한국어/일본어 탭으로", digest: "sha256:6ceb618340ea78da82fba4b1b365bb120859653784c93888b9489ede88930851"}
---

# 누적 PV 바로 표시 + 관리자 전용 페이지 합계·목록 패널

## Intent

- 툴팁에만 있던 누적 PV를 바와 오른쪽 아래 '이 페이지' 수치에 글자로 바로 보인다(한국어·일본어 모두).
- 오른쪽 아래 '이 페이지' 수치는 그대로 두고, 그 바로 위에 사이트 전체 합계 한 줄을 화면에 고정해 둔다. 누르면 페이지별 목록이 펼쳐진다. 합계·목록은 관리자만 본다.

## Docs

- SPEC-20261215-ja-view-bar, SPEC-20261216-ko-view-bar, `src/lib/ja/page-metrics.ts`, `src/app/api/admin/page-stat/route.ts`.

## Non-goals

- 새 GA4 지표, 기간 선택, 목록 검색·정렬 바꾸기, 일반 방문자에게 합계·목록 공개.

## Requirements

- REQ-1: Where 목록 카드 바이거나 '이 페이지' 수치이면, 30일 PV 옆에 누적 PV를 글자로 shall 보인다(ko `누적 N`, ja `累計 N`).
- REQ-2: When 관리자가 몰입형 경로가 아닌 페이지를 열면, 루트 레이아웃의 클라이언트 컴포넌트는 `/api/admin/page-summary`에서 그 언어판(`/ja` 아래면 ja, 아니면 ko)의 합계와 페이지별 목록을 받아 '이 페이지' 수치 바로 위에 화면 고정으로 shall 띄운다.
- REQ-3 (REQ-2): IF 관리자 세션이 없으면, THEN `/api/admin/page-summary`는 합계·목록 없이 401만 shall 돌려준다(패널도 그려지지 않는다).
- REQ-4: When 관리자가 합계 줄을 누르면, 패널은 30일 PV 내림차순 페이지 목록(상위 100개, 현재 페이지 강조)을 shall 펼친다(펼침 상태는 페이지를 옮겨도 유지). · failure: none — 이미 받은 데이터를 펼치기만 한다
- REQ-7: When 관리자가 펼친 패널에서 한국어·일본어 탭을 누르면, 패널은 그 언어판의 합계와 페이지 목록으로 shall 바뀐다(처음 탭은 지금 페이지의 언어판). · failure: none — 401이나 실패면 이미 받은 탭을 그대로 보인다
- REQ-5: Where 한국어판 합계이면, 서버는 `/ja`·`/admin`·`/api`·`/partner`·`/console` 경로를 합계와 목록에서 shall 뺀다.
- REQ-6 (REQ-3): IF 401을 한 번 받으면, THEN 그 브라우저 탭은 10분 동안 합계 API를 다시 shall 부르지 않는다(공개 /ja 방문자의 반복 요청 방지).

## Acceptance

- AC-1 (REQ-1): 바와 '이 페이지' 수치 문구에 누적이 들어간다. · verify: `npx vitest run src/lib/__tests__/ja-view-bar.test.ts src/lib/__tests__/ko-view-bar.test.ts`
- AC-2 (REQ-3): 세션 없으면 401, 관리자에게는 합계·목록을 준다. · verify: `npx vitest run src/lib/__tests__/page-summary.test.ts`
- AC-3 (REQ-4, REQ-5): 합계는 대상 경로만 더하고 목록은 30일 PV 내림차순 100개다. · verify: `npx vitest run src/lib/__tests__/page-summary.test.ts`
- AC-4 (REQ-2, REQ-6): 패널이 언어판을 고르고 401 뒤에는 다시 부르지 않는다. · verify: `npx vitest run src/lib/__tests__/page-summary.test.ts`
- AC-6 (REQ-7): 탭 목록이 한국어·일본어 순이고 패널이 탭에 따라 언어판을 바꿔 받는다. · verify: `npx vitest run src/lib/__tests__/page-summary.test.ts`
- AC-5 (REQ-2, REQ-4): 운영에서 관리자로 `/products`와 `/ja/products`를 열면 '이 페이지' 위에 합계 줄이 보이고, 눌러서 목록이 펼쳐지며 스크롤해도 따라온다. · verify: 관리자 브라우저 확인

## Scope

- write: `src/app/ja/_components/ViewBar.tsx`
- write: `src/app/ja/_components/PageStat.tsx`
- write: `src/lib/ja/page-metrics.ts`
- write: `src/app/api/admin/page-summary/route.ts`
- write: `src/components/layout/AdminPageSummary.tsx`
- write: `src/app/layout.tsx`
- write: `src/lib/__tests__/ja-view-bar.test.ts`
- write: `src/lib/__tests__/ko-view-bar.test.ts`
- write: `src/lib/__tests__/page-summary.test.ts`

## Plan

1. ViewBar·PageStatPill 문구에 누적을 넣는다.
2. `summarizePages`와 경로 필터를 page-metrics에 추가하고 관리자 전용 API를 만든다.
3. 화면 고정 패널 컴포넌트를 루트 레이아웃에 단다.
4. 테스트, typecheck, 로컬 화면 확인.

## Risks

- 공개 /ja 방문자 브라우저가 탭당 10분에 한 번 401 요청을 한다.
- 관리자가 로그인 직후 이미 401을 받은 탭이면 최대 10분 동안 패널이 안 보인다(새 탭은 바로 보임).
- 바 문구가 길어져 좁은 카드에서 두 줄로 넘칠 수 있다.
- 되돌리기: 이 SPEC의 커밋을 revert한다.

## Decisions

| ID | 결정 | 근거 | 되돌리는 법 |
|---|---|---|---|
| D-1 | 누적은 한국어·일본어 모두 글자로 공개 | 사용자 선택 2번 | 문구에서 누적을 뺀다 |
| D-2 | 합계·목록은 관리자만, 루트 레이아웃 한 곳에서 언어판 선택 | 사용자 선택 '관리자만' | 컴포넌트를 뺀다 |
| D-3 | 패널 라벨은 두 언어판 모두 한국어 | 관리자 전용 화면 | 문구 상수 |

## Interview

- Q1: 누적 PV를 어떻게 보이나? → A: 한국어·일본어 둘 다 바로. 우측 '이 페이지'는 그대로 두고 바로 위에 각 페이지 및 페이지 합계도 볼 수 있게.
- Q2: 위쪽 패널 형태? → A: 합계 줄 + 눌러서 페이지 목록 (Recommended). 따라다니면서 볼 수 있도록(화면 고정).
- Q3: 합계·목록 공개 범위? → A: 관리자만 (Recommended)
- Q4: 다른 언어판도 볼까? → A: 한국어 관리자 로그인 모두에서는 우측 상세보기에 일본어 버전도 추가, 한국어/일본어 탭으로 나눠줘

## Result

- 운영 배포: `f940d219`, `87d1fe60`(rev 1), `e46f71d4`(rev 2, 언어판 탭). 2026-12-16 사용자가 관리자 화면에서 확인("확인했어 잘 보여") — AC-5·AC-6 충족.
