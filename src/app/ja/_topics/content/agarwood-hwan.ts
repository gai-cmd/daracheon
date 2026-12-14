import type { TopicHubContent } from '@/components/seo/TopicHub';

/* 근거: 이 파일의 사실 문장은 모두 아래 출처에서 가져와 다시 썼다 (2026-10-24 확인, 운영 제품 페이지와 시드 데이터 일치 확인).
 * 일본어판: src/content/topics/agarwood-hwan.ts 를 src/content/ja/GLOSSARY.md 기준으로 옮겼다 (사실·수치·링크 동일).
 *
 * [제품 분류]
 *  - data/db/productCategories.json:13-14 — 카테고리 id '환' = 라벨 '침향환' (침향단·기보단이 이 분류)
 *  - data/db/products.json:97·100, 129·132 — 침향단(agarwood-chimhyangdan)·기보단(agarwood-gibodan) category '환'
 *
 * [침향단] data/db/products.json (= https://zoellife.com/products/agarwood-chimhyangdan)
 *  - :106 노니엑기스·북방감초·인삼·칵깐(녹용)·콜라겐·표고에 25년산 침향분말 10%를 더한 전통 방식의 환제(丸劑), 일반식품
 *  - :109 성분 / :110 보관 / :111 복용법 1일 1회 1회 1단 식후 천천히 씹어 / :112 주의(12세 미만·임신부·수유부·성분 과민증 사용 금지)
 *  - :113 소비기한 3년 / :114 1단 5g, 1박스 15단, 중량 75g / :115 일반식품, Organic·HACCP·OCOP 인증 / :105 대표 이미지(Blob)
 *
 * [기보단] data/db/products.json (= https://zoellife.com/products/agarwood-gibodan)
 *  - :138 25년산 침향 중심, 동충하초·제비집 등 배합한 복합환
 *    (같은 줄의 이름 풀이 "기(氣)를 보하는…"와 증상 완화·체력·집중력 문구는 효능 암시라 옮기지 않았다)
 *  - :141 성분 / :142 보관 / :143 사용법 1일 1회 1회 1포 식후 충분한 물과 함께 / :144 소비기한 3년 / :145 1박스 3병 60포
 *  - :146 일반식품, Organic·HACCP·OCOP 인증
 *
 * [학명]
 *  - https://zoellife.com/about-agarwood Chapter VI — 생규 379p AAR 수간목 정의, 식품공전 AAR + A. malaccensis Lam.,
 *    한약재 관능검사 해설서 708p AAR(인도네시아는 두 품종을 동일종으로 간주해 CITES 수출 허가 — 참고사항), 원색 한약재감별도감(2009) AAR
 *  - https://zoellife.com/blog/mfds-defines-agarwood-as-aquilaria-agallocha — 온라인 판매 침향 대부분 인도네시아산·말라센시스 기록,
 *    식품공전은 식용 원료 목록일 뿐 침향 정의 문서는 아갈로차만 제시, 분류학상 같은 종으로 보는 견해 병기
 *  - https://zoellife.com/blog/real-agarwood-3-criteria — 국제 분류학에서 A. agallocha Roxb.는 A. malaccensis 의 이명으로 정리
 *  - https://zoellife.com/blog/agarwood-resin-content-determines-quality — DNA 종식별 DowGene DA-260507-1(2026-05-14) 100% 일치
 *
 * [원료·증빙]
 *  - /blog/agarwood-resin-content-determines-quality — 원목을 쪼개 수지 침착 부위만 골라 등급별 분류, 선별 원재료가 침향단 등 제품군의 출발점
 *  - https://zoellife.com/blog/3-questions-before-buying-agarwood — 학명·산지·증빙 3가지 질문, 100% 베트남산, 5개 지역 직영 농장
 *  - https://zoellife.com/about-agarwood 'Documents · 증명 서류' — 원산지 증명서·CITES 인증서·정식 수입 증빙·유기농 인증서·
 *    유전자 검사·성분검사서·FDA 식품시설 등록·HACCP·GMP
 *
 * [전통 문헌] 제품을 함께 싣는 페이지라 문헌의 작용 서술('약재'·기를 통하게 함 등)은 옮기지 않았다(2026-10-24 검토 반영).
 *
 * [주의·고지]
 *  - data/db/faq.json:47 — 침향단·침향선향 등 일부 제품 12세 미만·임산부·수유부 권장 안 함
 *  - /blog/3-questions-before-buying-agarwood 고지문 — 개인차, 건강 상태에 따라 전문가 상담
 *  - /blog/real-agarwood-3-criteria 고지문 — 침향은 건강기능식품법상 기능성 원료가 아닌 일반식품 원료
 *  - https://zoellife.com/guide — "이 제품은 질병의 예방 및 치료를 위한 의약품이 아닙니다"
 *  - 고지 섹션 "표시된 섭취법에 따라" — data/db/products.json:111·:143 복용법·사용법 표시
 *
 * 뺀 내용(사이트에 출처가 없음): 환과 단의 일반적 차이·제법, 1단당 침향 그램 수(비율×중량 환산 값은 표시사항에 없음),
 * 기보단의 침향 비율과 기보단 전용 주의 문구, 섭취 기간·효과가 나타나는 시점, 다른 회사 침향환 비교.
 */
const BLOB = 'https://xpklzng0qyaecv6i.public.blob.vercel-storage.com';

export const AGARWOOD_HWAN_NOTICE =
  '沈香製品は一般食品であり、疾病の予防・治療を目的とした医薬品ではありません。';

export const AGARWOOD_HWAN: TopicHubContent = {
  path: '/agarwood-hwan',
  breadcrumbName: '沈香丸・沈香丹',
  kicker: '沈香丸 · Agarwood Pill',
  h1: '沈香丸の選び方、',
  h1Em: '沈香丹の含有量とお召し上がり方',
  lede:
    '沈香丸（チンヒャンファン）は、沈香をほかの原料と配合し、丸い粒状に仕上げた食品です。選ぶ際は、原材料表示に記載された沈香の割合、原料となる沈香の学名と産地、それを裏づける書類を順に確認していきます。ここでは大羅天（タラチョン）の沈香丹（チンヒャンダン）の表示情報を例に、ラベルの読み方とお召し上がり方をまとめました。' +
    AGARWOOD_HWAN_NOTICE,
  heroImage: {
    src: `${BLOB}/uploads/products/p2-pill-chimhyang-T1-product-1778027637350.png`,
    alt: '沈香丹 — 25年ものの沈香粉末10%を配合した大羅天の沈香丸',
  },
  headline: '沈香丸の選び方 — 沈香丹の含有量とお召し上がり方',
  description:
    '沈香丸（沈香丹）とはどのような製品か、ラベルで沈香の含有量と1粒の重さを読む方法、原料の学名（Aquilaria agallocha Roxburgh）と証明書類を確認すべき理由、沈香丹・気宝丹のお召し上がり方と注意事項をまとめました。',
  about: {
    name: '沈香丸',
    alternateName: ['沈香丹', '沈香丸（チンヒャンファン）', 'じんこう丸', 'Agarwood pill'],
  },
  datePublished: '2026-10-24',
  dateModified: '2026-11-12',
  sections: [
    {
      id: 'what',
      num: '01',
      tag: 'Definition',
      title: '沈香丸・沈香丹とはどのような製品ですか？',
      lead: '沈香をほかの原料と配合し、丸い粒状に仕上げた一般食品です。',
      paragraphs: [
        '大羅天では、沈香を原料とする丸い粒状の食品を「沈香丸」に分類しており、沈香丹と気宝丹（キボダン）がこれにあたります。いずれも一般食品です。',
      ],
      blocks: [
        {
          title: '沈香丹',
          paragraphs: [
            'ノニエキス・北方甘草・高麗人参・カッカン（鹿茸）・コラーゲン・シイタケに、25年ものの沈香粉末10%を加え、伝統的な製法で丸い粒状に仕上げた食品です。1回1粒を食後にゆっくり噛んでお召し上がりいただくようご案内しています。',
          ],
        },
        {
          title: '気宝丹（氣寶丹）',
          paragraphs: [
            '25年ものの沈香を中心に、冬虫夏草・燕の巣などを配合した丸い粒状の食品です。1回につき1包を水とともにお召し上がりください。',
          ],
        },
      ],
      links: [
        { href: '/products/agarwood-chimhyangdan', label: '沈香丹の製品情報を見る' },
        { href: '/products/agarwood-gibodan', label: '気宝丹の製品情報を見る' },
      ],
    },
    {
      id: 'label',
      num: '02',
      tag: 'Label',
      title: 'ラベルで沈香の含有量を読む方法',
      lead: '沈香が何%入っているか、どのような沈香か、1回にどれだけ摂るかを確認します。',
      paragraphs: [
        '沈香丸は複数の原料を合わせてつくるため、製品名に「沈香」とあっても、実際に沈香が占める割合は原材料表示を見なければわかりません。以下は、大羅天の沈香丹と気宝丹の製品情報を同じ項目で並べたものです。',
      ],
      table: {
        caption: '大羅天の沈香丸 製品情報の比較（製品紹介の表示に基づく）',
        head: ['項目', '沈香丹', '気宝丹'],
        rows: [
          ['沈香原料', '25年ものの沈香粉末10%', '25年ものの沈香'],
          ['あわせて配合した原料', 'ノニエキス、北方甘草、高麗人参、カッカン（鹿茸）、コラーゲン、シイタケ', '冬虫夏草、燕の巣など'],
          ['1回あたりの摂取量', '1粒（1粒5g）', '1包'],
          ['包装', '1箱15粒、内容量75g', '1箱3瓶入り（計60包）'],
          ['消費期限（韓国の製品表示に基づく）', '3年', '3年'],
          ['食品区分・認証', '一般食品（Organic・HACCP・OCOP）', '一般食品（Organic・HACCP・OCOP）'],
        ],
      },
      blocks: [
        {
          title: '確認したい3つのポイント',
          bullets: [
            '沈香の割合 — 原材料一覧に、沈香が何%入っているかが記載されているかを確認します。沈香丹は沈香粉末10%と表示されています。',
            '原料となる沈香の来歴 — 「25年もの」のように原木の樹齢が記載されているか、原料の学名と産地が明らかにされているかを確認します。',
            '1回あたりの摂取量と総量 — 1粒・1包の重さと1箱あたりの数を見れば、表示どおりにお召し上がりいただいた場合に何日分に相当するかの目安がわかります。',
          ],
        },
      ],
      links: [{ href: '/products/agarwood-chimhyangdan', label: '沈香丹の原材料・重さを詳しく見る' }],
    },
    {
      id: 'species',
      num: '03',
      tag: 'Species',
      title: '原料となる沈香の学名を確認すべき理由',
      lead: '同じ「沈香」でも、品種が異なる場合があります。',
      paragraphs: [
        '韓国食品医薬品安全処（MFDS）告示の『大韓民国薬典外韓薬（生薬）規格集』は、沈香をAquilaria agallocha Roxburgh（アクイラリア・アガロチャ・ロクスバーグ）の樹脂が沈着した樹幹材と定義しています。MFDSが発行した『韓薬材官能検査解説書』と『原色韓薬材鑑別図鑑』にも、同じ学名が掲載されています。',
        '食用原料の一覧である『食品公典』には、Aquilaria agallocha RoxburghとAquilaria malaccensis Lam.の2つの学名が収載されています。大羅天のブログでは、オンラインで販売されている沈香の多くがインドネシア産で、マラッケンシスとして記録されていると紹介しています。国際的な植物分類学では両者を同一種とみなす見解もあるため、製品にどの学名が記載されているかを直接確認するのがもっとも確実です。',
        '大羅天の沈香丸に使う沈香はAquilaria agallocha Roxburghで、角状に切り出した沈香の原木「角沈香」はDNAによる種の識別検査（DowGene DA-260507-1、2026年5月14日）でアガロチャの遺伝子型と100%一致しました。',
      ],
      links: [
        { href: '/blog/mfds-defines-agarwood-as-aquilaria-agallocha', label: 'MFDSの文書に定義された沈香の品種' },
        { href: '/blog/why-aquilaria-agallocha-roxburgh-matters', label: '学名Aquilaria agallocha Roxburghが重要な理由' },
        { href: '/blog/agarwood-species-herbal-vs-food-standards', label: '韓薬材規格と食品原料における沈香品種の違い' },
      ],
    },
    {
      id: 'origin',
      num: '04',
      tag: 'Origin',
      title: '原料の産地と証明書類',
      lead: '産地と品種は、言葉ではなく書類で確認します。',
      paragraphs: [
        '大羅天の沈香は100%ベトナム産で、ベトナム5地域の直営農場で育っています。加工の現場では原木を割り、樹脂が沈着した部分だけを選んで等級ごとに分けます。こうして選別した原材料が、沈香丹をはじめとする製品の出発点となります。',
        '大羅天が「沈香とは？」ページで本物の沈香を確かめる根拠として公開している書類は、次のとおりです。沈香丸を選ぶ際にも、販売元に同様の書類の提示を求めてみてください。',
      ],
      blocks: [
        {
          bullets: [
            '原産地証明書 — 原産地がベトナムであることを証明',
            'CITES関連の許可書・証明書 — ワシントン条約に基づく取引の許可内容を確認',
            '正規輸入の証明書類 — 通関・検疫・輸入の確認',
            '有機認証書 — 有機生産に関する認証の有無と対象範囲の確認',
            '遺伝子検査 — DNA分析によるアガロチャ品種の確認',
            '成分検査書 — 成分の種類と含有量の分析',
            'FDA食品施設登録、HACCP・GMP',
          ],
        },
      ],
      links: [
        { href: '/vietnam-agarwood', label: 'ベトナム沈香と5つの直営農場' },
        { href: '/blog/3-questions-before-buying-agarwood', label: '沈香を買うときに尋ねたい3つのこと' },
        { href: '/blog/agarwood-resin-content-determines-quality', label: '沈香の価値は樹脂の含有量で決まる' },
      ],
    },
    {
      id: 'how',
      num: '05',
      tag: 'How to take',
      title: '沈香丹・気宝丹のお召し上がり方',
      lead: '製品に表示されたお召し上がり方をそのままご紹介します。',
      blocks: [
        {
          title: '沈香丹',
          bullets: [
            '1日1回、1回1粒を食後にゆっくり噛んでお召し上がりください。',
            '直射日光を避け、涼しく乾燥した場所で保存してください。',
          ],
        },
        {
          title: '気宝丹',
          bullets: [
            '1日1回、1回1包を食後に十分な量の水とともにお召し上がりください。',
            '直射日光を避け、涼しく乾燥した場所で保存してください。',
          ],
        },
      ],
      links: [
        { href: '/products/agarwood-chimhyangdan', label: '沈香丹を見る' },
        { href: '/products/agarwood-gibodan', label: '気宝丹を見る' },
      ],
    },
    {
      id: 'caution',
      num: '06',
      tag: 'Caution',
      title: 'お召し上がりになる前の注意事項',
      lead: '沈香丹のパッケージに記載されている注意事項です。',
      blocks: [
        {
          title: '沈香丹をお召し上がりいただけない方',
          bullets: [
            '12歳未満のお子さま',
            '妊娠中・授乳中の方',
            '製品の成分に過敏症のある方',
          ],
        },
        {
          paragraphs: [
            'ほかの製品も、お召し上がりになる前にパッケージの注意事項をご確認ください。体調によって感じ方には個人差がありますので、持病のある方や薬を服用中の方は、事前に専門家へご相談いただくことをおすすめします。',
          ],
        },
      ],
      links: [{ href: '/agarwood-benefits#caution', label: '沈香をお召し上がりになる際の注意事項をもっと見る' }],
    },
    {
      id: 'notice',
      num: '07',
      tag: 'Notice',
      title: '沈香丸は医薬品ではありません',
      lead: AGARWOOD_HWAN_NOTICE,
      paragraphs: [
        '沈香は、韓国の「健康機能食品に関する法律」において機能性原料としては認められておらず、一般食品の原料として扱われています。沈香丸は、表示されたお召し上がり方に従い、一般食品としてお召し上がりください。',
      ],
      links: [
        { href: '/about-agarwood', label: '沈香とは？学名・文献を詳しく見る' },
      ],
    },
  ],
  productsTitle: '大羅天の沈香丸',
  productsLead: 'Aquilaria agallocha Roxburghの25年ものの沈香でつくった大羅天の丸い粒状の食品です。',
  faqTitle: '沈香丸についてよくあるご質問',
  faq: [
    {
      q: '沈香丸と沈香丹は同じものですか？',
      a: '大羅天における「沈香丸」は沈香を使った丸い粒状の食品の分類名で、沈香丹はその分類に属する製品です。同じ分類には、25年ものの沈香と冬虫夏草・燕の巣などを配合した気宝丹もあります。',
    },
    {
      q: '沈香丹には沈香がどのくらい入っていますか？',
      a: '大羅天の沈香丹は、25年ものの沈香粉末10%に、ノニエキス・北方甘草・高麗人参・カッカン（鹿茸）・コラーゲン・シイタケを配合しています。1粒は5gで、1箱に15粒（75g）入っています。',
    },
    {
      q: '沈香丹はどのように食べますか？',
      a: '1日1回、1回1粒を食後にゆっくり噛んでお召し上がりください。直射日光を避け、涼しく乾燥した場所で保存してください。消費期限（韓国の製品表示に基づく）は3年です。',
    },
    {
      q: '沈香丸を食べてはいけない人はいますか？',
      a: '沈香丹の製品表示によると、12歳未満のお子さま、妊娠中・授乳中の方、製品の成分に過敏症のある方はお召し上がりにならないでください。持病のある方や薬を服用中の方は、事前に専門家へご相談ください。',
    },
    {
      q: '良い沈香丸はどのように選べばよいですか？',
      a: '原材料表示に沈香の配合割合が記載されているか、原料となる沈香の学名がMFDSの規格集に登録されたAquilaria agallocha Roxburghであるか、産地や原産地証明・CITES・遺伝子検査といった証明書類を確認できるかを、順にご確認ください。',
    },
    {
      q: '沈香丸は医薬品ですか？',
      a: 'いいえ。大羅天の沈香丹と気宝丹は一般食品であり、疾病の予防や治療を目的とした医薬品ではありません。',
    },
  ],
  related: [
    { href: '/products/agarwood-chimhyangdan', label: '沈香丹', desc: '樹齢25年の沈香樹から得た沈香粉末を10%配合し、伝統製法で仕上げた沈香丹' },
    { href: '/products/agarwood-gibodan', label: '気宝丹', desc: '樹齢25年の沈香樹から得た沈香に、冬虫夏草や燕の巣を配合' },
    { href: '/agarwood-benefits#caution', label: '沈香をお召し上がりになる際の注意事項', desc: '控えるべきケースと守っていただきたいこと' },
    { href: '/about-agarwood', label: '沈香とは？', desc: '学名・形成過程・文献から見る沈香' },
    { href: '/agarwood-tea', label: '沈香茶', desc: '沈香茶の淹れ方と選び方' },
    { href: '/agarwood-oil', label: '沈香オイル', desc: '72時間の蒸留でつくる沈香オイル、選び方と使い方' },
  ],
};
