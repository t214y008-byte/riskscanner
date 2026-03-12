# RISK SCANNER - プロジェクト仕様書

## 概要

URLを入力するだけでサイトの安全性を診断するWebアプリ。日本向け。
8つのデータソース（RDAP・SSL証明書・特商法・サーバー情報・HTML脅威スキャン・国民生活センター・AI Web検索・ユーザーレビュー）を組み合わせてリスクスコア（0-100点）を算出する。
診断後に同カテゴリのより安全な代替サービスも提案する。

公開URL: https://riskscanner.jp（予定）

## 技術スタック

- **Next.js 16** (App Router) + React 19 + TypeScript 5
- **Tailwind CSS v4** (`@theme inline` 形式)
- **Supabase** (PostgreSQL) - データ永続化（未接続時はインメモリフォールバック）
- **Anthropic Claude Sonnet 4** - AI分析（web_search tool使用）
- **Cloudflare Turnstile** - Bot対策（診断API保護）
- **Vercel** - ホスティング（予定）
- **react-icons** - アイコン（IoShieldCheckmark, BsShieldLock, HiOutlineGlobeAlt 等）
- **システムフォント** - `system-ui, -apple-system, 'Hiragino Sans', 'Meiryo', 'Segoe UI', sans-serif`（Google Fontsは使わない）

## ディレクトリ構成

```
src/
├── app/                    # Next.js App Router
│   ├── api/
│   │   ├── analyze/        # メイン診断API（POST）
│   │   ├── keyword/        # キーワード検索API（POST）
│   │   └── review/         # レビュー投稿API（GET/POST）
│   ├── check/[domain]/     # 診断結果ページ（動的ルート）
│   ├── search/             # キーワード検索結果ページ
│   ├── contact/            # お問い合わせ
│   ├── privacy/            # プライバシーポリシー
│   ├── disclaimer/         # 免責事項
│   ├── tokusho/            # 特定商取引法に基づく表示
│   ├── page.tsx            # トップページ
│   ├── layout.tsx          # ルートレイアウト（メタデータ・構造化データ）
│   ├── globals.css         # グローバルスタイル（Tailwind v4）
│   ├── error.tsx           # エラーバウンダリ
│   ├── not-found.tsx       # 404
│   ├── loading.tsx         # ローディング
│   ├── icon.tsx            # 動的favicon生成
│   ├── apple-icon.tsx      # Apple Touch Icon生成
│   ├── sitemap.ts          # sitemap.xml自動生成
│   └── robots.ts           # robots.txt
├── components/
│   ├── ScoreCard.tsx       # スコア表示カード（メーター付き）
│   ├── SiteHeader.tsx      # ヘッダー
│   ├── SiteFooter.tsx      # フッター
│   ├── StaticLayout.tsx    # 静的ページ用レイアウト
│   ├── Turnstile.tsx       # Cloudflare Turnstileウィジェット
│   ├── result/
│   │   ├── OverviewTab.tsx     # 概要タブ（スコアバー・判定データ・注意点）
│   │   ├── DetailCheckTab.tsx  # 6項目チェック詳細
│   │   ├── OperatorTab.tsx     # 運営者情報
│   │   ├── ReviewTab.tsx       # レビュー（星評価・投稿フォーム）
│   │   ├── SimilarTab.tsx      # 代替サイト・外部ツール
│   │   └── RadarChart.tsx      # 5軸横棒スコアバー（ScoreBarPanel）
│   └── ui/                     # 汎用UIパーツ（Section, DataRow, SrcBadge, RiskLabel, InfoTip）
├── content/
│   └── top-page.ts         # トップページのテキスト設定（集約）
├── lib/
│   ├── scoring.ts          # スコアリングロジック + 型定義
│   ├── calc-axes.ts        # 5軸スコア算出
│   ├── ai-analyze.ts       # Claude Sonnet 4 でAI分析
│   ├── domain.ts           # ドメインパース・国民生活センターチェック
│   ├── rdap.ts             # RDAP（ドメイン登録情報）取得
│   ├── ssl-check.ts        # SSL証明書チェック（EV/OV/DV判定）
│   ├── server-info.ts      # IP地理情報取得（ip-api.com）
│   ├── site-fetch.ts       # サイトHTML取得（SSRF対策・エンコーディング検出）
│   ├── threat-scan.ts      # HTML脅威スキャン（正規表現解析）
│   ├── safe-browsing.ts    # Safe Browsing チェック（現在無効）
│   ├── store.ts            # データストア（Supabase + インメモリフォールバック）
│   ├── supabase.ts         # Supabaseクライアント
│   ├── turnstile.ts        # Turnstileサーバー側検証
│   ├── api-security.ts     # CORS・IPアドレス取得
│   ├── api-error.ts        # 統一エラーレスポンス
│   ├── format.ts           # 日時フォーマット（timeAgo）
│   ├── constants.ts        # 定数（色・制限値等）
│   └── rate-limit.ts       # レート制限（旧、store.tsに統合済み）
├── supabase/
│   └── schema.sql          # DBスキーマ（Supabase SQL Editor用）
└── public/
    └── manifest.json       # PWAマニフェスト
```

## 環境変数

| 変数名 | 必須 | 説明 |
|--------|------|------|
| `ANTHROPIC_API_KEY` | 本番で必須 | Claude API。未設定時はデモモード（ダミーデータ） |
| `NEXT_PUBLIC_SUPABASE_URL` | 本番で必須 | SupabaseプロジェクトURL |
| `SUPABASE_SERVICE_ROLE_KEY` | 本番で必須 | Supabase Service Role Key |
| `NEXT_PUBLIC_TURNSTILE_SITE_KEY` | 推奨 | Cloudflare Turnstileサイトキー |
| `TURNSTILE_SECRET_KEY` | 推奨 | Turnstileシークレットキー |

未設定の場合はすべてフォールバック動作する（デモモード/インメモリ/Turnstileスキップ）。

## スコアリングロジック

ベース30点から加減算。0-100点。
- 高リスク要因で加点（特商法なし+20、偽装+35、詐欺パターン+25 等）
- 安全要因で減点（上場企業-30、特商法あり-15、運営5年以上-20 等）
- 国民生活センター登録済み → ハードルール即95点
- 上場企業 → 最大25点にキャップ

## 診断APIフロー（POST /api/analyze）

```
POST /api/analyze
├─ CORS チェック (checkOrigin)
├─ ドメイン検証 (parseDomain)
├─ 国民生活センター チェック (kokusenCheck) ← ハードルール
├─ キャッシュ確認 (getCached) → 新鮮なら返却
├─ レート制限 (checkRateLimit) → 3回/日超過なら429
├─ Turnstile 検証 (verifyTurnstile)
├─ 並列実行:
│  ├─ RDAP取得 (fetchRdap)
│  ├─ サーバー情報 (fetchServerInfo)
│  ├─ HTML取得 (fetchSiteContent)
│  ├─ SSL確認 (checkSSL)
│  └─ Safe Browsing (checkSafeBrowsing)
├─ AI分析 (analyzeWithAI + web_search)
├─ 脅威スキャン (scanThreats)
├─ スコア算出 (calcScore)
├─ キャッシュ保存 (setCached)
├─ レート制限更新 (incrementRateLimit)
└─ JSON 返却
```

### エラーコード

| コード | ステータス | 説明 |
|--------|-----------|------|
| `INVALID_INPUT` | 400 | ドメイン不正 |
| `DOMAIN_NOT_FOUND` | 422 | ENOTFOUND |
| `CONNECTION_FAILED` | 422 | ECONNREFUSED/ETIMEDOUT |
| `RATE_LIMITED` | 429 | 3回/日上限超過 |
| `TURNSTILE_REQUIRED` | 403 | トークン未提供 |
| `TURNSTILE_FAILED` | 403 | 検証失敗 |
| `AI_UNAVAILABLE` | 503 | API障害 |
| `INTERNAL_ERROR` | 500 | その他 |

## マネタイズ方針

- アフィリエイト: 診断結果の「代替サイト」セクションにアフィリンクを配置
- 管理画面（Phase 2で実装予定）からリンク・テキスト・表示順を編集可能にする

## 現在の進捗

### 完了済み
- トップページ（URL診断 / サービス名検索のタブ切替）
- 診断結果ページ（5タブ構成: 概要・詳細・運営者・レビュー・類似）
- スコアバーパネル（横棒グラフ5軸）
- レビューシステム（星評価1-5、ニックネーム、利用関係）
- SEO（メタデータ、OGP、構造化データ、sitemap、robots）
- セキュリティヘッダー（HSTS, CSP等）
- Cloudflare Turnstile組み込み
- Supabase接続コード + DBスキーマ設計
- レート制限のDB永続化対応
- エラーページ（404、エラーバウンダリ、ローディング）
- PWA対応（manifest.json、動的アイコン生成）

### 未完了（Phase 1）
- Vercel + GitHub連携（初回デプロイ済みだが再デプロイ未完了）
- Cloudflare Turnstileキー取得
- Anthropic API月額上限設定（キー取得・接続済み）

### 未完了（Phase 2）
- 管理画面（ログイン付き）
  - アフィリンク管理（代替サイトのURL・テキスト・表示順）
  - 人気タグ・ティッカーの編集
  - FAQ・文言の編集
  - レビューモデレーション
  - ネットの声の管理（非表示・編集・サイト管理者からの削除リクエスト対応）

### 未完了（Phase 3）
- アクセス解析連携
- 収益レポート
- PWA用アイコン画像（192x192, 512x512）
- 特商法ページの正式情報入力
