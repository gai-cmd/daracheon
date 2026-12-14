import Link from 'next/link';
import { SMARTSTORE_PRODUCT_URL } from '@/data/store';
import { jaHref } from '@/lib/ja/href';
import jaCompany from '@/content/ja/company.json';
import { isTranslated } from './ja-labels';
import styles from '../Footer.module.css';

/**
 * 일본어판(/ja) 푸터. 원본 Footer 와 같은 마크업·CSS 를 쓰고 문구만 일본어로 바꾼다.
 * 회사 정보는 번역 JSON(src/content/ja/company.json)을 우선하고, 비어 있으면 운영 값(company prop)을 쓴다.
 * 사업자번호·전화·이메일처럼 번역 대상이 아닌 값은 운영 값이 기준이다.
 */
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

type JaCompany = Partial<Record<'ceo' | 'privacyOfficer' | 'address' | 'mailOrderReg' | 'importBizReg' | 'brandDesc' | 'description', string>>;

const DEFAULT_BRAND_DESC_JA =
  'ZOEL LIFEの大羅天「眞」沈香は、ベトナムの直営農場を基盤とする沈香専門企業が生産しています。産地での栽培から製品化までの全工程を自社で一貫して手がけ、韓国食品医薬品安全処（MFDS）告示の『大韓民国薬典外韓薬（生薬）規格集』と『食品公典』に記載されている学名の沈香のみを取り扱っています。';

function pick(ja: string | undefined, live: string | undefined): string {
  return (ja ?? '').trim() || (live ?? '').trim();
}

export default function FooterJa({ socialLinks = [], company }: Props) {
  const ja = jaCompany as JaCompany;
  const activeSocial = socialLinks.filter((s) => s.url.trim() !== '');
  // 소개 문단은 번역이 끝난 값만 쓴다(한글이 남아 있으면 일본어 기본 문구).
  const brandDesc = [ja.brandDesc, ja.description].find(isTranslated) ?? DEFAULT_BRAND_DESC_JA;

  const contactCombined = [company.phone && `電話：${company.phone}`, company.email && `メール：${company.email}`]
    .filter(Boolean)
    .join(' | ');
  const infoItems = [
    { key: 'ceo', label: '代表者', value: pick(ja.ceo, company.ceo) },
    { key: 'businessReg', label: '事業者登録番号', value: company.businessReg },
    { key: 'mailOrderReg', label: '通信販売業申告番号', value: pick(ja.mailOrderReg, company.mailOrderReg) },
    { key: 'importBizReg', label: '輸入・販売業 営業登録証', value: pick(ja.importBizReg, company.importBizReg) },
    { key: 'privacyOfficer', label: '個人情報保護責任者', value: pick(ja.privacyOfficer, company.privacyOfficer) },
    { key: 'address', label: '所在地', value: pick(ja.address, company.address) },
    { key: 'contact', label: '', value: contactCombined, raw: true },
  ].filter((item) => item.value && item.value.trim() !== '');

  return (
    <footer className={styles.footer}>
      <div className={styles.inner}>
        <div className={styles.brandBlock}>
          <Link href="/ja" className={styles.brandLogoLink}>
            <img src="/images/logo-brand.png" alt="ZOEL LIFE（株式会社 ZOEL LIFE）" className={styles.brandLogoImg} />
            <span className={styles.brandLogoText}>
              <span className={styles.brandLogoKr}>株式会社 ZOEL LIFE</span>
              <span className={styles.brandLogoEn}>ZOEL LIFE</span>
            </span>
          </Link>
          <p className={styles.brandDesc}>{brandDesc}</p>
          <div className={styles.ctaRow}>
            <a href={SMARTSTORE_PRODUCT_URL} target="_blank" rel="noopener noreferrer" className={styles.naverCta}>
              NAVERスマートストア
            </a>
            <Link href={jaHref('/company#contact')} className={styles.contactCta}>
              <span aria-hidden>✉</span>
              <span>お問い合わせ</span>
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

        {infoItems.length > 0 && (
          <div className={styles.companyInfo}>
            <p className={styles.companyInfoRow}>
              {infoItems.map((item, i) => (
                <span key={item.key} style={{ display: 'contents' }}>
                  {i > 0 && (
                    <span className={styles.infoSep} aria-hidden>・</span>
                  )}
                  <span className={styles.infoBlock}>
                    {item.raw ? item.value : `${item.label}：${item.value}`}
                  </span>
                </span>
              ))}
            </p>
          </div>
        )}

        <div className={styles.bottom}>
          <span>© 2026 ZOEL LIFE Co., Ltd. All rights reserved.</span>
          <div className={styles.bottomLinks}>
            <Link href={jaHref('/about-agarwood')}>沈香とは</Link>
            <Link href={jaHref('/vietnam-agarwood')}>ベトナム沈香</Link>
            <Link href={jaHref('/agarwood-oil')}>沈香オイル</Link>
            <Link href={jaHref('/agarwood-benefits')}>沈香の効能</Link>
            <Link href={jaHref('/agarwood-hwan')}>沈香丸</Link>
            <Link href={jaHref('/agarwood-tea')}>沈香茶</Link>
            <Link href={jaHref('/blog')}>ブログ</Link>
            <Link href={jaHref('/privacy')}>プライバシーポリシー</Link>
            <Link href={jaHref('/terms')}>利用規約</Link>
            <Link href={jaHref('/image-license')}>画像のご利用について</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
