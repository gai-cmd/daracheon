---
id: SPEC-20261216-ja-discovery
title: "일본어판 검색 노출 보강: 페이지 hreflang + Bing IndexNow"
status: approved
revision: 1
created: 2026-12-16
branch: spec/page-summary-20261216
approval: {by: user, at: 2026-12-16, basis: "Bing 알림이랑 페이지 언어 링크 둘 다 해줘", digest: "sha256:15b1bd33f08ccb18ecddf64ee724b35846d32793ff6aaecc8888b411d24f2f9b"}
---

# 일본어판 검색 노출 보강: 페이지 hreflang + Bing IndexNow

## Intent

- 일본어판(/ja, 2026-12-14 공개)이 검색엔진에 더 빨리, 정확히 짝지어 잡히게 한다.
- 지금 한국어↔일본어 짝은 sitemap에만 있다. 같은 짝을 각 페이지 `<head>`의 hreflang 링크로도 싣는다.
- 지금 IndexNow 알림은 네이버에만 간다. IndexNow 공용 주소로도 보내 Bing 등 참여 검색엔진에 공유되게 한다.

## Docs

- IndexNow 공용 주소 `api.indexnow.org/indexnow`로 보낸 URL은 참여 검색엔진 모두에 공유된다(indexnow.org FAQ·문서).
- `src/lib/ja/sitemap.ts`(짝 규칙), `src/lib/seo/indexnow.ts`, `src/app/api/cron/indexnow-recent/route.ts`.

## Non-goals

- Google Search Console 제출(사용자 계정 작업), llms.txt 등 AI 전용 장치, 콘텐츠 번역 추가.

## Requirements

- REQ-1: Where 공개 페이지가 다른 언어판 짝을 가지면, 페이지 메타데이터는 sitemap과 같은 규칙으로 ko-KR·ja-JP·x-default(한국어) hreflang 링크를 shall 싣는다.
- REQ-2: Where 짝이 없는 페이지이면, 메타데이터는 canonical만 shall 싣는다.
- REQ-3: When 서버가 IndexNow로 URL을 알리면, 네이버 주소와 IndexNow 공용 주소 두 곳에 같은 본문을 shall 보낸다. · failure: none — 한쪽이 실패해도 다른 쪽은 보내고, 어떤 경우에도 예외를 던지지 않는다(기존 계약)

## Acceptance

- AC-1 (REQ-1, REQ-2): 짝 규칙이 sitemap과 같고, 모든 공개 페이지가 공통 함수를 거친다. · verify: `npx vitest run src/lib/__tests__/ja-discovery.test.ts`
- AC-2 (REQ-3): 두 주소로 보내고, 네이버 실패에도 공용 주소는 보낸다. · verify: `npx vitest run src/lib/__tests__/ja-discovery.test.ts src/lib/seo/indexnow.test.ts`
- AC-3 (REQ-1): 운영 `/products`·`/ja/products` HTML에 `hreflang="ja-JP"`·`hreflang="ko-KR"` 링크가 있다. · verify: `curl -s https://zoellife.com/ja/products | grep -c 'hrefLang="ko-KR"'`

## Scope

- write: `src/lib/ja/alternates.ts`
- write: `src/lib/ja/sitemap.ts`
- write: `src/lib/seo/indexnow.ts`
- write: `src/lib/seo/indexnow.test.ts`
- write: `src/app/**/page.tsx` (canonical을 정하는 공개 페이지 47곳)
- write: `src/app/ja/_topics/page-helpers.ts`
- write: `src/lib/__tests__/ja-discovery.test.ts`

## Plan

1. sitemap 짝 규칙을 `japanesePathOf`로 꺼내 공유하고, `withHreflang(canonical)`을 만든다.
2. 공개 페이지 47곳의 `alternates: { canonical }`을 `withHreflang`으로 바꾼다.
3. IndexNow를 네이버 + 공용 주소로 보낸다.
4. 테스트, typecheck, 로컬 HTML 확인.

## Risks

- hreflang 반영은 검색엔진 재수집 뒤다. Bing 반영 여부는 Bing Webmaster Tools에서 볼 수 있다.
- 되돌리기: 이 SPEC 커밋 revert.

## Decisions

| ID | 결정 | 근거 | 되돌리는 법 |
|---|---|---|---|
| D-1 | x-default는 한국어 | sitemap과 동일 | `withHreflang` |
| D-2 | 네이버 주소 유지 + 공용 주소 추가 | 네이버의 공유 여부를 확인할 수 없어 둘 다 보냄 | `INDEXNOW_ENDPOINTS` |

## Interview

- Q1: 무엇을 할까? → A: Bing 알림이랑 페이지 언어 링크 둘 다 해줘
