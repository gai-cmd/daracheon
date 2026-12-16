'use client';

import { useEffect } from 'react';
import { CLICK_STAT_STYLE, clickLabel, loadClicks } from '@/components/analytics/ClickStat';
import { normTrackId } from '@/components/analytics/ClickTracker';

/**
 * SPEC-20261216-thumb-clicks: images inside an HTML body (dangerouslySetInnerHTML) cannot carry
 * JSX attributes, so this tags them after mount as `${prefix}:${n}` (1-based, in page order)
 * for the click tracker, and for admins adds the click line under each image.
 */

/** Tag every image under `root` and return the ids, in order. Images already tagged keep their id. */
export function tagBodyImages(root: Element, prefix: string): string[] {
  return Array.from(root.querySelectorAll('img')).map((img, i) => {
    const existing = img.getAttribute('data-track-id');
    if (existing) return existing;
    const id = `${prefix}:${i + 1}`;
    img.setAttribute('data-track-id', id);
    return id;
  });
}

export default function BodyImageClicks({ prefix }: { prefix: string }) {
  useEffect(() => {
    const root = document.querySelector(`[data-track-body="${CSS.escape(prefix)}"]`);
    if (!root) return;
    tagBodyImages(root, prefix);
    let live = true;
    const added: HTMLElement[] = [];
    loadClicks().then((map) => {
      if (!live || !map) return;
      for (const img of Array.from(root.querySelectorAll<HTMLImageElement>('img[data-track-id]'))) {
        const id = img.getAttribute('data-track-id')!;
        const m = map[normTrackId(id)] ?? { c30: 0, cAll: 0 };
        const line = document.createElement('span');
        line.setAttribute('data-click-stat', id);
        Object.assign(line.style, CLICK_STAT_STYLE, { marginTop: '4px', fontSize: '11px' });
        line.textContent = clickLabel(id, m);
        img.insertAdjacentElement('afterend', line);
        added.push(line);
      }
    });
    return () => {
      live = false;
      for (const el of added) el.remove();
    };
  }, [prefix]);
  return null;
}
