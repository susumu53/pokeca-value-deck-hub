# Pokeca Value & Deck Hub

ポケモンカードの **「3軸価格相場・鑑定グレード比較（価値）」** と **「環境最強デッキ・実質最安構築予算（デッキ）」** を単一データベースで統合したハイブリッド情報サイトのMVP実装です。

## 主な機能
- **高額取引・高騰ランキング (`/ranking`)**: ショップ販売最安値・フリマ成約中央値・店舗最高買取額の3軸比較。未鑑定 / PSA10 / ARS10 / ARS10+ / BGS10 切替および「競技採用需要」「コレクター人気」などの要因フィルタ。
- **カード詳細・出口手取りシミュレーター (`/cards/[id]`)**: 30日3軸価格推移SVGチャート、同名別レアリティ比較、採用環境デッキ一覧、Yahoo!フリマ(5%)〜メルカリ(10%)・宅配買取の手取り差額比較。
- **強いデッキ集 ＆ 所持差分予算計算 (`/decks`, `/decks/[slug]`)**: 全60枚レシピに対して「最安通常版 ⇄ 最高レア」切替と手持ちカード除外による不足購入予算のリアルタイム算出。
- **カスタムレシピ予算試算 (`/calculator`)**: テキスト入力によるレギュレーション検証＆最安コスト算出。
- **法務・規約・SEO防衛ライン (`/legal`, `sitemap.ts`)**:
  - 公式カード画像の無断転載・直リンクなし（公式検索へのテキストリンクのみ）。
  - 景品表示法（ステマ規制）PR表記＆オンラインオリパ非掲載。
  - データ未充足ページの自動 `noindex, follow` 付与と `sitemap.xml` 除外（`src/lib/seoGate.ts`）。

## ローカル開発・検証・GitHub Pages デプロイ (Windows PowerShell)
```powershell
npm.cmd install
npm.cmd test
npm.cmd run lint
$env:NEXT_PUBLIC_BASE_PATH="/pokeca-value-deck-hub"; $env:NEXT_PUBLIC_SITE_URL="https://susumu53.github.io/pokeca-value-deck-hub"; npm.cmd run build
npm.cmd run deploy
```

※ GitHub Actions を使用する場合は、`gh auth refresh -s workflow` でワークフロー権限を付与したうえで `docs/github-actions-deploy.yml.example` を `.github/workflows/deploy.yml` に配置してください。

## 本番価格・商品画像の自動取得（楽天市場API / CSV連携）
初期状態では MVP 検証用のダミー価格（`// DUMMY DATA`）を表示しています。実在ショップの販売最安値・商品サムネイル画像・根拠URLを取得するには、以下の手順を実行してください。

1. [楽天ウェブサービス](https://webservice.rakuten.co.jp/) で無料・審査不要の `Application ID` を発行します。
2. `.env.example` を `.env.local` にコピーし、`RAKUTEN_APP_ID`（任意で `RAKUTEN_AFFILIATE_ID`、`NEXT_PUBLIC_AMAZON_ASSOCIATE_TAG`）を設定します。
3. 実価格＆画像を同期し、ビルド・再デプロイします：
```powershell
npm.cmd run sync:rakuten
$env:NEXT_PUBLIC_BASE_PATH="/pokeca-value-deck-hub"; $env:NEXT_PUBLIC_SITE_URL="https://susumu53.github.io/pokeca-value-deck-hub"; npm.cmd run build
npm.cmd run deploy
```
※ 手動調査や買取表を反映したい場合は、`data/manual-price-overrides.csv` を編集して `npm.cmd run sync:csv` を実行してください。

## 本番データ連携への差し替えアーキテクチャ
`src/lib/repository.ts` が UI・計算ロジックとデータソースの唯一の境界になっています。CardBase API や Cloudflare D1 へ完全移行する場合は `repository.ts` の取得関数のみを差し替えてください。
