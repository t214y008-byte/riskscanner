// ============================================================
// トップページのコンテンツ設定
// テキストやデータだけをここで編集できます。
// レイアウトやデザインは src/app/page.tsx で管理。
// ============================================================

/** ヒーローセクション */
export const hero = {
  /** 見出し1行目（白文字部分） */
  titleLine1: "そのサイト、",
  /** 見出し2行目（アクセントカラー部分） */
  titleLine2: "本当に大丈夫？",
  /** データ統計テキスト */
  dataStats: "10万件以上のデータと口コミからリスクを判定",
  /** 検索バーのプレースホルダー */
  placeholder: "サイトURLやサービス名で検索",
  /** 検索ボタンのテキスト */
  buttonText: "診断する",
  /** 検索バー下の補足（区切り文字 · で結合されます） */
  notes: ["無料・登録不要", "1日3回まで", "キャッシュ済みは回数外"],
};

/** チェック項目（8つ） */
export const checks = [
  {
    icon: "Database" as const,
    label: "ドメイン登録情報",
    src: "RDAP",
    desc: "登録日・運営年数を公式データベースから取得。新規ドメインは高リスク判定に。",
    color: "text-emerald-600",
    bg: "bg-emerald-50",
  },
  {
    icon: "Lock" as const,
    label: "SSL証明書",
    src: "TLS検証",
    desc: "SSL証明書の種別（EV/OV/DV）・発行者・有効期限をリアルタイムで検証。",
    color: "text-teal-600",
    bg: "bg-teal-50",
  },
  {
    icon: "FileText" as const,
    label: "特定商取引法",
    src: "サイト解析",
    desc: "ECサイトに義務付けられた法定表記の有無を確認。",
    color: "text-blue-600",
    bg: "bg-blue-50",
  },
  {
    icon: "Server" as const,
    label: "サーバー位置情報",
    src: "IP解析",
    desc: "IPアドレスからサーバーの国・運営組織を特定。",
    color: "text-violet-600",
    bg: "bg-violet-50",
  },
  {
    icon: "ShieldAlert" as const,
    label: "HTML脅威スキャン",
    src: "サイト解析",
    desc: "不審なリダイレクト・隠しiframe・難読化スクリプト等の技術的脅威を検出。",
    color: "text-orange-600",
    bg: "bg-orange-50",
  },
  {
    icon: "AlertTriangle" as const,
    label: "国民生活センター",
    src: "公的DB",
    desc: "消費者庁の悪質サイト情報と照合。登録済みは即座に高リスク。",
    color: "text-red-600",
    bg: "bg-red-50",
  },
  {
    icon: "Search" as const,
    label: "Web上の評判",
    src: "AI検索",
    desc: "被害報告・口コミ・ニュースをAIがWeb検索で調査。",
    color: "text-amber-600",
    bg: "bg-amber-50",
  },
  {
    icon: "MessageSquare" as const,
    label: "ユーザーレビュー",
    src: "コミュニティ",
    desc: "利用者からの報告を収集。5件以上で安全性グレードに反映。",
    color: "text-cyan-600",
    bg: "bg-cyan-50",
  },
];

/** 安全性グレードの見方 */
export const scoreGuide = {
  description: "8つのデータソースを総合分析し、A〜Eの5段階で安全性を判定します。",
  rows: [
    { range: "A", label: "問題なし", color: "text-green-600", dot: "bg-green-500", desc: "長期運営・特商法あり・信頼できる実績が確認済み" },
    { range: "B", label: "概ね安全", color: "text-green-600", dot: "bg-green-400", desc: "目立った問題なし。運営情報の確認を推奨" },
    { range: "C", label: "注意が必要", color: "text-amber-600", dot: "bg-amber-400", desc: "複数の注意点あり。特商法や運営情報の確認を" },
    { range: "D", label: "リスクあり", color: "text-red-600", dot: "bg-red-500", desc: "詐欺の可能性。個人情報の入力は控えて" },
    { range: "E", label: "高リスク", color: "text-red-700", dot: "bg-red-600", bg: "bg-red-50/50", desc: "詐欺の強い疑い。アクセス・取引は非推奨" },
  ],
};

/** よくある質問 */
export const faqs = [
  {
    q: "無料で使えますか？",
    a: "完全無料です。会員登録も不要で、1日3回まで利用できます。キャッシュ済みの結果は回数にカウントされません。",
  },
  {
    q: "安全性グレードはどのように判定されますか？",
    a: "ドメイン登録日・SSL証明書・特商法の記載・サーバー所在地・HTML脅威スキャン・国民生活センター情報・Web上の評判・ユーザーレビューの8つのデータソースを総合的に分析し、A〜Eの5段階で判定します。",
  },
  {
    q: "グレードAなら安全ですか？",
    a: "グレードは参考情報です。安全性を保証するものではありません。重要な取引前には、ご自身でも運営情報を確認されることをおすすめします。",
  },
  {
    q: "なぜ1日3回の制限があるのですか？",
    a: "AI APIのコストと品質維持のためです。キャッシュ済みの結果は回数にカウントされません。",
  },
  {
    q: "投稿したレビューは何に使われますか？",
    a: "同じサイトを調べた他のユーザーに表示されます。5件以上集まるとスコアに参考反映されます（最大±10点）。",
  },
];

/** ティッカー（最近の診断）- 1段目 */
export const tickerRow1 = [
  { domain: "shop-******.com", category: "ECサイト", score: 72, risk: "high" as const, summary: "ドメイン取得30日未満・特商法記載なし" },
  { domain: "****-travel.jp", category: "旅行予約", score: 18, risk: "low" as const, summary: "運営8年・特商法あり・評判良好" },
  { domain: "invest-******.xyz", category: "投資サービス", score: 89, risk: "high" as const, summary: "投資詐欺パターン検出・ブランド偽装の疑い" },
  { domain: "****mart.co.jp", category: "食品通販", score: 12, risk: "low" as const, summary: "東証上場企業・長期運営実績あり" },
  { domain: "beauty-******.online", category: "美容・健康", score: 65, risk: "medium" as const, summary: "一部ネガティブな口コミ・返品ポリシー不明瞭" },
  { domain: "game-******.top", category: "ゲーム課金", score: 81, risk: "high" as const, summary: "リスクの高いTLD・SMS誘導パターン検出" },
  { domain: "****books.ne.jp", category: "書籍通販", score: 8, risk: "low" as const, summary: "信頼性の高いTLD・運営12年・評判良好" },
  { domain: "fashion-******.click", category: "アパレルEC", score: 77, risk: "high" as const, summary: "ブランド偽装の疑い・サーバー海外" },
];

/** ティッカー（最近の診断）- 2段目 */
export const tickerRow2 = [
  { domain: "****-pharma.co.jp", category: "医薬品通販", score: 15, risk: "low" as const, summary: "東証プライム上場・運営15年以上" },
  { domain: "cheap-******.store", category: "家電EC", score: 83, risk: "high" as const, summary: "ドメイン取得7日・サーバー海外・特商法なし" },
  { domain: "****rental.jp", category: "レンタルサービス", score: 32, risk: "low" as const, summary: "運営5年・特商法あり・口コミ概ね良好" },
  { domain: "crypto-******.io", category: "暗号資産", score: 91, risk: "high" as const, summary: "投資詐欺パターン・金融庁未登録業者の疑い" },
  { domain: "****food.ne.jp", category: "食品宅配", score: 22, risk: "low" as const, summary: "信頼性の高いTLD・運営10年・評判良好" },
  { domain: "brand-******.shop", category: "ブランド品EC", score: 85, risk: "high" as const, summary: "ブランド偽装の疑い・価格が相場の30%" },
  { domain: "****-academy.jp", category: "オンライン教育", score: 28, risk: "low" as const, summary: "運営4年・特商法あり・受講者レビュー良好" },
  { domain: "deal-******.fun", category: "クーポンサイト", score: 74, risk: "high" as const, summary: "リスクの高いTLD・フィッシングパターン検出" },
];

/** CTAセクション */
export const cta = {
  text: "怪しいと思ったら、まず調べてみましょう。",
  buttonText: "URLを入力して診断する",
  note: "無料・登録不要 · 個人情報の収集なし",
};

/** 今月の注意喚起（手動更新） */
export const alerts = [
  {
    date: "2026.03.10",
    title: "大手ECサイトを装った偽サイトが急増中",
    description: "Amazon・楽天を模倣したフィッシングサイトが確認されています。URLのドメインを必ず確認してください。",
    tag: "フィッシング",
  },
  {
    date: "2026.03.05",
    title: "SNS広告経由の投資詐欺サイトに注意",
    description: "InstagramやX（旧Twitter）の広告から誘導される投資サイトで被害が報告されています。",
    tag: "投資詐欺",
  },
  {
    date: "2026.02.28",
    title: "「送料無料」を謳う格安ブランド品サイト",
    description: "正規品の70〜90%引きを謳うサイトの多くが偽ブランド品を販売している可能性があります。",
    tag: "偽ブランド",
  },
];

/** カテゴリから探す（みん評ベースの網羅的分類） */
export const categories = [
  {
    label: "ショッピング・通販",
    icon: "ShoppingBag" as const,
    count: 3842,
    items: [
      { label: "総合ネット通販", keyword: "ネット通販" },
      { label: "ファッション通販", keyword: "ファッション通販" },
      { label: "食品・食材通販", keyword: "食品通販" },
      { label: "家電・PC通販", keyword: "家電通販" },
      { label: "フリマ・オークション", keyword: "フリマ" },
      { label: "中古買取・販売", keyword: "中古買取" },
    ],
  },
  {
    label: "金融・投資",
    icon: "TrendingUp" as const,
    count: 2156,
    items: [
      { label: "証券・ネット証券", keyword: "ネット証券" },
      { label: "FX・暗号資産", keyword: "FX 暗号資産" },
      { label: "カードローン", keyword: "カードローン" },
      { label: "クレジットカード", keyword: "クレジットカード" },
      { label: "ネットバンク", keyword: "ネットバンク" },
      { label: "ロボアドバイザー", keyword: "ロボアドバイザー" },
    ],
  },
  {
    label: "保険",
    icon: "Shield2" as const,
    count: 1823,
    items: [
      { label: "生命保険", keyword: "生命保険" },
      { label: "自動車保険", keyword: "自動車保険" },
      { label: "医療保険", keyword: "医療保険" },
      { label: "がん保険", keyword: "がん保険" },
      { label: "ペット保険", keyword: "ペット保険" },
      { label: "保険相談サービス", keyword: "保険相談" },
    ],
  },
  {
    label: "美容・健康",
    icon: "Heart" as const,
    count: 2534,
    items: [
      { label: "脱毛サロン・クリニック", keyword: "脱毛" },
      { label: "エステサロン", keyword: "エステ" },
      { label: "スキンケア・コスメ", keyword: "スキンケア" },
      { label: "ダイエット・サプリ", keyword: "ダイエット サプリ" },
      { label: "フィットネス・ジム", keyword: "フィットネス ジム" },
      { label: "AGAクリニック", keyword: "AGAクリニック" },
    ],
  },
  {
    label: "旅行・レジャー",
    icon: "Plane" as const,
    count: 1645,
    items: [
      { label: "旅行予約サイト", keyword: "旅行予約" },
      { label: "航空会社・LCC", keyword: "航空会社" },
      { label: "ホテル予約", keyword: "ホテル予約" },
      { label: "レンタカー", keyword: "レンタカー" },
      { label: "テーマパーク", keyword: "テーマパーク" },
      { label: "高速バス・夜行バス", keyword: "高速バス" },
    ],
  },
  {
    label: "グルメ・宅配",
    icon: "UtensilsCrossed" as const,
    count: 1287,
    items: [
      { label: "グルメ予約サイト", keyword: "グルメ予約" },
      { label: "フードデリバリー", keyword: "フードデリバリー" },
      { label: "食材宅配", keyword: "食材宅配" },
      { label: "宅食・弁当宅配", keyword: "宅食" },
      { label: "ウォーターサーバー", keyword: "ウォーターサーバー" },
      { label: "おせち・カニ通販", keyword: "おせち通販" },
    ],
  },
  {
    label: "暮らし・生活",
    icon: "Home" as const,
    count: 1932,
    items: [
      { label: "引越し業者", keyword: "引越し" },
      { label: "電力・ガス会社", keyword: "電力会社" },
      { label: "ハウスメーカー", keyword: "ハウスメーカー" },
      { label: "不動産サイト", keyword: "不動産サイト" },
      { label: "家事代行", keyword: "家事代行" },
      { label: "セキュリティサービス", keyword: "セキュリティサービス" },
    ],
  },
  {
    label: "マッチング・婚活",
    icon: "Users" as const,
    count: 1456,
    items: [
      { label: "マッチングアプリ", keyword: "マッチングアプリ" },
      { label: "婚活サイト", keyword: "婚活" },
      { label: "結婚相談所", keyword: "結婚相談所" },
      { label: "婚活パーティー", keyword: "婚活パーティー" },
    ],
  },
  {
    label: "エンタメ・趣味",
    icon: "Play" as const,
    count: 2087,
    items: [
      { label: "動画配信サービス", keyword: "動画配信" },
      { label: "音楽ストリーミング", keyword: "音楽配信" },
      { label: "電子書籍・マンガ", keyword: "電子書籍" },
      { label: "オンラインゲーム", keyword: "オンラインゲーム" },
      { label: "占いサイト", keyword: "占いサイト" },
      { label: "ライブ配信アプリ", keyword: "ライブ配信" },
    ],
  },
  {
    label: "仕事・転職",
    icon: "Briefcase" as const,
    count: 1678,
    items: [
      { label: "転職サイト・エージェント", keyword: "転職サイト" },
      { label: "派遣会社", keyword: "派遣会社" },
      { label: "バイト探しサイト", keyword: "バイト探し" },
      { label: "フリーランス案件", keyword: "フリーランス" },
      { label: "副業・情報商材", keyword: "副業 情報商材" },
      { label: "クラウドソーシング", keyword: "クラウドソーシング" },
    ],
  },
  {
    label: "学習・教育",
    icon: "GraduationCap" as const,
    count: 1234,
    items: [
      { label: "オンライン英会話", keyword: "オンライン英会話" },
      { label: "プログラミングスクール", keyword: "プログラミングスクール" },
      { label: "通信講座・資格", keyword: "通信講座" },
      { label: "学習塾・予備校", keyword: "学習塾" },
      { label: "幼児教育・教材", keyword: "幼児教材" },
      { label: "留学エージェント", keyword: "留学エージェント" },
    ],
  },
  {
    label: "通信・Webサービス",
    icon: "Wifi" as const,
    count: 1567,
    items: [
      { label: "格安SIM・格安スマホ", keyword: "格安SIM" },
      { label: "光回線・プロバイダ", keyword: "光回線" },
      { label: "モバイルWi-Fi", keyword: "モバイルWi-Fi" },
      { label: "レンタルサーバー", keyword: "レンタルサーバー" },
      { label: "ブログサービス", keyword: "ブログサービス" },
      { label: "ネットショップ開設", keyword: "ネットショップ開設" },
    ],
  },
  {
    label: "ビジネス・法人サービス",
    icon: "Building2" as const,
    count: 892,
    items: [
      { label: "SaaS・業務ツール", keyword: "SaaS 業務ツール" },
      { label: "会計ソフト・経費精算", keyword: "会計ソフト" },
      { label: "決済・請求サービス", keyword: "法人決済" },
      { label: "法人カード・ローン", keyword: "法人カード" },
      { label: "広告・マーケティング", keyword: "マーケティングツール" },
      { label: "クラウド・開発ツール", keyword: "クラウドサービス" },
      { label: "RPA・AI・データ分析", keyword: "RPA AI" },
      { label: "コンサルティング", keyword: "コンサルティング" },
    ],
  },
];
