import { NextRequest, NextResponse } from 'next/server';
import { SESSION_COOKIE, SESSION_MAX_AGE_SECONDS, renewSessionToken, verifySessionToken, type AdminSession } from '@/lib/auth';
import { PARTNER_COOKIE, verifyPartnerToken } from '@/lib/partner-auth';
import { isConsoleConfigured } from '@/lib/console/config';
import { CONSOLE_SESSION_COOKIE, verifyConsoleSessionToken } from '@/lib/console/session';
import { koGateTarget } from '@/lib/ko-gate';

const PUBLIC_ADMIN_PATHS = new Set([
  '/admin/login',
  '/admin/password-reset',
]);

const PUBLIC_ADMIN_API_PREFIXES = [
  '/api/admin/auth/login',
  '/api/admin/auth/logout',
  '/api/admin/auth/password-reset',
  '/api/admin/auth/google/', // SSO start·callback (세션 없이 진입)
  '/api/admin/revalidate-pages',
];

function isPublicAdminPath(pathname: string): boolean {
  if (PUBLIC_ADMIN_PATHS.has(pathname)) return true;
  return PUBLIC_ADMIN_API_PREFIXES.some((p) => pathname.startsWith(p));
}

// ── 팀 콘솔 (/console, /api/console) — SPEC-CONSOLE-001 design.md §2.5 ──
// 관리자·파트너와 완전히 분리된 콘솔 세션 쿠키만 검사한다 (관리자 쿠키는 여기서 무효).
// 콘솔 비밀값이 무효면 닫힌 채로 동작한다(fail closed).
const CONSOLE_PUBLIC_PATHS = new Set(['/console/login', '/api/console/auth/logout']);

function isConsolePath(pathname: string): boolean {
  return (
    pathname === '/console' ||
    pathname.startsWith('/console/') ||
    pathname === '/api/console' ||
    pathname.startsWith('/api/console/')
  );
}

function withConsoleHeaders<T extends NextResponse>(res: T): T {
  res.headers.set('X-Robots-Tag', 'noindex, nofollow');
  res.headers.set('Referrer-Policy', 'no-referrer');
  return res;
}

async function consoleGate(request: NextRequest, pathname: string): Promise<NextResponse> {
  if (CONSOLE_PUBLIC_PATHS.has(pathname)) return withConsoleHeaders(NextResponse.next());

  const isApi = pathname.startsWith('/api/console');
  if (!isConsoleConfigured()) {
    if (isApi) {
      return withConsoleHeaders(
        NextResponse.json({ error: 'console_not_configured' }, { status: 503, headers: { 'Cache-Control': 'no-store' } })
      );
    }
    return withConsoleHeaders(
      NextResponse.redirect(new URL('/console/login?error=console_not_configured', request.url), 302)
    );
  }

  const session = await verifyConsoleSessionToken(request.cookies.get(CONSOLE_SESSION_COOKIE)?.value);
  if (!session) {
    if (isApi) {
      return withConsoleHeaders(
        NextResponse.json({ error: 'unauthorized' }, { status: 401, headers: { 'Cache-Control': 'no-store' } })
      );
    }
    const loginUrl = new URL('/console/login', request.url);
    loginUrl.searchParams.set('next', `${request.nextUrl.pathname}${request.nextUrl.search}`);
    return withConsoleHeaders(NextResponse.redirect(loginUrl, 302));
  }
  return withConsoleHeaders(NextResponse.next());
}


/** 사용 중인 관리자 세션을 연장해 응답 쿠키에 싣는다 (슬라이딩 만료). */
async function withRenewedSession(res: NextResponse, session: AdminSession): Promise<NextResponse> {
  const renewed = await renewSessionToken(session);
  if (renewed) {
    res.cookies.set(SESSION_COOKIE, renewed, {
      httpOnly: true,
      // SSO 진입(top-level GET)과 같은 Lax — 비밀번호 로그인(Strict)보다 넓지만 기존 SSO 쿠키와 동일.
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      path: '/',
      maxAge: SESSION_MAX_AGE_SECONDS,
    });
  }
  return res;
}



export async function middleware(request: NextRequest) {
  // www → apex 정규화. 네이버 지도 Web 서비스 URL 등록이 apex 만 허용해서
  // www 도메인에서 인증 실패. 모든 트래픽을 apex 로 영구 이동.
  const host = request.headers.get('host');
  if (host === 'www.zoellife.com') {
    const url = request.nextUrl.clone();
    url.host = 'zoellife.com';
    url.protocol = 'https:';
    return NextResponse.redirect(url, 308);
  }

  const pathname = request.nextUrl.pathname.toLowerCase();

  // 침향 논문 아카이브(/thesis): 비밀번호 한 칸짜리 자체 로그인 화면 + 쿠키.
  // (HTTP Basic Auth 는 브라우저가 아이디 칸을 강제하므로 사용하지 않음 — "아이디 필요 없음")
  // 기존 사이트 로직과 완전히 독립된 추가 블록 — /thesis 외 경로에는 영향 없음.
  if (pathname.startsWith('/thesis')) {
    const THESIS_COOKIE = 'thesis_auth';
    // 하드코딩 기본값 없음 — env 미설정 시 어떤 쿠키도 통과시키지 않는다(fail-closed).
    const THESIS_TOKEN = process.env.THESIS_TOKEN;
    const cookie = request.cookies.get(THESIS_COOKIE)?.value;
    if (THESIS_TOKEN && cookie === THESIS_TOKEN) {
      return NextResponse.next();
    }
    const hasError = request.nextUrl.searchParams.get('e') === '1';
    const loginHtml = `<!doctype html><html lang="ko"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1"><title>Thesis Archive</title>
<style>html,body{height:100%}body{margin:0;display:flex;align-items:center;justify-content:center;
background:#0b0f14;color:#e6edf3;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI","Apple SD Gothic Neo","Noto Sans KR",sans-serif}
.box{background:#1a2129;border:1px solid #2a3441;border-radius:12px;padding:32px 28px;width:340px;text-align:center}
h2{margin:0 0 6px;font-size:18px}p{color:#8b98a5;font-size:13px;margin:0 0 18px}
input{width:100%;padding:11px 12px;background:#0f1620;color:#e6edf3;border:1px solid #2a3441;border-radius:8px;font-size:14px;margin-bottom:10px}
button{width:100%;padding:11px;background:#4493f8;color:#fff;border:0;border-radius:8px;font-size:14px;cursor:pointer;font-weight:600}
.err{color:#f0726a;font-size:12px;min-height:16px;margin-top:8px}</style></head>
<body><div class="box"><h2>🔒 Thesis Archive</h2><p>침향(Agarwood) 논문 아카이브<br>비밀번호를 입력하세요</p>
<form method="post" action="/api/thesis-unlock">
<input type="password" name="password" placeholder="비밀번호" autofocus autocomplete="current-password">
<button type="submit">열기</button>
<div class="err">${hasError ? '비밀번호가 올바르지 않습니다' : ''}</div>
</form></div></body></html>`;
    return new NextResponse(loginHtml, {
      status: 401,
      headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' },
    });
  }

  if (isConsolePath(pathname)) return consoleGate(request, pathname);

  // 외부 위탁업체 업로드 포털(/partner) — 관리자와 완전 분리된 별도 쿠키 인증.
  // 파트너 세션으로는 /admin·/api/admin 접근 불가 (아래 관리자 블록은 관리자
  // 쿠키만 검사), 반대로 관리자 쿠키도 여기서는 무효.
  const isPartnerPage = pathname.startsWith('/partner');
  const isPartnerApi = pathname.startsWith('/api/partner');
  if (isPartnerPage || isPartnerApi) {
    const isPublicPartnerPath =
      pathname === '/partner/login' || pathname.startsWith('/api/partner/auth/');
    if (isPublicPartnerPath) return NextResponse.next();

    const partnerToken = request.cookies.get(PARTNER_COOKIE)?.value;
    const partnerSession = await verifyPartnerToken(partnerToken);
    if (!partnerSession) {
      if (isPartnerApi) {
        return NextResponse.json(
          { success: false, message: '인증이 필요합니다.' },
          { status: 401 }
        );
      }
      return NextResponse.redirect(new URL('/partner/login', request.url));
    }
    return NextResponse.next();
  }

  // ── 전사 AI툴 관리 CRM (/ai-tools) + 유료 서비스 카탈로그 (/ai-services) ──
  // 관리자 세션 공유 게이팅 — 로그인한 사내 관리자만 접근(사내전용).
  // /ai-services 는 public/ 정적 파일이지만 미들웨어가 정적 서빙보다 먼저
  // 실행되므로 여기서 세션을 강제할 수 있다.
  // MCP(/api/ai-tools/mcp)·크론(/api/ai-tools/cron)은 자체 Bearer/CRON_SECRET
  // 인증을 쓰므로 세션 게이트에서 제외한다.
  // /workshop: 콘텐츠 작업실 프록시(next.config rewrites) — 관리자 세션 필수. 정적 자원·API 포함.
  const isAiToolsPage =
    pathname.startsWith('/ai-tools') || pathname.startsWith('/ai-services') || pathname.startsWith('/workshop');
  const isAiToolsApi = pathname.startsWith('/api/ai-tools');
  if (isAiToolsPage || isAiToolsApi) {
    if (pathname.startsWith('/api/ai-tools/mcp') || pathname.startsWith('/api/ai-tools/cron')) {
      return NextResponse.next();
    }
    const aiToken = request.cookies.get(SESSION_COOKIE)?.value;
    const aiSession = await verifySessionToken(aiToken);
    if (!aiSession) {
      if (isAiToolsApi) {
        return NextResponse.json(
          { success: false, message: '인증이 필요합니다.' },
          { status: 401 }
        );
      }
      const loginUrl = new URL('/admin/login', request.url);
      loginUrl.searchParams.set('next', pathname);
      return NextResponse.redirect(loginUrl);
    }
    const aiResponse = NextResponse.next();
    aiResponse.headers.set('x-admin-email', aiSession.email);
    aiResponse.headers.set('x-admin-role', aiSession.role);
    return withRenewedSession(aiResponse, aiSession);
  }

  const isAdminPage = pathname.startsWith('/admin');
  const isAdminApi = pathname.startsWith('/api/admin');

  if (!isAdminPage && !isAdminApi) {
    // SPEC-20261215-ko-admin-gate: 한국어 페이지는 관리자 세션이 있을 때만 보인다.
    // 세션이 없으면 같은 내용의 일본어 페이지(/ja)로 보낸다. 일본어판·API·QR 등은 koGateTarget 이 열어 둔다.
    const koTarget = koGateTarget(pathname);
    if (koTarget && (request.method === 'GET' || request.method === 'HEAD')) {
      const koSession = await verifySessionToken(request.cookies.get(SESSION_COOKIE)?.value);
      if (!koSession) {
        const dest = new URL(koTarget, request.url);
        dest.search = request.nextUrl.search; // keep UTM etc. (QR stickers carry them)
        const res = NextResponse.redirect(dest, 302);
        res.headers.set('Cache-Control', 'no-store');
        return res;
      }
      return withRenewedSession(NextResponse.next(), koSession);
    }
    return NextResponse.next();
  }
  if (isPublicAdminPath(pathname)) return NextResponse.next();

  const token = request.cookies.get(SESSION_COOKIE)?.value;
  const session = await verifySessionToken(token);

  if (!session) {
    if (isAdminApi) {
      return NextResponse.json(
        { success: false, message: '인증이 필요합니다.' },
        { status: 401 }
      );
    }
    const loginUrl = new URL('/admin/login', request.url);
    if (pathname !== '/admin') loginUrl.searchParams.set('next', pathname);
    return NextResponse.redirect(loginUrl);
  }

  const response = NextResponse.next();
  response.headers.set('x-admin-email', session.email);
  response.headers.set('x-admin-role', session.role);
  return withRenewedSession(response, session);
}

export const config = {
  // www→apex 리다이렉트 + 어드민 인증을 모두 처리. 정적 파일·이미지 최적화는 제외.
  matcher: ['/((?!_next/static|_next/image|favicon.ico|images/|uploads/).*)'],
};
