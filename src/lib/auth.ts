const MAX_AGE_DAYS = Number(process.env.ADMIN_SESSION_MAX_AGE_DAYS ?? '7');

function getSecret(): string {
  const raw = process.env.ADMIN_SESSION_SECRET;
  if (raw) return raw;
  // Runtime check only: builds (next build / page-data collection) may not have env loaded.
  // Deployed runtime (Vercel) sets VERCEL=1; reject there if secret is missing.
  if (process.env.VERCEL || process.env.ADMIN_SESSION_ENFORCE_SECRET === '1') {
    throw new Error(
      'ADMIN_SESSION_SECRET 환경변수가 설정되지 않았습니다. 프로덕션에서는 반드시 32바이트 이상의 안전한 값을 지정해야 합니다.'
    );
  }
  return 'dev-only-insecure-secret-do-not-use-in-production';
}

export const SESSION_COOKIE = 'daracheon_admin_session';
export const SESSION_MAX_AGE_SECONDS = MAX_AGE_DAYS * 24 * 60 * 60;

export interface AdminSession {
  email: string;
  role: 'super_admin' | 'admin' | 'editor';
  /** 구글 SSO 프로필 이름 (워크스페이스 한글 이름). 비밀번호 로그인·구세션엔 없음. */
  name?: string;
  issuedAt: number;
  expiresAt: number;
}

const SESSION_ROLES: readonly AdminSession['role'][] = ['super_admin', 'admin', 'editor'];

function bytesToBase64Url(bytes: Uint8Array): string {
  let bin = '';
  for (let i = 0; i < bytes.byteLength; i++) {
    bin += String.fromCharCode(bytes[i]);
  }
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function stringToBase64Url(str: string): string {
  return bytesToBase64Url(new TextEncoder().encode(str));
}

function base64UrlToString(b64url: string): string {
  const pad = b64url.length % 4;
  const padded = b64url + (pad ? '='.repeat(4 - pad) : '');
  const bin = atob(padded.replace(/-/g, '+').replace(/_/g, '/'));
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new TextDecoder().decode(bytes);
}

async function hmacSign(payload: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(getSecret()),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const signature = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(payload));
  return bytesToBase64Url(new Uint8Array(signature));
}

function constantTimeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

export async function createSessionToken(
  session: Omit<AdminSession, 'issuedAt' | 'expiresAt'>
): Promise<string> {
  const now = Date.now();
  const body: AdminSession = {
    ...session,
    issuedAt: now,
    expiresAt: now + SESSION_MAX_AGE_SECONDS * 1000,
  };
  const payload = stringToBase64Url(JSON.stringify(body));
  const signature = await hmacSign(payload);
  return `${payload}.${signature}`;
}

const RENEW_AFTER_MS = 24 * 60 * 60 * 1000;

/**
 * 슬라이딩 세션: 발급 후 하루가 지난 유효 세션이면 만료를 지금부터 다시 MAX_AGE 로
 * 늘린 새 토큰을 돌려준다(아니면 null). 쓰는 동안엔 끊기지 않고, MAX_AGE 동안
 * 아예 안 쓰면 만료된다 — 2026-12-01 블로그 발행 중 7일 고정 만료로 끊긴 사고 대응.
 */
export async function renewSessionToken(
  session: AdminSession,
  now: number = Date.now()
): Promise<string | null> {
  if (now - session.issuedAt < RENEW_AFTER_MS) return null;
  const body: AdminSession = {
    email: session.email,
    role: session.role,
    ...(session.name ? { name: session.name } : {}),
    issuedAt: now,
    expiresAt: now + SESSION_MAX_AGE_SECONDS * 1000,
  };
  const payload = stringToBase64Url(JSON.stringify(body));
  const signature = await hmacSign(payload);
  return `${payload}.${signature}`;
}

export async function verifySessionToken(
  token: string | undefined | null
): Promise<AdminSession | null> {
  if (!token) return null;
  const [payload, signature] = token.split('.');
  if (!payload || !signature) return null;
  const expected = await hmacSign(payload);
  if (!constantTimeEqual(expected, signature)) return null;
  try {
    const decoded = JSON.parse(base64UrlToString(payload)) as Partial<AdminSession> | null;
    // Accept only the shape createSessionToken mints. Other tokens use the same wire format and
    // HMAC (the workshop handoff token carries role "member" and `exp`, no `expiresAt`), so if one
    // of their secrets ever equals ADMIN_SESSION_SECRET they would pass the signature check here;
    // the role allow-list and a numeric expiry (an undefined one never compares as expired) stop
    // them from being read as an admin session.
    if (!decoded || typeof decoded.expiresAt !== 'number') return null;
    if (!SESSION_ROLES.includes(decoded.role as AdminSession['role'])) return null;
    if (decoded.expiresAt < Date.now()) return null;
    return decoded as AdminSession;
  } catch {
    return null;
  }
}
