---
id: SPEC-20261215-ko-admin-gate
title: "한국어 사이트를 관리자 로그인 사용자에게만 공개"
status: approved
revision: 1
created: 2026-12-15
branch: spec/ja-admin-view-bar-20261215
approval: {by: user, at: 2026-12-15, basis: "한국어 사이트는 3번으로 하고 일본어사이트 자체는 로그인없이 볼 수 있게 해놔 / 같은 내용의 일본어 페이지로 (Recommended)", digest: "sha256:a36dc613d253b51ac0dd55a822d6bdc2f4552c7226bc3771492463e32edf1eed"}
---

# 한국어 사이트를 관리자 로그인 사용자에게만 공개

## Intent

- 한국어 페이지는 관리자 세션이 있는 브라우저에서만 보인다. 세션이 없으면 같은 내용의 일본어 페이지로 보낸다.
- 일본어판 `/ja`는 로그인 없이 누구나 본다.

## Docs

- `src/middleware.ts` 기존 관리자·파트너·콘솔 게이트, `src/lib/auth.ts` `verifySessionToken`.

## Non-goals

- 한국어 sitemap·robots 변경, 한국어 페이지 삭제, API·QR·파트너·콘솔 접근 정책 변경.

## Requirements

- REQ-1: When 관리자 세션(`daracheon_admin_session`)이 없는 GET·HEAD 요청이 한국어 페이지 경로에 오면, middleware는 `Cache-Control: no-store`를 붙인 302 리다이렉트를 shall 돌려준다.
- REQ-2: 리다이렉트 목적지는 첫 경로 조각이 `/ja`에 있는 섹션이면 `/ja/<섹션>`, 아니면 `/ja`로 shall 정한다.
- REQ-3: Where 경로가 `/ja`, `/admin`, `/api`, `/partner`, `/console`, `/thesis`, `/ai-tools`, `/ai-services`, `/workshop`, `/q/`, `/scan/`, `/auth/`, `/review/`, `/edition/`, `/_next`, `/_vercel`, `/.well-known` 아래이거나 확장자가 있는 파일이면, 이 게이트는 요청을 shall 막지 않는다.
- REQ-4: While 유효한 관리자 세션이 있는 동안, 한국어 페이지는 지금처럼 shall 열린다.
- REQ-5 (REQ-1): IF 세션 쿠키가 위조·만료로 검증에 실패하면, THEN middleware는 세션이 없는 것으로 보고 REQ-1대로 shall 리다이렉트한다.

## Acceptance

- AC-1 (REQ-2, REQ-3): 목적지 계산과 열린 경로 목록이 맞다. · verify: `npx vitest run src/lib/__tests__/ko-gate.test.ts`
- AC-2 (REQ-1, REQ-4, REQ-5): 실제 middleware가 세션 없는 요청을 리다이렉트하고, 열린 경로·POST·관리자 세션은 통과시키며, 위조 쿠키는 거부한다. · verify: `npx vitest run src/lib/__tests__/ko-gate-middleware.test.ts`
- AC-3 (REQ-1, REQ-2, REQ-3): 운영에서 `/`→`/ja`, `/products`→`/ja/products`가 302이고 `/ja/products`는 200, `/q/…`와 `/robots.txt`는 리다이렉트가 없다. · verify: `curl -sI https://zoellife.com/products`

## Scope

- write: `src/lib/ko-gate.ts`
- write: `src/middleware.ts`
- write: `src/lib/__tests__/ko-gate.test.ts`
- write: `src/lib/__tests__/ko-gate-middleware.test.ts`

## Plan

1. `koGateTarget(pathname)` 순수 함수를 만든다.
2. middleware의 관리자 외 경로 분기에서 세션이 없으면 리다이렉트한다.
3. 단위·통합 테스트, typecheck, 운영 확인.

## Risks

- 한국어 검색·광고·스마트스토어 유입이 모두 일본어판으로 간다. 한국어 페이지는 검색 색인에서 빠질 수 있다(사용자에게 고지함).
- 되돌리기: 이 SPEC의 커밋을 revert한다.

## Decisions

| ID | 결정 | 근거 | 되돌리는 법 |
|---|---|---|---|
| D-1 | 비관리자는 같은 내용의 일본어 페이지로 302 | 사용자 선택 | 목적지를 바꾼다 |

## Interview

- Q1: 한국어 페이지 관리자 전용의 뜻? → A: 한국어 사이트 자체를 관리자만(3번), 일본어판은 로그인 없이 공개
- Q2: 비관리자 목적지? → A: 같은 내용의 일본어 페이지로 (Recommended)

## Result

- 구현: `074b812c`, 감사 반영 수정은 이 커밋 다음. 기준 `5ba9d4e8`.
- 감사(moai-audit, `074b812c`): FAIL(B1, 기존 `src/lib/console/__tests__/middleware.test.ts`의 `/consolex` 기대값). 테스트 의도(콘솔 경로 아님)는 유지하고 기대값을 리다이렉트로 고쳤다. 함께 반영: 리다이렉트에 쿼리스트링 유지(N2, QR UTM), 관리자 세션 갱신(N1 일부).
- 검증: console middleware 14, ko-gate-middleware 4(HEAD·쿼리 유지 포함), ko-gate 2 통과. typecheck exit 0.
- 남은 비차단: N1 비밀번호 로그인 쿠키가 SameSite=Strict라 외부 링크(슬랙·메일)로 한국어 페이지를 열면 관리자도 /ja로 간다. N3 상세 페이지는 같은 상세가 아니라 섹션 첫 화면으로 간다(REQ-2). N6 검색엔진 소유 확인 메타가 있는 `/`가 302라 재확인 시 영향 가능(미확인).
- 2026-12-16: 사용자 요청("한국어 복원해놔 / 일본어와 한국어 별개야")으로 SPEC-20261216-ko-public-restore가 이 게이트를 되돌렸다. 한국어 사이트는 다시 전체 공개.
