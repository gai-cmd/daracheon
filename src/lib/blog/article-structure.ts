import { listBodyImages, setBodyImageAlt } from '@/lib/blog/image-alt';

/**
 * 공개 렌더 직전에 본문 HTML 의 문서 구조를 검색·AI 인용에 맞게 다듬는다. 저장된 본문은 그대로다.
 *
 * 1. 본문 안의 <h1> → <h2>. 글 제목이 이미 페이지의 단 하나의 h1 이다. 네이버 블로그에서 옮겨 온
 *    글처럼 본문에 h1 이 섞이면 한 페이지에 h1 이 두 개가 된다.
 * 2. alt 가 비었거나 없는 본문 사진에, 같은 <figure> 의 사진설명(<figcaption>) 글을 alt 로 넣는다.
 *    사진설명이 없는 사진은 그대로 둔다 — 지어낸 alt 는 넣지 않는다.
 */
export function normalizeArticleStructure(html: string): string {
  if (!html) return html;
  return fillAltFromCaptions(demoteBodyH1(html));
}

export function demoteBodyH1(html: string): string {
  return html.replace(/<h1(?=[\s>])/gi, '<h2').replace(/<\/h1\s*>/gi, '</h2>');
}

const FIGURE = /<figure\b[^>]*>[\s\S]*?<\/figure>/gi;
const FIGCAPTION = /<figcaption\b[^>]*>([\s\S]*?)<\/figcaption>/i;

function captionText(inner: string): string {
  return inner
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&hellip;/g, '…')
    .replace(/&middot;/g, '·')
    .replace(/&[a-z]+;/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function fillAltFromCaptions(html: string): string {
  return html.replace(FIGURE, (figure) => {
    const cap = FIGCAPTION.exec(figure);
    if (!cap) return figure;
    const text = captionText(cap[1]);
    if (!text) return figure;
    let out = figure;
    for (const img of listBodyImages(figure)) {
      if (img.alt === null || img.alt.trim() === '') out = setBodyImageAlt(out, img.index, text);
    }
    return out;
  });
}
