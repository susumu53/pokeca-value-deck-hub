# ポケカ資産リサーチ（Livedoorブログ自動投稿エンジン）設計書

**作成日**: 2026-12-03  
**ターゲットブログ**: `https://pokmon.doorblog.jp/`（ブログID: `ranking000-kmxqorh8`）  
**プロジェクト名**: Pokeca Asset Research & Livedoor Auto-Publisher  

---

## 1. コンセプトとポジショニング

ポケモンカードを単なる「ホビー」や「主観的な値上がり予想」としてではなく、**「現物オルタナティブ資産（オルタナティブ投資対象）」**として定量評価し、その資産価値・流動性・リスク・出口戦略を伝える自動運用ブログを構築する。

### 金融アナリティクス指標（5つの評価軸）
1. **3軸価格とBid/Askスプレッド**:
   - `Ask`（ショップ販売最安値）、`Mid`（フリマ成約中央値）、`Bid`（店舗最高買取額）を分離取得。
   - **スプレッド率**: `(Ask - Bid) / Ask` により取引摩擦コストを可視化。
   - **実質換金率（Liquidation Ratio）**: `Bid / Ask` により即時キャッシュ化効率を算出。
2. **価格変動リスク（Volatility & Max Drawdown）**:
   - 30日価格推移（`priceHistory30d`）から期間リターン標準偏差（ボラティリティ%）とピークからの最大下落率（MDD%）を算出し、リスク調整スコアを評価。
3. **鑑定グレード・プレミアム（PSA10 / ARS10 / ARS10+ / BGS10）**:
   - 未鑑定Mid比のプレミアム倍率、および想定鑑定コスト（PSA目安 5,500円 / ARS目安 4,500円 / BGS目安 7,000円）控除後の理論裁定余地を参考試算。
4. **レギュレーション償還リスクと競技需要**:
   - スタンダード有効マーク（`ACTIVE_STANDARD_MARKS` = `H / I / J / BASIC_ENERGY`）および Limitless TCG の大会採用シェアから、競技需要の持続性（H落ち警戒・中期安定・長期現行・コレクター独立）を評価。
5. **出口戦略・実質手取り比較**:
   - フリマ6プラットフォーム（Yahoo!フリマ 5%〜メルカリ 10%）の手数料・送料・振込手数料控除後の実質手取りと、店舗最高買取額を比較し最適売却ルートを提示。

---

## 2. システムアーキテクチャ

```text
[1. ライブデータ同期層] (scripts/sync-*.mjs)
  ├── TCGdex API (日本語カード・Cardmarket相場)
  ├── Limitless TCG API (大会環境メタシェア)
  ├── 国内メディア公式RSS (ポケカ飯・ポケカブック)
  ├── Yahoo!ショッピングAPI / 楽天API / 手動CSV (実売価格・在庫・サムネイル)
  └── src/data/logicalCards.ts, physicalCards.ts (シードマスタ // DUMMY DATA 含む)
        │
        ▼
[2. 金融分析エンジン] (src/lib/financialMetrics.ts + payoutSimulator.ts + ranking.ts)
  └── 銘柄プロファイル生成・市場指数サマリー集計・セクター別騰落分析
        │
        ▼
[3. ハイブリッド記事生成 & コンプライアンス層] (src/blog/)
  ├── geminiEnhancer.ts : GEMINI_API_KEY 設定時は市況解説をAI補強 / 未設定時は0円ルールベース生成
  ├── htmlTemplates.ts  : ブログ向けインラインCSS完結型HTML・比較表・CSSバーチャート
  ├── articleGenerator.ts : 4種の金融レポート生成 (daily-market / card-valuation / grading-spread / exit-strategy)
  ├── compliance.ts     : 景表法PR表記・非公式免責・金商法配慮・NG煽り表現バリデーター
  └── publishHistory.ts : data/publish-history.json による重複投稿防止・自動ローテーション選定
        │
        ▼
[4. Livedoor AtomPub 自動投稿層] (src/blog/livedoorAtomPub.ts)
  ├── https://livedoor.blogcms.jp/atompub/ranking000-kmxqorh8/article
  ├── HTTP Basic Auth (LIVEDOOR_ID / LIVEDOOR_API_KEY)
  ├── <category term="..." /> (カテゴリ自動設定)
  └── <app:control><app:draft>no|yes</app:draft></app:control>
```

---

## 3. 記事ラインナップ（曜日自動ローテーション全7種＋互換2種）

| 種別キー | カテゴリ名 | 配信曜日（JST自動判定） | 主な内容 |
| :--- | :--- | :--- | :--- |
| `high-value-ranking` | `高額ランキング` | 月 | 未鑑定Ask/Bid・PSA10・ARS10+・欧州Cardmarket価格比較TOP10＋横断裏取りリンク |
| `spread-exit` | `スプレッド・出口戦略` | 火 | 売値と買値ギャップ・換金率TOP/ワースト、フリマ6社 vs 店舗買取の実質手取り比較 |
| `grading-spread` | `鑑定・プレミアム分析` | 水 | PSA10 / ARS10 / ARS10+ / BGS10 倍率ランキングと鑑定コスト控除後の理論裁定余地 |
| `catalyst-watchlist` | `注目銘柄・高騰予兆` | 木 | 競技需要×供給タイト×欧州価格差×公式RSS熱量の4重定量シグナル＋新弾高レア比率 |
| `deck-cost-analysis` | `デッキ構築コスト` | 金 | 環境6デッキの最安通常版 vs フルレート構築費用・勝率単価・高額ボトルネックTOP2 |
| `card-valuation` | `個別銘柄分析` | 土 | 単一カードの徹底バリュエーション＋TCGdex性能＆Cardmarket比較＋11サイト裏取りリンク |
| `asset-history` | `高額カード史・解説` | 日 | 過去高額化した7ケースの5大金融ファクター分析と現行関連銘柄の比較 |

※ 互換種別として `daily-market`（`市況レポート`）・`exit-strategy`（`出口戦略・流動性`）もCLIから指定可能。また `data/daily-price-log.json` に日次の実測価格・在庫数・Cardmarketトレンド（最大90日）を蓄積する。

---

## 4. 法務・コンプライアンス・データ透明性方針

1. **金融商品取引法・投資助言リスクの回避**:
   - ポケモンカードは金商法上の有価証券ではなく「現物資産・コレクターズアイテム」の市場データ分析であることを明記する。
   - 「必ず儲かる」「確実に値上がり」「元本保証」等の断定・煽り表現はコンプライアンスバリデーターで強制ブロックする。
2. **景品表示法（ステマ規制）対応**:
   - 全記事のファーストビューにPR・アフィリエイト広告利用の明示ボックスを配置する。
   - オンラインオリパ等の高リスク案件は取り扱わない。
3. **著作権・公式利用規約の遵守**:
   - 株式会社ポケモン公式サイトのカード画像やロゴは一切転載・直リンクしない。
   - ビジュアル確認は公式サイト検索へのテキストリンクのみ、またはYahoo!/楽天APIが正規に提供する商品サムネイル（出典注記付き）のみを使用する。
4. **実測データと参考試算値の明確な区別**:
   - Yahoo!ショッピングAPI / 楽天API / 手動CSV から取得した実測値と、MVPシード試算値（`// DUMMY DATA`）をデータソースラベルおよび免責欄で明示する。
