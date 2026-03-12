# RISK SCANNER - 開発ガイド

## importパス規約

`@/*` → `./src/*` エイリアス（tsconfig.json で定義）

```ts
import { calcScore } from "@/lib/scoring";
import { ScoreCard } from "@/components/ScoreCard";
```

## 共通ユーティリティ関数

### API セキュリティ（`lib/api-security.ts`）
| 関数 | 説明 |
|------|------|
| `checkOrigin(req): NextResponse \| null` | CORS不可なら403を返す。許可ならnull |
| `getClientIP(req): string` | 信頼できるIPアドレスを取得（Cloudflare/X-Real-IP対応） |
| `isAllowedOrigin(req): boolean` | オリジンが許可リストに含まれるか判定 |

### APIエラー（`lib/api-error.ts`）
| 関数 | 説明 |
|------|------|
| `apiError(code, message, status): NextResponse` | 統一JSON形式のエラーレスポンス |

### ドメイン処理（`lib/domain.ts`）
| 関数 | 説明 |
|------|------|
| `looksLikeDomain(s): boolean` | ドメインっぽい文字列かどうかを判定 |
| `parseDomain(raw): DomainInfo` | URLをドメインに変換・Punycode検出・偽装警告 |
| `kokusenCheck(d): KokusenResult` | 国民生活センター注意喚起リストをチェック |

### フォーマット（`lib/format.ts`）
| 関数 | 説明 |
|------|------|
| `timeAgo(ts): string` | タイムスタンプを相対時間表記に変換（例: "3分前"） |

### スコアリング（`lib/scoring.ts`）
| 関数 | 説明 |
|------|------|
| `calcScore(ai, rdap, kokusen, server, reviews, isPunycode, sslInfo?, safeBrowsing?, threatRiskScore?)` | 0-100点のスコアを算出 |
| `scoreComment(score, risk, aiVerdict): string` | スコア値から日本語判定文を生成 |

### 5軸スコア（`lib/calc-axes.ts`）
| 関数 | 説明 |
|------|------|
| `calcAxes(ai, rdap, server, scoring, reviews, sslType?)` | 5軸スコア算出（AxisWithDetails[]） |
| `calcAxesValues(ai, rdap, server, scoring, reviews, sslType?)` | 5軸の数値配列を返す |

### 外部データ取得
| 関数 | ファイル | 説明 |
|------|----------|------|
| `fetchRdap(domain)` | `lib/rdap.ts` | RDAPからドメイン登録情報を取得（日本はjprs.jp） |
| `fetchServerInfo(domain)` | `lib/server-info.ts` | ip-api.comからIP地理情報を取得 |
| `checkSSL(domain)` | `lib/ssl-check.ts` | TLS接続でSSL証明書情報を取得（EV/OV/DV/invalid判定） |
| `fetchSiteContent(domain)` | `lib/site-fetch.ts` | HTML取得・特商法リンク抽出（SSRF対策・エンコーディング検出） |
| `scanThreats(rawHtml, domain, redirectUrl, hasSSL)` | `lib/threat-scan.ts` | HTML解析で脅威検出（リダイレクト/難読化JS/隠しiframe等） |
| `checkSafeBrowsing(domain)` | `lib/safe-browsing.ts` | 常にsafe=true（コスト理由で無効） |
| `analyzeWithAI(domain, siteHtml?)` | `lib/ai-analyze.ts` | Claude Sonnet 4 API（web_search最大2回）で分析 |
| `verifyTurnstile(token)` | `lib/turnstile.ts` | Cloudflare Turnstileトークン検証 |

## 定数一覧（`lib/constants.ts`）

### デザイントークン
| 定数 | 説明 |
|------|------|
| `D` | 統合デザイントークン（primary/bg/h/t/body/cap/danger/warn/safe） |
| `C` | D互換ラッパー（旧ページ用、移行予定） |

### リスク・情報源設定
| 定数 | 説明 |
|------|------|
| `RISK_CFG` | リスクレベル別の色・ラベル・アイコン定義（high/medium/low） |
| `SRC_CFG` | 情報源バッジ設定（kokusen/community/rdap/server/web/site/ai/ssl/safebrowsing） |
| `VERDICTS` | ユーザー投票の判定オプション（safe/danger） |
| `REASON_TAGS` | レビュー理由タグ（danger/safe別） |

### 信頼性・制限値
| 定数 | 説明 |
|------|------|
| `TRUSTED_SFX` | 信頼性の高いTLD配列（co.jp, or.jp, go.jp, ac.jp, ne.jp） |
| `RISKY_TLDS` | リスクが高いTLD配列（xyz, top, info, click, loan等） |
| `SIMILAR` | 代替サービス提案リスト（ScamAdviser, gred等） |
| `DAILY_LIMIT` | 1IP1日あたりの無料診断回数上限（3） |
| `CACHE_TTL_MS` | キャッシュ有効期限（90日） |

## データストア関数（`lib/store.ts`）

Supabase接続時はDBを使用、未接続時はインメモリフォールバック。

### キャッシュ
| 関数 | 説明 |
|------|------|
| `getCached(domain)` | ドメインのキャッシュ結果を取得 |
| `setCached(domain, result)` | キャッシュを保存 |
| `isCacheStale(cached)` | キャッシュが90日以上古いか判定 |
| `searchCachedDomains(query)` | キーワードで診断済みドメイン検索 |
| `getRecentDomains(limit?)` | 最近の診断をタイムスタンプ付きで返す |
| `getRecentResults(limit?)` | フルペイロード付きで返す（トップページ用） |

### レビュー
| 関数 | 説明 |
|------|------|
| `getReviews(domain)` | ドメインのレビュー一覧を取得（最新順・200件まで） |
| `addReview(domain, entry)` | レビューを追加して更新済み一覧を返す |

### レート制限
| 関数 | 説明 |
|------|------|
| `checkRateLimit(ip, maxPerDay)` | IPの本日利用回数が上限に達したか判定 |
| `incrementRateLimit(ip)` | IPの本日利用回数をインクリメント |

## 型定義

### `lib/scoring.ts`
| 型 | 説明 |
|----|------|
| `Signal` | スコア要因（label/effect/color/src/hard?） |
| `ScoringResult` | スコア算出結果（finalScore/finalRisk/signals/hardRule） |
| `RdapData` | ドメイン登録情報（registered/ageDays/ageYears/registrar/status/tld） |
| `ServerData` | IPアドレスベース情報（country/countryCode/region/city/isp/org/as） |
| `ReviewEntry` | ユーザーレビュー（verdict/reasons/comment/ts/rating?/nickname?/relationship?） |
| `Alternative` | 代替サービス提案（name/url/desc/reason/af?） |
| `AiResult` | AI分析結果（domain/verdict/summary/tokushoho/ssl/checks/warnings/tips等） |

### `lib/calc-axes.ts`
| 型 | 説明 |
|----|------|
| `AxisDetail` | 評価要因詳細（factor/value/effect） |
| `Axis` | 軸スコア（label/value） |
| `AxisWithDetails` | 詳細付き軸（label/value/details[]） |

### `lib/ssl-check.ts`
| 型 | 説明 |
|----|------|
| `SSLInfo` | SSL証明書情報（valid/issuer/subject/type/expires/daysUntilExpiry/protocol） |

### `lib/threat-scan.ts`
| 型 | 説明 |
|----|------|
| `ThreatFinding` | 脅威検出結果（type/label/detail/severity） |

### `lib/safe-browsing.ts`
| 型 | 説明 |
|----|------|
| `SafeBrowsingResult` | Safe Browsing結果（safe/threats[]） |

## UIコンポーネント

### メインコンポーネント
| コンポーネント | ファイル | 説明 |
|--------------|----------|------|
| `ScoreCard` | `components/ScoreCard.tsx` | 診断結果メインカード（ヘッダー・タブ・スコア表示） |
| `SiteHeader` | `components/SiteHeader.tsx` | サイトヘッダー |
| `SiteFooter` | `components/SiteFooter.tsx` | サイトフッター |
| `StaticLayout` | `components/StaticLayout.tsx` | 静的ページ用レイアウト |
| `Turnstile` | `components/Turnstile.tsx` | Cloudflare Turnstileウィジェット |

### 結果タブ（`components/result/`）
| コンポーネント | 説明 |
|--------------|------|
| `OverviewTab` | 概要（調査レポート・スコアバー・判定データ） |
| `RadarChart` | 5軸横棒グラフ（ScoreBarPanel） |
| `DetailCheckTab` | 6項目チェック詳細 + 脅威スキャン結果 |
| `ReviewTab` | ユーザーレビュー（星評価・投稿フォーム）+ Web上の声 |
| `OperatorTab` | 運営者情報（企業名・住所・SSL詳細） |
| `SimilarTab` | 代替サービス提案 + 外部ツール |

### 汎用UIパーツ（`components/ui/`）
| コンポーネント | 説明 |
|--------------|------|
| `Section` | セクション見出し |
| `DataRow` | ラベル・値・ソース表示行 |
| `SrcBadge` | 情報源バッジ（RDAP/AI/Web等） |
| `RiskLabel` | リスクレベル表示（要注意/注意/問題なし） |
| `InfoTip` | ホバー情報ツールチップ |

## テストの書き方

テストランナー: **Vitest**

```bash
npm test          # 単一実行
npm run test:watch # ウォッチモード
```

### ファクトリ関数（`scoring.test.ts`）

```ts
function makeAi(overrides: Partial<AiResult> = {}): AiResult { ... }
function makeRdap(overrides: Partial<RdapData> = {}): RdapData { ... }
function makeReview(verdict: string): ReviewEntry { ... }
```

### テストパターン

- **ハードルール**: 国民生活センター/Safe Browsing → 95点確定
- **ベーススコア**: 加減算の個別効果を検証
- **境界値**: TLD・ドメイン年齢・SSL・運営者情報の組み合わせ

### モック（`store.test.ts`）

```ts
vi.resetModules()  // Supabase envを未設定にしてインメモリモード強制
```

`makeCachedResult()` ファクトリでキャッシュ結果ダミーを生成。

### テストファイル一覧
| ファイル | テスト対象 |
|---------|-----------|
| `lib/scoring.test.ts` | スコアリングロジック |
| `lib/store.test.ts` | データストア（インメモリモード） |
| `lib/domain.test.ts` | ドメイン解析・国民生活センターチェック |
| `lib/rate-limit.test.ts` | レート制限ロジック |

## APIルート共通パターン

全APIルートで共通のフロー:

```ts
// 1. CORS チェック
const blocked = checkOrigin(req);
if (blocked) return blocked;

// 2. リクエスト処理
const body = await req.json();

// 3. バリデーション → apiError で統一エラー返却
if (!valid) return apiError("INVALID_INPUT", "...", 400);

// 4. 処理実行
// 5. NextResponse.json() で返却
```

### デモモード

`ANTHROPIC_API_KEY` が未設定または `"sk-ant-REPLACE_ME"` の場合、ダミーデータを返却。
開発時はenv不要で動作する。

## スクリプト

```bash
npm run dev        # 開発サーバー（Next.js）
npm run build      # 本番ビルド
npm run start      # 本番実行
npm test           # Vitest 単一実行
npm run test:watch # Vitest ウォッチモード
```
