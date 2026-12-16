'use client';

import { useEffect } from 'react';

/**
 * SPEC-20261216-thumb-clicks: send GA4 `select_content` when a visitor clicks an element
 * marked `data-track-id`, or when a video inside one starts playing. Pages that do not
 * change the URL (inline clips, the YouTube modal) become countable this way.
 */

// @cc:careful Keep in step with CLICK_EVENT_NAME / CLICK_CONTENT_TYPE in src/lib/ga4.ts (server-only module).
const EVENT = 'select_content';
const CONTENT_TYPE = 'thumb';

type Gtag = (command: 'event', name: string, params: Record<string, string>) => void;

/** GA4 keeps at most 100 characters of a parameter value. */
export const MAX_TRACK_ID = 100;

/**
 * Fit an id into GA4's limit. Long ids (e.g. media items keyed by a file URL) keep their
 * start (language and surface) and their end (the file name), which is what tells them apart.
 */
export function normTrackId(id: string): string {
  if (id.length <= MAX_TRACK_ID) return id;
  return `${id.slice(0, 40)}~${id.slice(id.length - (MAX_TRACK_ID - 41))}`;
}

export function trackId(target: EventTarget | null): string | null {
  const el = target instanceof Element ? target.closest('[data-track-id]') : null;
  const id = el?.getAttribute('data-track-id');
  return id ? id : null;
}

export function sendClick(id: string): void {
  const gtag = (globalThis as { gtag?: Gtag }).gtag;
  if (typeof gtag !== 'function') return;
  gtag('event', EVENT, { content_type: CONTENT_TYPE, content_id: normTrackId(id) });
}

export default function ClickTracker() {
  useEffect(() => {
    const onClick = (e: Event) => {
      const id = trackId(e.target);
      if (id) sendClick(id);
    };
    // Videos marked on the <video> itself count a play (controls, chapter seek, autoplay).
    const onPlay = (e: Event) => {
      const t = e.target;
      if (t instanceof HTMLVideoElement && t.hasAttribute('data-track-id')) {
        const id = t.getAttribute('data-track-id');
        if (id) sendClick(id);
      }
    };
    document.addEventListener('click', onClick, true);
    document.addEventListener('play', onPlay, true);
    return () => {
      document.removeEventListener('click', onClick, true);
      document.removeEventListener('play', onPlay, true);
    };
  }, []);
  return null;
}
