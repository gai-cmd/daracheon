'use client';

import { useEffect } from 'react';

// 루트 레이아웃은 <html lang="ko"> 로 고정돼 있으므로, /ja 아래에서는 클라이언트에서 lang 을 바꾼다.
export default function HtmlLang({ lang }: { lang: string }) {
  useEffect(() => {
    const el = document.documentElement;
    const prev = el.lang;
    el.lang = lang;
    return () => {
      el.lang = prev;
    };
  }, [lang]);
  return null;
}
