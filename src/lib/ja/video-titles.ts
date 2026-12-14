// 일본어판(/ja) 유튜브 영상 제목.
// 유튜브 동기화 저장소의 제목은 한국어이므로, 영상 id 별 일본어 제목(src/content/ja/youtube-titles.json)으로 바꿔 보여 준다.
// 번역이 없는 새 영상은 한국어를 노출하지 않고 기본 문구를 쓴다.
import titles from '@/content/ja/youtube-titles.json';

const JA_TITLES: Record<string, string> = titles;

export const JA_VIDEO_TITLE_FALLBACK = '大羅天公式動画';

export function jaVideoTitle(id: string, fallback: string = JA_VIDEO_TITLE_FALLBACK): string {
  return JA_TITLES[id] ?? fallback;
}

/** 영상 목록의 title 을 일본어로 바꾼 사본을 돌려준다 (원본 배열은 건드리지 않음). */
export function withJaVideoTitles<T extends { id: string; title: string }>(videos: T[]): T[] {
  return videos.map((v) => ({ ...v, title: jaVideoTitle(v.id) }));
}
