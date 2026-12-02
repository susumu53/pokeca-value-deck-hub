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

## 本番データ連携への差し替え方法
現在の `src/data/` 配下のデータには `// DUMMY DATA` を明記しています。本番運用時は `src/lib/repository.ts` の取得関数のみを CardBase API / 楽天市場・Yahoo!ショッピングAPI / 提携ショップCSV / Cloudflare D1 へ差し替えることで UI・計算ロジックをそのまま移行できます。
