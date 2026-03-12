# RISK SCANNER - デザインルール

## 共通ルール（全ページ共通）

- **フォント**: システムフォントのみ。Google Fontsは使わない。font-monoは結果ページで使わない
- **行間**: body line-height 1.75
- **テキストを無駄に薄くしない**。slate-400以下 / #999以下は極力使わない
- **スコア数値**: リスクレベルに応じた色（赤/黄/緑）で表示
- **判定テキスト**: 色なし、font-bold のみ
- **レーダーチャートではなく横棒グラフ**（5軸: 運営実績・法的表記・インフラ・外部評判・利用者の声）
- 参考デザイン: en-hyouban.com, openwork.jp, minhyo.jp, jobtalk.jp, tabelog.com

## 共通設定の定義場所

| 設定 | 定義場所 | 説明 |
|------|----------|------|
| CSSテーマトークン | `globals.css` `@theme inline` | `--color-heading/label/body/muted/page` → Tailwindユーティリティ `text-heading` 等に変換 |
| `.card` クラス | `globals.css` | `background: #fff; border: 2px solid #d1d5db; border-radius: 12px;` |
| Dトークン（JS） | `constants.ts` `D` | ブランドカラー・リスク色・テキスト階層。TOPページのinline styleで使用 |
| Cトークン（JS） | `constants.ts` `C` | D互換ラッパー。contact等の旧ページで残存（移行予定） |
| RISK_CFG / SRC_CFG | `constants.ts` | リスクレベル色・情報源バッジ設定 |

## CSSテーマトークン（4段階テキスト色）

```
text-heading  #1e293b (slate-800)  見出し・タイトル
text-label    #334155 (slate-700)  ラベル・小見出し
text-body     #475569 (slate-600)  本文
text-muted    #64748b (slate-500)  補足・キャプション
bg-page       #F2F6FA              ページ背景
```

## ページ種別ごとのルール

### 1. TOPページ（`page.tsx`）
- **カラー方式**: `constants.ts` の `D` トークン → inline style
- **テキスト色**: D.h (#111), D.t (#222), D.body (#555), D.sub (#666), D.cap (#888)
- **アイコン**: react-icons（Io5, Hi2, Bs等）
- **写真**: public/img/ に配置、ヒーロー背景は写真＋暗いオーバーレイ
- **フォントサイズ**: 見出し48px・本文16px（デスクトップ）。sm:ブレークポイントでレスポンシブ

### 2. 診断結果ページ（`check/[domain]/`, `components/result/*`, `ScoreCard`）
- **カラー方式**: CSSテーマトークン → Tailwindユーティリティクラス（`text-heading`, `text-body` 等）
- **背景**: `bg-page` (#F2F6FA)
- **カード**: `.card` クラス（白背景 + グレーボーダー）
- **アイコン**: lucide-react（段階的にreact-iconsへ移行予定）
- **注意**: bg-slate-50 は bg-page と区別がつかないので使わない。区別が必要な箇所は `bg-white` を使う

### 3. 静的ページ（`privacy/`, `disclaimer/`, `tokusho/`, `contact/`）
- **レイアウト**: `StaticLayout.tsx`（ヘッダー + .card 内にコンテンツ）
- **カラー方式**: CSSテーマトークン → Tailwindユーティリティクラス
- **背景**: `bg-page`
- **既知の技術的負債**: contact/page.tsx は旧Cトークン+inline styleが残存

### 4. 検索結果ページ（`search/`）
- **カラー方式**: CSSテーマトークン → Tailwindユーティリティクラス
- **背景**: `bg-page`
- **アイコン**: lucide-react
