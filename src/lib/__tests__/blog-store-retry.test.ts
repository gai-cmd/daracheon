import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { readPublishedPostListSafe } from '@/lib/blog/store';

// A dropped Neon connection (CONNECT_TIMEOUT, ECONNRESET) on a public read is retried once on a fresh
// connection; other errors are not. The client fails a connect after 10 s instead of the library's 30 s.
const h = vi.hoisted(() => ({
  calls: 0,
  options: [] as Record<string, unknown>[],
  impl: { current: async (): Promise<unknown[]> => [] },
}));

vi.mock('@/lib/db', () => ({ readDataSafe: vi.fn(), readDataUncached: vi.fn(), readDataForWrite: vi.fn(), writeDataMerged: vi.fn() }));
vi.mock('next/cache', () => ({ unstable_cache: <T extends (...args: never[]) => unknown>(fn: T) => fn }));
vi.mock('postgres', () => ({
  default: (_url: string, options: Record<string, unknown>) => {
    h.options.push(options);
    const tag = () => { h.calls += 1; return h.impl.current(); };
    (tag as unknown as { end: () => Promise<void> }).end = async () => {};
    return tag;
  },
}));

const row = { id: 'p', slug: 'p', title: 't', excerpt: '', cover_image: null, category_id: 'c', tags: [], author: '', status: 'published',
  published_at: new Date('2026-12-01'), created_at: new Date('2026-12-01'), updated_at: new Date('2026-12-01'), reading_time: 1, seo: null, reviewed: true, view_count: 0 };
const connErr = (code: string) => Object.assign(new Error(`write ${code}`), { code });

beforeEach(() => {
  h.calls = 0; h.options.length = 0;
  globalThis.__blog_sql = undefined;
  process.env.DATABASE_URL = 'postgres://u:p@db.example/neondb';
  vi.spyOn(console, 'error').mockImplementation(() => {});
  vi.spyOn(console, 'warn').mockImplementation(() => {});
});
afterEach(() => { delete process.env.DATABASE_URL; vi.restoreAllMocks(); });

describe('blog store: connection failures', () => {
  it('sets a 10 s connect timeout', async () => {
    h.impl.current = async () => [row];
    await readPublishedPostListSafe();
    expect(h.options[0]?.connect_timeout).toBe(10);
  });

  it('retries once after CONNECT_TIMEOUT and returns the rows', async () => {
    let n = 0;
    h.impl.current = async () => { n += 1; if (n === 1) throw connErr('CONNECT_TIMEOUT'); return [row]; };
    const list = await readPublishedPostListSafe();
    expect(console.error).not.toHaveBeenCalled();
    expect(list.map((p) => p.slug)).toEqual(['p']);
    expect(h.calls).toBe(2);
  });

  it('does not retry an error that is not a connection failure', async () => {
    h.impl.current = async () => { throw Object.assign(new Error('syntax error'), { code: '42601' }); };
    expect(await readPublishedPostListSafe()).toEqual([]);
    expect(h.calls).toBe(1);
  });
});
