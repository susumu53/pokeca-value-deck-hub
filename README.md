# Pokeca Asset Research & Livedoor Auto-Publisher

ポケモンカードを**「現物オルタナティブ資産」**として定量評価（Bid/Askスプレッド、実質換金率、ボラティリティ、最大下落率、鑑定プレミアム倍率、出口別手取り差）し、**Livedoor ブログ（[`https://pokmon.doorblog.jp/`](https://pokmon.doorblog.jp/) / BlogID: `ranking000-kmxqorh8`）へ AtomPub API 経由で自動投稿**するためのリサーチ＆公開エンジンです。

## 主な特徴

- **金融指標エンジン (`src/lib/financialMetrics.ts`)**
  - ショップ売値（Ask）・フリマ中央値（Mid）・店舗最高買取額（Bid）の3軸から、**Bid/Askスプレッド率**・**実質換金率（Bid/Ask）**・**30日ボラティリティ**・**最大下落率（MDD）**を算出。
  - PSA10 / ARS10 / ARS10+ / BGS10 の鑑定プレミアム倍率と想定鑑定コスト控除後の理論裁定余地を評価。
  - Limitless TCG の大会メタ採用シェアとレギュレーション残存期間（`H / I / J`）による償還リスク分類。
- **7種の金融記事ラインナップ（曜日自動ローテーション）＋ 総合情報ダイジェスト**
  - 月: `high-value-ranking`（`高額ランキング`）— 未鑑定・PSA10・ARS10+・欧州Cardmarket比較TOP10
  - 火: `spread-exit`（`スプレッド・出口戦略`）— 売値と買値ギャップ・換金率＆フリマ6社手取り比較
  - 水: `grading-spread`（`鑑定・プレミアム分析`）— PSA10 / ARS10+ 倍率＆鑑定コスト損益分岐点
  - 木: `catalyst-watchlist`（`注目銘柄・高騰予兆`）— 大会シェア×在庫薄×欧州価格差×多系統RSSの4重シグナル
  - 金: `deck-cost-analysis`（`デッキ構築コスト`）— 環境上位デッキの最安通常版 vs フルレート予算比較
  - 土: `card-valuation`（`個別銘柄分析`）— 単一カードの徹底バリュエーション（`data/publish-history.json` 自動巡回）
  - 日: `asset-history`（`高額カード史・解説`）— 過去高額化した銘柄の5大要因と現行相場への教訓
  - 随時（手動/CLI指定）: `intel-digest`（`ニュース・環境まとめ`）— 国内外11媒体RSS/Atom・公式お知らせ・海外メタ・注目相場を1記事に集約
  - 随時（手動/CLI指定）: `deck-guide`（`デッキ解説・構築ガイド`）— 5段階構成（結論→構築意図・超幾何分布確率・不採用理由→初手妥協ライン→サイドプラン・リソース・負け筋ケア→構造別対面）＋全60枚配置学順＆優先度別カード購入リンクを自動生成（`--deck=<slug>` で指定または自動巡回）
- **国内外11媒体 多系統RSS/Atomインテリジェンス (`scripts/sync-feeds.mjs` / `src/lib/feedParserCore.mjs`)**
  - RSS 2.0 / RDF (RSS 1.0) / Shopify Atom / GoogleニュースRSSを統合し、ポケカ公式・ポケカ飯・ポケカブック・ポケカードラボ・晴れる屋2・4Gamer・インサイド・GAME Watch・ポケカ総合ニュース・note・PokéBeach（Cloudflare 403時自動フォールバック）を巡回。
  - 「ポケポケ」・競艇等スパム・法務NG語句を自動除外し、URL/タイトル重複排除後に `src/data/liveFeedsSnapshot.json` へ蓄積。
- **独自の日次価格ログ蓄積 (`data/daily-price-log.json`)**
  - `npm.cmd run sync:log`（または `sync:all`）で Yahoo!実測価格・在庫数・TCGdex欧州相場を日次蓄積（最大90日）。
- **ハイブリッド記事生成 (`src/blog/geminiEnhancer.ts`)**
  - 価格・表・チャート・PR表記・免責はTypeScriptで100%厳密生成。
  - `GEMINI_API_KEY` が設定されている場合のみ市況解説コラムを Gemini API で補強し、未設定またはAPI異常時は費用0円のルールベース解説へ自動フォールバックします。
- **法務・コンプライアンス自動検証 (`src/blog/compliance.ts`)**
  - 景品表示法（ステマ規制）PR表記・金商法配慮免責・公式画像非転載・断定煽り表現ブロックを投稿前に自動検証します。

---

## GitHub Actions による毎日自動投稿（JST 08:00・推奨）

Livedoor AtomPub API は海外クラウドIP制限がないため、GitHub Actions（`.github/workflows/livedoor-auto-publish.yml`）から PC の電源状態に関係なく毎日自動投稿できます。

GitHub リポジトリの `Settings > Secrets and variables > Actions` に以下を登録してください：

- **必須**: `LIVEDOOR_ID`（ライブドアID）, `LIVEDOOR_API_KEY`（管理画面で発行した AtomPub APIキー）
- **設定済み/任意**: `LIVEDOOR_BLOG_ID`（既定 `ranking000-kmxqorh8`）, `LIVEDOOR_BLOG_URL`（既定 `https://pokmon.doorblog.jp/`）, `GEMINI_API_KEY`, `YAHOO_APP_ID`, `YAHOO_REFERER`, `VALUECOMMERCE_SID`, `VALUECOMMERCE_PID`, `NEXT_PUBLIC_AMAZON_ASSOCIATE_TAG`

Actions タブの `Livedoor Auto Publish Pokeca Financial Blog` → `Run workflow` から手動で記事種別や `dry-run` / `draft` / `publish` を指定してテスト実行も可能です。

---

## ローカル PC セットアップ＆実行手順（Windows PowerShell / `.bat`）

### 1. 依存パッケージのインストール
```powershell
npm.cmd install
```

### 2. `.env.local` の設定
`.env.example` を参考に、`.env.local` へ Livedoor 認証情報を追記してください（既存の `YAHOO_APP_ID` 等がある場合は消さずに追記してください）。

```env
LIVEDOOR_BLOG_ID=ranking000-kmxqorh8
LIVEDOOR_BLOG_URL=https://pokmon.doorblog.jp/
LIVEDOOR_ID=あなたのlivedoor ID
LIVEDOOR_API_KEY=あなたのAtomPub用APIキー

# 任意（未設定でも0円ルールベース解説で動作します）
GEMINI_API_KEY=
```

### 3. AtomPub 接続テスト
```powershell
npm.cmd run livedoor:check
```
またはプロジェクト直下の `ポケカ接続テスト.bat` をダブルクリックします。

### 4. ローカルHTMLプレビュー生成（投稿なし）
```powershell
npm.cmd run blog:generate -- --type=auto
npm.cmd run blog:generate -- --type=intel-digest --no-ai
npm.cmd run blog:generate -- --type=deck-guide --deck=dragapult-ex --no-ai
npm.cmd run blog:generate -- --type=card-valuation --card=sv8a-217-umbreon-sar
```
`--no-ai` を付与すると Gemini API を呼ばず、トークン消費ゼロのルールベース解説のみで高速生成します。
生成されたHTMLは `preview/latest-article.html` に保存され、ブラウザで確認できます。

### 5. Livedoor への手動投稿・ローカル定時実行
```powershell
# 送信直前までの完全シミュレーション（投稿しない）
npm.cmd run blog:publish -- --dry-run

# 下書き保存（draft）として送信
npm.cmd run blog:publish -- --draft

# 即時公開（デフォルト publish=true）
npm.cmd run blog:publish

# 最新データの同期を実行してから即時公開
npm.cmd run blog:auto
```
ローカルからワンクリックで投稿したい場合は `ポケカブログ自動投稿.bat`、PC側でも毎日 08:00 に実行したい場合は `毎日自動投稿を登録.bat` を使用できます。

---

## ホームページ風メニュー・デザイン適用 (`templates/`)

```powershell
# 最新カテゴリURLを取得してメニュータグ・CSSを再生成
npm.cmd run blog:menu
```

生成されたファイルをライブドアブログ管理画面へ貼り付けると、ホームページ風の2段グローバルメニューが有効になります：
1. **PC用CSS**: `デザイン/PC` > `カスタマイズ` > `スタイルシート(CSS)` の最下部に `templates/blog_custom_style.css` を追記
2. **PC用メニューHTML**: `デザイン/PC` > `カスタマイズ` の「トップページ」「個別記事ページ」「カテゴリアーカイブ」にあるブログタイトル直下へ `templates/global_nav_menu.html` を貼付
3. **スマホ用メニューHTML**: `デザイン/スマホ` > `レイアウト` > 上部フリーエリアへ `templates/mobile_header_menu.html` を貼付

---

## テスト・検証コマンド
```powershell
npm.cmd test
npm.cmd run lint
```
