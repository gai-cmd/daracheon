import Link from 'next/link';
import { SMARTSTORE_PRODUCT_URL } from '@/data/store';
import FooterJa from './ja/FooterJa';
import FooterLangGate from './ja/FooterLangGate';
import styles from './Footer.module.css';

interface CompanyInfo {
  name: string;
  ceo: string;
  businessReg: string;
  mailOrderReg?: string;
  importBizReg?: string;
  privacyOfficer?: string;
  address: string;
  phone: string;
  email: string;
  brandDesc?: string;
}

interface Props {
  socialLinks?: Array<{ label: string; url: string }>;
  company: CompanyInfo;
}

const DEFAULT_BRAND_DESC =
  "조엘라이프의 대라천 '참'침향은 베트남 직영 농장 기반의 침향 전문기업에서 생산됩니다. 원산지부터 제품까지 전 과정을 자체 운영하며, 식약처 고시 '대한민국약전외한약(생약)규격집'과 식약처 '식품공전'에 등록된 공식 침향만을 다룹니다.";

export default function Footer({ socialLinks = [], company }: Props) {
  const activeSocial = socialLinks.filter((s) => s.url.trim() !== '');
  const brandDesc = company.brandDesc?.trim() || DEFAULT_BRAND_DESC;

  // 값이 비어있는 항목은 라벨까지 통째로 숨김.
  // 구분자는 실제로 노출되는 항목 사이에만 자동 삽입.
  const contactCombined = [
    company.phone && `전화: ${company.phone}`,
    company.email && `이메일: ${company.email}`,
  ]
    .filter(Boolean)
    .join(' | ');
  const infoItems = [
    { key: 'ceo', label: '대표', value: company.ceo },
    { key: 'businessReg', label: '사업자등록번호', value: company.businessReg },
    { key: 'mailOrderReg', label: '통신판매업신고번호', value: company.mailOrderReg },
    { key: 'importBizReg', label: '수입・판매업 영업등록증', value: company.importBizReg },
    { key: 'privacyOfficer', label: '개인정보보호책임자', value: company.privacyOfficer },
    { key: 'address', label: '주소', value: company.address },
    { key: 'contact', label: '', value: contactCombined, raw: true },
  ].filter((item) => item.value && item.value.trim() !== '');

  // 일본어판(/ja)에서는 FooterLangGate 가 일본어 푸터로 바꿔 낸다. 한국어 마크업은 그대로다.
  return (
    <FooterLangGate ja={<FooterJa socialLinks={socialLinks} company={company} />}>
    <footer className={styles.footer}>
      <div className={styles.inner}>
        {/* Brand */}
        <div className={styles.brandBlock}>
          <Link href="/" className={styles.brandLogoLink}>
            <img
              src="/images/logo-brand.png"
              alt="조엘라이프 ZOEL LIFE"
              className={styles.brandLogoImg}
            />
            <span className={styles.brandLogoText}>
              <span className={styles.brandLogoKr}>조엘라이프(주)</span>
              <span className={styles.brandLogoEn}>ZOEL LIFE</span>
            </span>
          </Link>
          <p className={styles.brandDesc}>{brandDesc}</p>
          {/* 사이트 하단 CTA — 구매(네이버 스마트스토어 제품 페이지 직행)와 문의하기.
              (2026-08-13: 헤더 문의하기가 구매하기로 바뀌면서 문의 진입점이
              푸터로 이동. 스토어 버튼은 네이버 브랜드 그린 고정.) */}
          <div className={styles.ctaRow}>
            <a
              href={SMARTSTORE_PRODUCT_URL}
              target="_blank"
              rel="noopener noreferrer"
              className={styles.naverCta}
            >
              네이버 스마트스토어
            </a>
            <Link href="/company#contact" className={styles.contactCta}>
              <span aria-hidden>✉</span>
              <span>문의하기</span>
            </Link>
          </div>
          {activeSocial.length > 0 && (
            <div className={styles.social}>
              {activeSocial.map((s) => (
                <a key={s.label} href={s.url} target="_blank" rel="noopener noreferrer">
                  {s.label}
                </a>
              ))}
            </div>
          )}
        </div>

        {/* Company Info — 값이 빈 항목은 라벨까지 표시되지 않음 */}
        {infoItems.length > 0 && (
          <div className={styles.companyInfo}>
            <p className={styles.companyInfoRow}>
              {infoItems.map((item, i) => (
                <span key={item.key} style={{ display: 'contents' }}>
                  {i > 0 && (
                    <span className={styles.infoSep} aria-hidden>·</span>
                  )}
                  <span className={styles.infoBlock}>
                    {item.raw ? item.value : `${item.label}: ${item.value}`}
                  </span>
                </span>
              ))}
            </p>
          </div>
        )}

        <div className={styles.bottom}>
          <span>© 2026 ZOEL LIFE Co., Ltd. All rights reserved.</span>
          <div className={styles.bottomLinks}>
            {/* 주제 허브 — 모든 페이지에서 핵심 검색어 페이지로 가는 내부 링크 */}
            <Link href="/about-agarwood">침향이란</Link>
            <Link href="/vietnam-agarwood">베트남 침향</Link>
            <Link href="/agarwood-oil">침향 오일</Link>
            <Link href="/agarwood-benefits">침향 효능</Link>
            <Link href="/agarwood-hwan">침향환</Link>
            <Link href="/agarwood-tea">침향차</Link>
            <Link href="/blog">블로그</Link>
            <Link href="/privacy">개인정보처리방침</Link>
            <Link href="/terms">이용약관</Link>
            <Link href="/image-license">이미지 이용 안내</Link>
            {/* 관리자(/admin)·논문 아카이브(/thesis) 링크는 공개 메뉴에서 제거 — 직접 주소로만 접근 (2026-10-06 점검). */}
          </div>
        </div>
      </div>
    </footer>
    </FooterLangGate>
  );
}
