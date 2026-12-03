# Pokeca Asset Research & Seesaa Auto-Publisher

ポケモンカードを**「現物オルタナティブ資産」**として定量評価（Bid/Askスプレッド、実質換金率、ボラティリティ、最大下落率、鑑定プレミアム倍率、出口別手取り差）し、**Seesaaブログ（[`https://syoshinsya2525.seesaa.net/`](https://syoshinsya2525.seesaa.net/)）へ XML-RPC API 経由で自動投稿**するためのリサーチ＆公開エンジンです。

## 主な特徴

- **金融指標エンジン (`src/lib/financialMetrics.ts`)**
  - ショップ売値（Ask）・フリマ中央値（Mid）・店舗最高買取額（Bid）の3軸から、**Bid/Askスプレッド率**・**実質換金率（Bid/Ask）**・**30日ボラティリティ**・**最大下落率（MDD）**を算出。
  - PSA10 / ARS10 / ARS10+ / BGS10 の鑑定プレミアム倍率と想定鑑定コスト控除後の理論裁定余地を評価。
  - Limitless TCG の大会メタ採用シェアとレギュレーション残存期間（`H / I / J`）による償還リスク分類。
- **4種の金融記事ラインナップ（曜日自動ローテーション）**
  - `daily-market`（月・木）→ カテゴリ `市況レポート`
  - `card-valuation`（火・金・日）→ カテゴリ `個別銘柄分析`（`data/publish-history.json` により未投稿・最古銘柄を自動巡回）
  - `grading-spread`（水）→ カテゴリ `鑑定・プレミアム分析`
  - `exit-strategy`（土）→ カテゴリ `出口戦略・流動性`
- **ハイブリッド記事生成 (`src/blog/geminiEnhancer.ts`)**
  - 価格・表・チャート・PR表記・免責はTypeScriptで100%厳密生成。
  - `GEMINI_API_KEY` が設定されている場合のみ市況解説コラムを Gemini API で補強し、未設定またはAPI異常時は費用0円のルールベース解説へ自動フォールバックします。
- **法務・コンプライアンス自動検証 (`src/blog/compliance.ts`)**
  - 景品表示法（ステマ規制）PR表記・金商法配慮免責・公式画像非転載・断定煽り表現ブロックを投稿前に自動検証します。

---

## セットアップ手順（Windows PowerShell）

### 1. 依存パッケージのインストール
```powershell
npm.cmd install
```

### 2. `.env.local` の設定
`.env.example` を参考に、`.env.local` へ Seesaa 認証情報を追記してください（既存の `YAHOO_APP_ID` 等がある場合は消さずに追記してください）。

```env
SEESAA_BLOG_ID=4681940
SEESAA_BLOG_SUBDOMAIN=syoshinsya2525
SEESAA_RPC_URL=https://blog.seesaa.jp/rpc
SEESAA_EMAIL=あなたのSeesaa登録メールアドレス
SEESAA_PASSWORD=あなたのSeesaaログインパスワード

# 任意（未設定でも0円ルールベース解説で動作します）
GEMINI_API_KEY=
```

> **推奨準備（Seesaa管理画面）**  
> Seesaa管理画面の「カテゴリ設定」であらかじめ以下の4カテゴリを作成しておくと、自動投稿時に該当カテゴリへ自動で紐付けられます：
> - `市況レポート`
> - `個別銘柄分析`
> - `鑑定・プレミアム分析`
> - `出口戦略・流動性`

### 3. XML-RPC 接続テスト
```powershell
npm.cmd run seesaa:check
```

### 4. ローカルHTMLプレビュー生成（投稿なし）
```powershell
# 自動ローテーション（現在日付ベース）
npm.cmd run blog:generate -- --type=auto

# 種類を指定して生成
npm.cmd run blog:generate -- --type=daily-market --no-ai
npm.cmd run blog:generate -- --type=card-valuation --card=sv8a-217-umbreon-sar
```
生成されたHTMLは `preview/latest-article.html` に保存され、ブラウザで直接確認できます。

### 5. Seesaa への自動投稿実行
```powershell
# 送信直前までの完全シミュレーション（投稿しない）
npm.cmd run blog:publish -- --dry-run

# 下書き保存（draft）として送信
npm.cmd run blog:publish -- --draft

# 即時公開（デフォルト publish=true）
npm.cmd run blog:publish

# 最新データの同期（TCGdex / Limitless / RSS / Yahoo!）を実行してから即時公開
npm.cmd run blog:auto
```

---

## 方法A：Windows ローカル自動投稿（推奨・実績あり）

Seesaa 側のサーバーは海外クラウドIP（GitHub Actions 等）からの `/rpc` アクセスを `403 Forbidden` で遮断する場合があるため、日本国内の Windows PC から実行する運用を推奨します。

### ワンクリック実行（`.bat` ファイル）
1. **`ポケカ接続テスト.bat`**: `.env.local` の認証確認・BlogID（`4681940`）およびカテゴリ一覧を確認します。
2. **`ポケカブログ自動投稿.bat`**: 最新データ同期（`sync:all`）→ 記事生成 → `https://syoshinsya2525.seesaa.net/` へ即時公開し、`logs/autopost-YYYY-MM-DD.log` にログを残します。
3. **`毎日自動投稿を登録.bat`**: Windows タスクスケジューラに **`PokecaSeesaaAutoPost`**（毎日 08:00 JST・スリープ復帰後キャッチアップ有効）を登録します。解除したい場合は `scripts/unregister-windows-task.ps1` を実行してください。

---

## GitHub Actions ワークフロー（参考・停止推奨）

`.github/workflows/seesaa-auto-publish.yml` はデータ同期・テストまでを自動実行できますが、Seesaa XML-RPC が海外IPを403ブロックする環境では最終ステップが失敗します。ローカル（方法A）で運用する場合は、毎日のエラー通知を防ぐため GitHub リポジトリの `Actions > Seesaa Auto Publish Pokeca Financial Blog > ... > Disable workflow` で定期実行を無効化してください。

---

## テスト・検証コマンド
```powershell
npm.cmd test
npm.cmd run lint
```
