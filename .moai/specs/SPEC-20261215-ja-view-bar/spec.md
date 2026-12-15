---
id: SPEC-20261215-ja-view-bar
title: "일본어판 전 페이지 썸네일·링크 목록 조회수·AI 유입 바"
status: approved
revision: 2
created: 2026-12-15
branch: spec/ja-admin-view-bar-20261215
approval: {by: user, at: 2026-12-15, basis: "승인하고 구현 (Recommended)", digest: "sha256:5c9a5dffd24b3a8383c2f216d17ba420578be74f0223e92374d985ffcb26d1d9"}
---

# 일본어판 전 페이지 썸네일·링크 목록 조회수·AI 유입 바

## Intent

일본어판(`/ja`) 목록 화면에서 어떤 상품·글이 많이 읽히고 AI 답변을 통해 들어오는지 한눈에 보이게 한다. 썸네일 바로 아래에 얇은 금색 바(최근 30일 조회수의 목록 안 상대 크기)와 숫자 줄(30일 조회수·30일 AI 유입)을 모든 방문자에게 보여 준다. 누적 수치는 툴팁으로 보여 준다. 데이터는 이미 쓰고 있는 GA4 Data API(무료)에서 가져오고, 서버 캐시로 GA4 호출 수를 TTL 창마다 한 번으로 묶는다. 한국어판은 손대지 않는다.

## Docs

- 무엇이 바뀌나: 사이트 안 상품·글로 이어지는 `/ja`의 모든 카드·링크 목록(홈, 상품·블로그 목록과 카테고리, 토픽 허브 5곳, `/ja/about-agarwood`, 상품 상세의 관련 상품, 블로그 상세의 이전·다음 글·사이드바 목록·관련 글) 아래에 바와 숫자 줄이 생긴다. 예: `30日 1,234 PV · AI流入 12`. 마우스를 올리면 `累計 2,345 PV · AI流入 30（2026-12-14〜）`이 뜬다.
- 데이터 출처: GA4 속성(`GA4_PROPERTY_ID`)의 `screenPageViews`(경로별)와, AI 서비스(ChatGPT·Perplexity·Gemini·Claude·Copilot 등)를 출처로 한 세션(`sessions`, 방문 시작 페이지별). 최대 1시간 늦게 반영된다.
- AI 유입의 뜻: AI 답변 속 링크를 눌러 들어온 방문이다. AI가 인용한 횟수가 아니고, 출처 정보를 지우는 앱(ChatGPT 모바일 앱 등)에서 온 방문은 빠진다.
- GA4가 응답하지 않으면 바와 숫자 줄이 통째로 사라지고 페이지는 평소대로 나온다.

## Non-goals

- 사이트 안 상품·글로 이어지지 않는 목록(미디어·영상·쇼핑라이브·홈쇼핑·외부 링크). GA4 경로로 매칭할 대상이 없다.
- 상세 페이지 자신의 조회수 표시(카드·링크 목록에만 붙인다).
- 한국어 페이지·컴포넌트 전체.
- AI 답변 속 실제 인용 횟수(Bing Webmaster Tools AI Performance 등). 무료 API가 확인되지 않아 제외한다.
- 관리자 방문 제외, 기간 선택 UI, 그 밖의 지표.
- 동시 캐시 미스 병합, 공유 KV 캐시, 새 유료 서비스.
- 대상 페이지를 ISR·정적 렌더로 바꾸는 일.

## Requirements

- REQ-1: Where `/ja` 아래에서 `/ja/products/<slug>` 또는 `/ja/blog/<slug>`로 이어지는 카드·링크 목록(홈의 상품 타일과 새 소식 피드, `/ja/products`, `/ja/blog`, `/ja/blog/category/[id]`, 토픽 허브 5곳의 상품·관련 글 카드, `/ja/about-agarwood`의 글 링크와 더 읽을거리 카드, 상품 상세의 관련 상품 카드, 블로그 상세의 이전·다음 글 카드와 사이드바 글 목록과 관련 글 카드)에서, While GA4 데이터를 쓸 수 있는 동안, 페이지는 모든 방문자에게 각 카드 썸네일 바로 아래에 그 카드가 가리키는 페이지의 최근 30일 `screenPageViews`를 길이로 나타내는 3px 가로 바를 shall 표시한다.
- REQ-2: 바 길이는 같은 화면 목록(상품 목록은 현재 카테고리 탭·정렬로 걸러진 목록, 그 밖에는 그 목록 블록에 보이는 항목) 안 최대 30일 조회수 대비 선형 비율(0–100%)로 shall 계산하며, 최대값이 0이면 모든 바는 빈 트랙이다.
- REQ-3: 바 아래 숫자 줄은 30일 조회수와 30일 AI 유입 세션 수를 `30日 1,234 PV · AI流入 12` 형식으로 shall 항상 표시한다.
- REQ-4: 바와 숫자 줄을 감싼 요소의 `title`은 일본어판 공개일(2026-12-14)부터 어제까지의 누적 조회수와 누적 AI 유입 세션 수를 `累計 2,345 PV · AI流入 30（2026-12-14〜）` 형식으로 shall 담는다.
- REQ-5: When 목록 페이지가 렌더되며 지표를 필요로 할 때, 서버는 `unstable_cache`(키 `['ga4','ja-page-metrics','v1']`, `revalidate: 3600`, 태그 `ga4:ja-page-metrics`)를 거쳐 GA4를 조회하여 같은 TTL 창 안의 반복 렌더가 GA4 `runReport` 묶음을 한 번만 호출하게 shall 한다.
- REQ-6 (REQ-5): IF GA4 설정이 없거나(`getGa4Config().ready === false`), 토큰 발급·`runReport`가 실패하거나, 3초 안에 응답하지 않으면, THEN 페이지는 바와 숫자 줄 없이 평소처럼 shall 렌더하고, 실패 결과는 캐시에 남기지 않는다.
- REQ-7 (REQ-5): IF GA4 호출이 실패하면, THEN 같은 서버 인스턴스는 그 뒤 5분 동안 GA4를 다시 부르지 않고 바를 숨긴 채 shall 렌더한다.
- REQ-8: 조회수 조회는 차원 `pagePath`, 지표 `screenPageViews`, 필터 `pagePath BEGINS_WITH '/ja/'`, 기간 두 개(`30daysAgo`–`yesterday`, `2026-12-14`–`yesterday`), limit 1000인 `runReport` 한 번으로 shall 한다.
- REQ-9: AI 유입 조회는 차원 `landingPage`, 지표 `sessions`, 필터 `landingPage BEGINS_WITH '/ja/'` AND `sessionSource`가 `src/lib/ja/page-metrics.ts`의 AI 출처 정규식(chatgpt.com, chat.openai.com, perplexity.ai, gemini.google.com, claude.ai, copilot.microsoft.com, deepseek, grok 등)과 일치, 기간은 REQ-8과 같은 두 개인 `runReport` 한 번으로 shall 한다.
- REQ-10: 경로 매칭 전에 GA4 경로와 카드 href 양쪽을 같은 규칙(쿼리·해시 제거, 끝 슬래시 제거, 안전한 `decodeURIComponent`)으로 정규화하고, 정규화 후 같은 경로의 값은 shall 합산한다.
- REQ-11: 바와 숫자 줄은 전역 `--lx-*` 토큰 없이 고정 hex(채움 `#c9a84c`, 트랙 `rgba(201,168,76,0.15)`, 숫자 `#c9a84c`)만 shall 쓴다.
- REQ-12: 이 변경은 `/ja` 밖의 `src/app/**`를 수정하지 않고, 쿠키를 읽지 않으며, 대상 페이지의 `dynamic`·`revalidate` 설정을 바꾸지 않고, `src/lib/ga4.ts`에는 추가만 shall 한다.

## Acceptance

- AC-1 (REQ-10): `normalizeGaPath('/ja/blog/x/?a=1#h') === '/ja/blog/x'`이고, 퍼센트 인코딩 경로는 디코드되며, 잘못된 인코딩은 원문을 유지하고, 정규화 후 같은 경로는 합산된다. · verify: `npx vitest run src/lib/__tests__/ja-page-metrics.test.ts`
- AC-2 (REQ-2): `toRatios({a:5,b:10,c:0})`가 `{a:0.5,b:1,c:0}`이고, 전부 0이면 모두 0이며, 상품 필터 목록 기준 재계산 결과가 원시 수치 기준 결과와 같다. · verify: `npx vitest run src/lib/__tests__/ja-page-metrics.test.ts`
- AC-3 (REQ-8, REQ-9): mock fetch로 부른 GA4 함수의 요청 본문 두 개가 각각 REQ-8·REQ-9의 차원·지표·필터·기간·limit를 담고, 응답 행이 기간별 `{ path, value }`로 파싱된다. GA4 env는 가짜 값, 키는 테스트 안에서 `crypto.generateKeyPairSync`로 만든다. · verify: `npx vitest run src/lib/__tests__/ga4-page-metrics.test.ts`
- AC-4 (REQ-5): TTL을 지키는 가짜 `unstable_cache`와 fake timers로 59분 동안 50번 부르면 GA4 `runReport` 묶음 호출이 1회이고 61분 뒤 1회 더 늘며, `unstable_cache`가 REQ-5의 키·옵션으로 불린다. · verify: `npx vitest run src/lib/__tests__/ja-page-metrics.test.ts`
- AC-5 (REQ-6): GA4 미설정이면 `null`이고 fetch 0회, fetch 거부·3초 초과면 `null`이고 throw하지 않으며, 실패 뒤 캐시에 항목이 없다. · verify: `npx vitest run src/lib/__tests__/ja-page-metrics.test.ts`
- AC-6 (REQ-7): 실패 직후 4분 59초까지는 fetch 없이 `null`, 5분 뒤에는 다시 fetch한다. · verify: `npx vitest run src/lib/__tests__/ja-page-metrics.test.ts`
- AC-7 (REQ-1, REQ-3, REQ-4, REQ-11): `ViewBar`를 30일 PV 5·최대 10·AI 2·누적 PV 8·누적 AI 3으로 렌더한 출력에 `data-view-bar`, `width:50%`, `#c9a84c`, `30日 5 PV · AI流入 2`, `title="累計 8 PV · AI流入 3（2026-12-14〜）"`가 있고 `var(--lx`가 없다. 지표 없이 렌더한 `BlogCard`에는 `data-view-bar`가 0회다. · verify: `npx vitest run src/lib/__tests__/ja-view-bar.test.ts`
- AC-8 (REQ-5): 운영 형태 실측. `npm run build && npm run start` 뒤 `/ja/blog`·`/ja/products`를 20번씩 요청하면 서버 로그의 `[ga4] ja page metrics fetched`가 1줄이다(GA4가 실패하면 0줄 + `console.warn` 1줄이 REQ-6·7상 정상). · verify: `grep -c '\[ga4\] ja page metrics fetched' <서버 로그>`
- AC-9 (REQ-1, REQ-3): GA4가 응답하는 환경에서 REQ-1의 모든 화면(`/ja`, `/ja/products`, `/ja/blog`, 카테고리 1곳, 토픽 허브 5곳, `/ja/about-agarwood`, 상품 상세 1곳, 블로그 상세 1곳) HTML에 `data-view-bar`가 1개 이상 있고, 실제 화면 스크린샷에서 다크 배경 위 바·숫자 줄이 읽힌다. · verify: `curl -s localhost:3000/ja/blog | grep -c data-view-bar`
- AC-10 (REQ-12): 한국어 쪽 파일이 diff에 없고, 새 코드에 쿠키 읽기·`dynamic`/`revalidate` 변경이 없다. · verify: `git diff --name-only fdefd8c0 | grep -vE '^(\.moai/|src/(app/ja/|lib/ja/|lib/ga4\.ts|lib/__tests__/(ga4-page-metrics|ja-page-metrics|ja-view-bar(-surfaces)?)\.test\.ts))'`
- AC-11 (REQ-1, REQ-12): 타입 검사와 관련 테스트가 통과한다. · verify: `npm run typecheck && npx vitest run src/lib/__tests__/ga4-page-metrics.test.ts src/lib/__tests__/ja-page-metrics.test.ts src/lib/__tests__/ja-view-bar.test.ts src/lib/__tests__/ja-sitemap.test.ts`

## Scope

- write: `src/lib/ga4.ts`
- write: `src/lib/ja/page-metrics.ts`
- write: `src/app/ja/_components/ViewBar.tsx`
- write: `src/app/ja/products/page.tsx`
- write: `src/app/ja/products/_components/ProductsPageClient.tsx`
- write: `src/app/ja/products/_components/ProductsClient.tsx`
- write: `src/app/ja/blog/page.tsx`
- write: `src/app/ja/blog/category/[id]/page.tsx`
- write: `src/app/ja/blog/_components/BlogCard.tsx`
- write: `src/lib/__tests__/ga4-page-metrics.test.ts`
- write: `src/lib/__tests__/ja-page-metrics.test.ts`
- write: `src/lib/__tests__/ja-view-bar.test.ts`
- read-only: `src/lib/ja/data.ts`
- read-only: `src/lib/db.ts`
- read-only: `src/app/ja/blog/[slug]/page.tsx`
- write: `src/app/ja/**`
- forbidden: `src/app/products/**`
- forbidden: `src/app/blog/**`
- forbidden: `src/middleware.ts`
- forbidden: `next.config.ts`

## Plan

1. `src/lib/ga4.ts`: `RunReportRequest`에 선택형 `dimensionFilter`(단일 필터와 `andGroup`)를 추가하고, `fetchJaPageMetrics({ prefix, since })`를 export한다. 기존 private `runReport`로 REQ-8·REQ-9 보고서 두 개를 `Promise.all`로 부르고 기간별 `{ path, value }[]`를 돌려준다. `fetchDailyReport`는 그대로 둔다. 테스트 `ga4-page-metrics.test.ts`(AC-3)를 같이 쓴다.
2. `src/lib/ja/page-metrics.ts`(신규): AI 출처 정규식 상수, `normalizeGaPath`, `toMetricMap`, `toRatios`, `rescale`, `getJaPageMetrics()`. `getJaPageMetrics`는 미설정 → null, 실패 쿨다운 5분 → null, 그 밖에는 `unstable_cache`(REQ-5) 안에서 3초 타임아웃을 걸어 받아 오고, 실패는 throw로 캐시를 피한 뒤 바깥에서 `failedAt` 기록·`console.warn`·null. 실제 fetch 때 `console.info('[ga4] ja page metrics fetched')`를 남긴다. 반환은 경로별 `{ pv30, ai30, pvAll, aiAll }`의 평범한 객체다. 저장소의 `unstable_cache` 선례(`src/lib/db.ts:502-510`)를 따른다. 테스트 `ja-page-metrics.test.ts`(AC-1·2·4·5·6).
3. `src/app/ja/_components/ViewBar.tsx`(신규): 훅·`'use client'` 없이 `{ ratio, pv30, ai30, pvAll, aiAll }`을 받아 바·숫자 줄·`title`을 렌더한다. 숫자는 `toLocaleString('en-US')`로 고정해 hydration 불일치를 막는다.
4. `BlogCard.tsx`: 선택형 `metrics?` prop을 받아 썸네일 바로 뒤에 `ViewBar`를 둔다. `[slug]/page.tsx`의 관련 글 레일 호출부는 그대로다. 테스트 `ja-view-bar.test.ts`(AC-7).
5. `blog/page.tsx`, `blog/category/[id]/page.tsx`: 기존 `Promise.all`에 `getJaPageMetrics()`를 더하고, 현재 페이지 글 기준 최대값으로 비율을 계산해 넘긴다.
6. `products/page.tsx` → `ProductsPageClient.tsx` → `ProductsClient.tsx`: slug별 지표를 넘기고, 클라이언트가 `filtered` 기준 최대값으로 비율을 다시 계산해 `prodImg` 바로 뒤에 `ViewBar`를 둔다.
7. 확장(2판): 홈(`page.tsx` 상품 타일, `BentoClientJa` 새 소식 피드), `JaTopicHub`(상품·관련 글 카드, 허브 5곳), `about-agarwood`(`FurtherReading`, `AboutAgarwoodClient` 글 링크), 상품 상세 관련 상품, 블로그 상세(이전·다음 글, 사이드바 목록, 관련 글 `BlogCard`)에 같은 방식으로 지표를 넘겨 `ViewBar`를 붙인다. 서버에서 `getJaPageMetrics()`를 한 번 부르고, 클라이언트 컴포넌트에는 평범한 객체만 넘긴다. 좁은 사이드바 목록은 바 아래 숫자 줄을 같은 형식으로 보여 준다.
8. 검증: AC-11·AC-10, 부하 확인(`sysctl -n vm.loadavg`) 뒤 AC-8·AC-9와 스크린샷. 전체 스위트는 CI에 맡긴다.

## Risks

- 공개 노출: 일본어판은 2026-12-14 공개라 당분간 숫자가 대부분 작다. 방문자에게 "인기 없음"으로 읽힐 수 있다. 사용자가 알고 고른 선택이다(D-1).
- 경쟁사도 인기 상품·글의 순서와 규모를 볼 수 있다.
- 툴팁(`title`)은 터치 기기에서 보이지 않아 모바일 방문자는 누적 수치를 못 본다.
- AI 유입은 출처 정보를 지우는 앱 경유 방문을 놓쳐 실제보다 작게 나온다. 정규식은 주기적으로 손봐야 한다.
- 동시 캐시 미스·인스턴스별 쿨다운으로 TTL 창마다 GA4 호출이 인스턴스 수만큼 늘 수 있다. AC-8은 순차 요청만 잰다.
- 캐시 미스 렌더는 GA4 왕복만큼(최대 3초) 늦어진다. 타임아웃 뒤에도 진행 중인 fetch는 끝까지 간다.
- `/ja/` 경로가 1000개를 넘으면 적은 경로가 잘려 0으로 보인다. 지금은 약 47개다.
- 로컬 `.env.local`의 GA4가 실제로 응답하는지는 확인하지 않았다. 응답하지 않으면 AC-9는 배포 후 확인으로 미뤄진다.
- `ga4.ts`는 한국어 일일 리포트와 같이 쓴다. 추가만 하므로 typecheck로 확인한다.

## Decisions

| Id | Decision | Basis | Undo |
| --- | --- | --- | --- |
| D-1 | 관리자 전용이 아니라 `/ja` 모든 방문자에게 표시 | 사용자 선택(2026-12-15) | `getJaPageMetrics` 앞에 관리자 확인을 다시 넣는다 |
| D-2 | 숫자 줄 항상 표시(30일 PV·30일 AI 유입), 누적은 툴팁 | 사용자 선택(2026-12-15) | `ViewBar`에서 숫자 줄을 뺀다 |
| D-3 | 바 길이는 화면 목록 최댓값 대비 선형 비율 | 사용자 선택(2026-12-15) | `toRatios`를 로그 스케일로 바꾼다 |
| D-4 | AI 지표는 GA4 AI 출처 세션(AI 유입), 실제 인용 수 아님 | 사용자 선택(2026-12-15), 무료 인용 API 미확인 | 지표 줄에서 AI 항목을 뺀다 |
| D-5 | 대상은 `/ja`의 상품·글로 이어지는 모든 카드·링크 목록 | 사용자 지시(2026-12-15 "일본어 전 페이지 전부 반영") | 화면별 `ViewBar` 렌더를 뺀다 |
| D-6 | 숫자 표기 문구는 일본어(`30日 … PV · AI流入 …`, `累計 …（2026-12-14〜）`) | 공개 일본어 페이지라서, 리드 결정 | `ViewBar` 문구만 바꾼다 |
| D-7 | 캐시 TTL 1시간, 실패 쿨다운 5분, GA4 타임아웃 3초, 기간 끝은 어제 | 계획 기본값(할당량 보호), 리드 결정 | 상수 값만 바꾼다 |
| D-8 | 누적 시작일은 일본어판 공개일 2026-12-14 | 리드 결정(그 전 `/ja` 데이터 없음) | 상수 값만 바꾼다 |

## Interview

- Q1: 조회수 바를 누구에게 보여 줄까? → A: 관리자 아니어도 일본어 페이지에서 다 보이게
- Q2: 숫자 표시 방식은? → A: 바 + 숫자 줄 항상 표시, AI 인용 수치도 30일 기준으로 표기, 누적은 툴팁
- Q3: 바 길이 기준은? → A: 목록 최댓값 대비 비율
- Q4: AI 지표 데이터 출처는? → A: GA4 AI 유입 세션
- Q5: SPEC 초안 1판(approval_digest sha256:a9b5534380db0d6a8c356101f20c64bf1840d89799457780d03d75faa35b61cd)을 승인하고 구현을 시작할까? → A: 승인하고 구현 시작
- Q6: 대상 범위를 넓힐까? → A: 일본어 전 페이지 전부 반영
- Q7: SPEC 2판(approval_digest sha256:5c9a5dffd24b3a8383c2f216d17ba420578be74f0223e92374d985ffcb26d1d9)을 승인할까? → A: 승인하고 구현

## Result

- 구현 리비전: `b971c851` (코드), SPEC 정리 `3f9bbfc9`. 기준 `fdefd8c0`(origin/main).
- 대상: REQ-1의 모든 화면에 `ViewBar` 연결. 홈 제품 이름 칩 줄, 토픽 허브의 `JaTopicLinks` 칩 줄과 본문 속 `s.links`는 목록 블록이 아닌 칩·문장 링크라 넣지 않았다.
- 검증(이번 실행, 이 워크트리):
  - `npm run typecheck` → exit 0.
  - `vitest run` ja-view-bar, ja-view-bar-surfaces, ja-page-metrics, ga4-page-metrics, ja-sitemap → 5 files, 28 tests passed.
  - `moai trailer-check fdefd8c0..HEAD` → failing 0.
  - consistency `check.py` → 위반 0건.
  - 미리보기 배포 `daracheon-tryn-peb9gcelv` (GA4 실데이터): `/ja` 22, `/ja/products` 10, `/ja/blog` 24, `/ja/agarwood-oil` 20, `/ja/about-agarwood` 14, 상품 상세 6, 블로그 상세 30개의 `data-view-bar`. 로그 `[ga4] ja page metrics fetched` 1회(AC-8, AC-9). 수치는 대부분 0~1(일본어판 2026-12-14 공개 직후).
  - GA4 실패 시 대체 동작(REQ-6): 인증 오류(`invalid_grant`) 상태의 미리보기에서 200 응답, 바 0개 확인.
- 운영 메모: Vercel `GA4_IMPERSONATE_SUBJECT` 삭제, `GA4_SERVICE_ACCOUNT_EMAIL`·`GA4_PRIVATE_KEY` 교체(사용자, 2026-12-15). 운영은 다음 배포부터 새 값을 쓴다.
- Gaps: ESLint 미실행(워크트리가 `.claude/` 아래라 전 파일 무시됨, CI에서 실행). 실데이터 화면 스크린샷 없음(미리보기 배포 보호, HTML로 대체). `/ja/about-agarwood`가 정적이면 `unstable_cache` 때문에 1시간 ISR로 바뀔 수 있음(빌드로 미확인).
- 감사(moai-audit, `1431f224`): 조건부 통과. F1(만료 캐시의 백그라운드 재검증 실패 시 REQ-7 쿨다운 미적용)을 재현 테스트로 확인하고 `loadUncached` 안에서 쿨다운을 검사·기록하도록 고쳤다(테스트 29건 통과). 남은 비차단 항목: F2 about-agarwood 렌더 방식(빌드 미확인), F3 상품 목록 인라인 비율 계산 직접 테스트 없음, F4 GA4 limit 1000은 경로 약 500개, F5 숫자 줄이 링크 이름에 포함됨.
- 후속(2026-12-15, 사용자 지시 "일본어 모든 페이지에 지표"): REQ-13 추가 구현. `/ja` 레이아웃이 경로별 지표를 한 번 읽고 `PageStat`(클라이언트)이 현재 경로의 `このページ 30日 N PV · AI流入 N`을 오른쪽 아래에 고정 표시한다(누적은 title). 지표가 없으면 렌더하지 않는다. 로컬 확인: `/ja/brand-story`, `/ja/company`, `/ja/products`, 블로그 상세 모두 `data-page-stat` 1개. 테스트 30건 통과, typecheck exit 0.
- Q8: 모든 페이지 표시 방식? → A: 모든 페이지에 자기 수치 (Recommended)
