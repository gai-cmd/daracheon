import { describe, it, expect, beforeAll } from 'vitest';
import { createSessionToken, verifySessionToken, renewSessionToken, SESSION_MAX_AGE_SECONDS } from '@/lib/auth';

// 슬라이딩 세션: 쓰고 있는 관리자는 로그인 7일 후에도 끊기지 않아야 한다
// (2026-12-01 블로그 발행 중 세션 만료 사고).
beforeAll(() => {
  process.env.ADMIN_SESSION_SECRET = 'test-secret-at-least-32-bytes-long-abcdef';
});

const DAY = 24 * 3600_000;

describe('renewSessionToken', () => {
  it('does not renew a session issued less than a day ago', async () => {
    const s = (await verifySessionToken(await createSessionToken({ email: 'a@b.com', role: 'editor' })))!;
    expect(await renewSessionToken(s, s.issuedAt + DAY - 1)).toBeNull();
  });

  it('renews a session older than a day with a fresh full window', async () => {
    const s = (await verifySessionToken(await createSessionToken({ email: 'a@b.com', role: 'admin', name: '가' })))!;
    const now = s.issuedAt + 6 * DAY;
    const token = await renewSessionToken(s, now);
    expect(token).not.toBeNull();
    const next = (await verifySessionToken(token))!;
    expect(next.email).toBe('a@b.com');
    expect(next.role).toBe('admin');
    expect(next.name).toBe('가');
    expect(next.expiresAt).toBe(now + SESSION_MAX_AGE_SECONDS * 1000);
  });
});
