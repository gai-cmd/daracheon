import { describe, expect, it } from 'vitest';
import { buildDailyReportMessage } from '@/lib/daily-report';

// Telegram's HTML parse mode accepts only these tags; anything else makes sendMessage fail with
// "can't parse entities" (the daily report was lost on 2026-12-16..18 over a bare <span>).
const TELEGRAM_TAGS = new Set(['b', 'strong', 'i', 'em', 'u', 'ins', 's', 'strike', 'del', 'a', 'code', 'pre', 'blockquote', 'tg-spoiler', 'tg-emoji']);

const totals = { activeUsers: 10, newUsers: 5, sessions: 12, screenPageViews: 30, averageSessionDuration: 65, bounceRate: 0.4 };

describe('daily report message for Telegram', () => {
  it('uses only tags Telegram accepts', () => {
    const msg = buildDailyReportMessage({
      yesterday: totals,
      dayBefore: totals,
      topPages: [{ pagePath: '/blog/a', pageTitle: 'A <글>', views: 7 }],
      topSources: [{ source: 'google', medium: 'organic', sessions: 4 }, { source: '(direct)', medium: '(none)', sessions: 3 }],
      devices: [{ category: 'mobile', sessions: 9 }],
      dateLabel: '20261217',
    });
    const tags = [...msg.matchAll(/<\/?([a-zA-Z][\w-]*)/g)].map((m) => m[1].toLowerCase());
    expect(tags.filter((t) => !TELEGRAM_TAGS.has(t))).toEqual([]);
    expect(msg).toContain('google');
    expect(msg).toContain('organic');
  });
});
