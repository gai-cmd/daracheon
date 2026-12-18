import { describe, expect, it } from 'vitest';
import { demoteBodyH1, fillAltFromCaptions, normalizeArticleStructure } from './article-structure';

describe('demoteBodyH1', () => {
  it('turns body h1 into h2 and keeps attributes', () => {
    expect(demoteBodyH1('<h1 id="a" class="x"><span>제목</span></h1><p>본문</p>')).toBe(
      '<h2 id="a" class="x"><span>제목</span></h2><p>본문</p>',
    );
  });
  it('leaves h2 and other tags alone', () => {
    const html = '<h2>小見出し</h2><header>x</header><h10>?</h10>';
    expect(demoteBodyH1(html)).toBe(html);
  });
});

describe('fillAltFromCaptions', () => {
  it('fills an empty alt from the figure caption', () => {
    const html =
      '<figure class="image"><img src="/a.png" alt="" /><figcaption>よく似た3つの<em>木</em>&hellip;</figcaption></figure>';
    expect(fillAltFromCaptions(html)).toContain('alt="よく似た3つの木…"');
  });
  it('adds alt when the attribute is missing', () => {
    const out = fillAltFromCaptions('<figure><img src="/b.png"><figcaption>침향 "원목"</figcaption></figure>');
    expect(out).toContain('alt="침향 &quot;원목&quot;"');
  });
  it('keeps an alt that is already written', () => {
    const html = '<figure><img src="/c.png" alt="기존 설명"><figcaption>사진설명</figcaption></figure>';
    expect(fillAltFromCaptions(html)).toBe(html);
  });
  it('does not invent an alt without a caption', () => {
    const html = '<figure><img src="/d.png" alt=""></figure><p><img src="/e.png" alt=""></p>';
    expect(fillAltFromCaptions(html)).toBe(html);
  });
});

describe('normalizeArticleStructure', () => {
  it('handles empty input', () => {
    expect(normalizeArticleStructure('')).toBe('');
  });
});
