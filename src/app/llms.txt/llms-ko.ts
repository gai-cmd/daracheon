// 한국어판 llms.txt · llms-full.txt 공용 값 — 회사·브랜드 이름, 주제 허브, 페이지 목록.
// 법인과 브랜드를 나눠 적는다: 법인은 조엘라이프 주식회사, 대라천은 브랜드다
// (src/app/layout.tsx Organization·Brand 노드와 같은 기준). 관리자 화면의 회사 이름 값은
// 브랜드명이 들어 있을 수 있어 법인명 자리에 쓰지 않는다.
import { AGARWOOD_BENEFITS } from '@/content/topics/agarwood-benefits';
import { AGARWOOD_HWAN } from '@/content/topics/agarwood-hwan';
import { AGARWOOD_OIL } from '@/content/topics/agarwood-oil';
import { AGARWOOD_TEA } from '@/content/topics/agarwood-tea';
import { VIETNAM_AGARWOOD } from '@/content/topics/vietnam-agarwood';

export const KO_LEGAL_NAME = '조엘라이프 주식회사 (ZOEL LIFE Co., Ltd.)';
export const KO_BRAND_NAME = "대라천 ZOEL LIFE (大羅天 · 대라천 '참'침향)";
export const KO_TAX_ID = '749-86-03668';

export const KO_TOPIC_HUBS = [VIETNAM_AGARWOOD, AGARWOOD_OIL, AGARWOOD_BENEFITS, AGARWOOD_HWAN, AGARWOOD_TEA];

/** 주요 페이지 — 경로가 겹치지 않게 한 번씩만 적는다. */
export const KO_PAGES: Array<{ label: string; path: string }> = [
  { label: '홈', path: '' },
  { label: '침향 이야기 (정의·문헌·논문)', path: '/about-agarwood' },
  { label: '브랜드 스토리', path: '/brand-story' },
  { label: '제품 소개', path: '/products' },
  { label: '제품상세·복용 가이드', path: '/guide' },
  { label: '검증 공정·미디어 갤러리', path: '/media' },
  { label: '고객 후기', path: '/reviews' },
  { label: '홈쇼핑 편성', path: '/home-shopping' },
  { label: '블로그', path: '/blog' },
  { label: '회사소개', path: '/company' },
  { label: '고객 지원·FAQ', path: '/company#contact' },
];
