import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  // 메타데이터 스트리밍을 모든 UA 에 대해 끈다 — 블로그 글처럼 generateMetadata 가 느린 경로에서
  // title·canonical·robots 가 </head> 뒤 <body> 로 흘러가, <head> 만 읽는 수집기가 놓치는 것을 막는다.
  // (Next 기본 목록에는 OAI-SearchBot·ClaudeBot·PerplexityBot·Daumoa 등이 없다.)
  htmlLimitedBots: /.*/,
  outputFileTracingIncludes: {
    '/**/*': ['./data/db/**/*'],
  },
  images: {
    remotePatterns: [
      { protocol: 'https', hostname: 'images.unsplash.com' },
      { protocol: 'https', hostname: 'lh3.googleusercontent.com' },
      { protocol: 'https', hostname: 'res.cloudinary.com' },
      { protocol: 'https', hostname: 'img.youtube.com' },
      { protocol: 'https', hostname: 'i.ytimg.com' },
      // Vercel Blob 업로드 이미지 — 관리자 업로드 경로와 동일
      { protocol: 'https', hostname: '*.public.blob.vercel-storage.com' },
    ],
  },
  async redirects() {
    return [
      // /support 가 /company 로 통합됨. 외부 캐시·검색엔진 인덱스의 구 링크 보전.
      { source: '/support', destination: '/company#contact', permanent: true },
      { source: '/support/:path*', destination: '/company#contact', permanent: true },
      // 제품 주소 오타 정정(2026-10-06) — 옛 링크·검색 색인 보전. src/lib/product-slugs.ts 와 짝.
      {
        source: '/products/daerachoen-cham-agarwood-oil-capsule',
        destination: '/products/daeracheon-cham-agarwood-oil-capsule',
        statusCode: 301,
      },
      // 블로그 슬러그 정리(2026-10-06) — 중복 회피로 자동 부여된 '-2/-3/-4' 슬러그를 제목에 맞게
      // 바꾸고 이미 색인된 옛 주소를 영구 이동. DB(blog_posts.slug) 변경과 짝.
      {
        source: '/blog/agarwood-pharmacopoeia-spec-authentication-2',
        destination: '/blog/agarwood-sustainability-management',
        statusCode: 301,
      },
      {
        source: '/blog/agarwood-pharmacopoeia-spec-authentication-3',
        destination: '/blog/mfds-defines-agarwood-as-aquilaria-agallocha',
        statusCode: 301,
      },
      {
        source: '/blog/agarwood-pharmacopoeia-spec-authentication-4',
        destination: '/blog/agarwood-species-herbal-vs-food-standards',
        statusCode: 301,
      },
      // /process 정리(2026-10-24) — 영상 19개가 깨진 채(Drive ID undefined) 색인돼 있었고 내용이
      // /media 와 거의 같아 영구 이동. 인쇄된 QR(관리자 QR 목록의 /process)도 이 규칙으로 살아 있다.
      { source: '/process', destination: '/media', permanent: true },
      // 일본어판도 같은 이유로 /ja/process → /ja/media.
      { source: '/ja/process', destination: '/ja/media', permanent: true },
      // www → apex 정규화. 네이버 지도 Web 서비스 URL 등록이 apex 만 허용해서
      // www 도메인에서는 인증 실패. 모든 트래픽을 apex 로 영구 이동.
      {
        source: '/:path*',
        has: [{ type: 'host', value: 'www.zoellife.com' }],
        destination: 'https://zoellife.com/:path*',
        permanent: true,
      },
    ];
  },
  async rewrites() {
    // 침향 논문 아카이브: /thesis → public/thesis/index.html 정적 파일.
    // (Next public 폴더는 디렉터리 인덱스를 자동 제공하지 않으므로 명시 rewrite)
    return [
      { source: '/thesis', destination: '/thesis/index.html' },
      { source: '/thesis/', destination: '/thesis/index.html' },
      // AI 개발 유료 서비스 카탈로그 (사내전용 — 미들웨어 관리자 세션 게이트, noindex)
      { source: '/ai-services', destination: '/ai-services/index.html' },
      { source: '/ai-services/', destination: '/ai-services/index.html' },
      // 콘텐츠 작업실(zoel-workshop, 별도 Vercel 프로젝트)을 같은 도메인 아래로 프록시.
      // 미들웨어가 관리자 세션으로 게이트하고, 작업실 API 는 같은 세션 쿠키를
      // ADMIN_SESSION_SECRET 으로 검증한다 — 로그인은 기존 관리자 Google SSO 하나.
      { source: '/workshop', destination: 'https://zoel-workshop.vercel.app/index.html' },
      { source: '/workshop/', destination: 'https://zoel-workshop.vercel.app/index.html' },
      { source: '/workshop/:path*', destination: 'https://zoel-workshop.vercel.app/:path*' },
    ];
  },
  async headers() {
    const isProd = process.env.NODE_ENV === 'production';
    // img-src: Next.config 의 remotePatterns 와 일치시켜야 이미지 깨지지 않음.
    // script-src: Next 런타임 hydration 용 'unsafe-inline' 필요 (Next 가 nonce
    //   기반 CSP 를 공식 지원하기 전까지는 제거 불가). GA/기타 외부 스크립트는
    //   실제 사용하는 도메인으로 좁히세요.
    const csp = [
      "default-src 'self'",
      // youtube.com / s.ytimg.com: brand-story 05 대표영상이 YouTube IFrame API
      //   (youtube.com/iframe_api → www-widgetapi.js) 스크립트를 로드. 빠지면 대표
      //   영상이 검은 박스로 재생 불가(그리드 모달은 frame-src 라 영향 없음).
      "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://www.googletagmanager.com https://www.google-analytics.com https://openapi.map.naver.com https://oapi.map.naver.com https://*.pstatic.net https://www.youtube.com https://s.ytimg.com",
      "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
      "font-src 'self' data: https://fonts.gstatic.com",
      // *.tile.openstreetmap.org: 관리자 현장 지도(Leaflet) 래스터 타일.
      "img-src 'self' data: blob: https://images.unsplash.com https://lh3.googleusercontent.com https://drive.google.com https://res.cloudinary.com https://img.youtube.com https://i.ytimg.com https://*.public.blob.vercel-storage.com https://www.google-analytics.com https://www.googletagmanager.com https://*.map.naver.com https://*.map.naver.net https://*.pstatic.net https://*.tile.openstreetmap.org",
      "media-src 'self' blob: https://*.public.blob.vercel-storage.com",
      // vercel.com + blob.vercel-storage.com: /partner 현장 업로드의 브라우저 직행
      //   업로드 경로. @vercel/blob v2 클라이언트 SDK 는 실제로
      //   https://vercel.com/api/blob/ 로 업로드한다 (헤드리스 재현으로 확인 —
      //   2026-07-07 업로드 0% 정지 사고의 근본 원인. SDK 가 CSP 차단을 조용히
      //   재시도해 오류 표시 없이 멈춘 것처럼 보임). blob.vercel-storage.com 계열은
      //   버전에 따라 쓰일 수 있어 함께 허용. public.* 은 읽기 호스트.
      "connect-src 'self' https://vercel.com https://www.google-analytics.com https://www.googletagmanager.com https://www.google.com https://blob.vercel-storage.com https://*.blob.vercel-storage.com https://*.public.blob.vercel-storage.com https://*.map.naver.com https://*.map.naver.net https://*.pstatic.net https://*.navercorp.com",
      // googletagmanager.com: GTM 컨테이너 요구 호스트(img·connect) + noscript iframe(frame).
      //   Google 태그 플랫폼 CSP 가이드 기준 — 컨테이너 자체에 필요한 최소 집합만 연다.
      "frame-src 'self' https://www.googletagmanager.com https://www.youtube.com https://youtube.com https://drive.google.com https://map.naver.com https://*.map.naver.com",
      "object-src 'none'",
      "base-uri 'self'",
      "form-action 'self'",
      "frame-ancestors 'none'",
      ...(isProd ? ['upgrade-insecure-requests'] : []),
    ].join('; ');

    return [
      {
        source: '/((?!admin/detail-concepts/edit/).*)',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          // geolocation=(self): 현장 업로드(/partner)에서 기기 GPS 취득 허용.
          // ()(전면 차단)이면 우리 사이트 스크립트도 getCurrentPosition 이 즉시
          // 실패해 "위치 권한 거부"로 표시된다. (self)는 우리 오리진만 허용하며
          // 브라우저의 사용자 권한 프롬프트는 그대로 요구된다.
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(self), payment=()' },
          { key: 'Content-Security-Policy', value: csp },
          ...(isProd
            ? [
                {
                  key: 'Strict-Transport-Security',
                  value: 'max-age=31536000; includeSubDomains; preload',
                },
              ]
            : []),
        ],
      },
      // 상세페이지 시안 편집 페이지: CSP·Referrer-Policy 는 라우트(edit/[slug]/route.ts)가 스스로 붙인다.
      // 전역 항목과 겹치면 Next 가 라우트 값을 버리므로 위 전역 항목에서 이 경로를 뺐다.
      {
        source: '/admin/detail-concepts/edit/:path*',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'X-Frame-Options', value: 'SAMEORIGIN' }, // 라우트 CSP 가 frame-ancestors 'self'
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(self), payment=()' },
          ...(isProd
            ? [{ key: 'Strict-Transport-Security', value: 'max-age=31536000; includeSubDomains; preload' }]
            : []),
        ],
      },
    ];
  },
};

export default nextConfig;
