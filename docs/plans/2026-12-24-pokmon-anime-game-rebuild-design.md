# `https://pokmon.doorblog.jp/` アニメ×ゲーム（ポケカ統合）再構築 設計書

- **作成日**: 2026-12-24（改訂：ゲーム配信者起点カテゴリー構成・調査レポート反映）
- **対象ブログ**: `https://pokmon.doorblog.jp/`
- **参照資料**:
  - [アニメランキングの情報ソース調査.md](file:///c:/Users/user/Desktop/animegame/アニメランキングの情報ソース調査.md)
  - [ゲーム配信データ情報源の調査.md](file:///c:/Users/user/Desktop/animegame/ゲーム配信データ情報源の調査.md)
- **既存稼働基盤**: `susumu53/pokeca-value-deck-hub`（GitHub Actions 経由・Livedoor AtomPub 自動投稿）

---

## 1. 再構築の目的と基本方針

### 1.1 現状（確認済み）
- **対象ブログ**: `https://pokmon.doorblog.jp/`
  - Livedoor Blog ID: `ranking000-kmxqorh8`
  - 数値 `blog_id`: `8768335`
  - Livedoor ID: `ranking000`
- **現行タイトル・説明**: 「ポケモンカードで金儲け」／投資対象としてのポケモンカードを紹介
- **現行自動化**: `susumu53/pokeca-value-deck-hub` の `.github/workflows/livedoor-auto-publish.yml` により毎日 JST 08:00（UTC `0 23 * * *`）に AtomPub API で自動投稿稼働中
- **既存資産**: 既存10カテゴリ・30記事以上が公開済み。TCGdex / Limitless TCG / BOOKOFF買取 / Yahoo!ショッピングAPI / ポケカ11媒体RSS / `data/daily-price-log.json` / 金融指標エンジン / Vitestテスト群 / GitHub Secrets が稼働中

### 1.2 再構築ゴール
既存のドメイン評価・公開済みURL・GitHub Secrets を 100% 活かしたまま、**「アニメ × ゲーム（配信者話題起点＋ポケカ・TCG統合）」総合エンタメメディア**へ無停止リニューアルする。

- **アニメ投稿**: [アニメランキングの情報ソース調査.md](file:///c:/Users/user/Desktop/animegame/アニメランキングの情報ソース調査.md) の「A. 商用・国内メイン構成」に完全準拠。
- **ゲーム投稿**: [ゲーム配信データ情報源の調査.md](file:///c:/Users/user/Desktop/animegame/ゲーム配信データ情報源の調査.md) に完全準拠し、**ゲーム配信者の話題から「人気のゲーム」「やってみたいゲーム」「面白いゲーム（隠れた良ゲー含む）」を発見する3切り口**を軸に構成。
- **ポケモンカード統合**: 独立テーマではなく **「ゲーム」柱の統合コーナー** として夜便ローテーションへ組み込む。

### 1.3 リポジトリ統合方針

| 案 | 構成 | メリット | トレードオフ |
| :--- | :--- | :--- | :--- |
| **案1（推奨）** | **単一モノレポ統合（`susumu53/pokeca-value-deck-hub` を拡張）** | 別リポジトリからの二重投稿・コミット競合事故を完全に防止。既存ポケカ資産・テスト・`data/publish-history.json`・GitHub Secrets をそのまま継承できる。 | リポジトリ名が旧来の `pokeca-value-deck-hub` のままになる（必要なら後からリネーム可）。 |
| 案2 | 新リポジトリ（例：`susumu53/animegame-blog`）を作成し旧 workflow を停止 | リポジトリ名が実態に一致する。 | Secrets再登録、履歴・スナップショット移行、旧workflow停止漏れによる二重投稿リスクが発生する。 |

本設計では **案1（単一モノレポ統合）** を採用する。実装は専用ブランチ（`feat/anime-game-rebuild`）で行い、検証完了後に `main` へマージする。

---

## 2. 情報設計・カテゴリ＆ナビゲーション再編（SEO保全）

### 2.1 SEO保全原則
- **既存URL・既存10カテゴリは一切削除・改名しない**（404ゼロ、被リンク・インデックス評価を継承）。
- 既存ポケカ記事の内部カテゴリ名は維持しつつ、ナビゲーションと新記事ルーティングで「ゲーム（配信トレンド・ポケカ統合）」配下へ統合する。

### 2.2 2本柱＋横断のカテゴリ体系

#### アニメ柱（新規4カテゴリ）
1. `今期アニメランキング` — ベイズ平均＆マルチソースZスコア統合による独自総合TOP10
2. `アニメ最新ニュース` — 朝ダイジェスト、新番組・最終回・次期注目ウォッチ
3. `アニメ配信・放送ガイド` — しょぼいカレンダー放送表×Netflixヒット×VOD比較
4. `アニメ話題・トレンド` — ニコニココメント熱量×Netflix週間Top 10分析

#### ゲーム柱（配信者話題起点の新規3カテゴリ＋既存ポケカ10カテゴリ統合）
- **一般ゲーム（配信者話題起点の3切り口）**
  1. `配信人気ゲーム`（切り口①「人気のゲーム」— Twitch CCU/配信チャンネル数/中央値・YouTube注目配信ピックアップ［規約遵守のため独立表示］・Steam実同接比較）
  2. `やってみたい新作・体験版`（切り口②「やってみたいゲーム」— 配信者初プレイ急増・Steam新作/近日登場/無料体験版/Next Fest・国内ゲームメディア初報の波及）
  3. `隠れた名作・面白いゲーム`（切り口③「面白いゲーム」— Twitchクリップ熱量＆配信継続率×Steam `appreviewhistogram` 好評率/レビュー急増/レビュー少なめ良作発掘×Steamセールお買い得）
- **ポケカ・TCG（既存10カテゴリをゲーム内統合コーナーとして維持）**
  - `高額ランキング`（既存 `cat_281295.html`）
  - `スプレッド・出口戦略`（既存 `cat_281296.html`）
  - `鑑定・プレミアム分析`（既存 `cat_281297.html`）
  - `注目銘柄・高騰予兆`（既存 `cat_281298.html`）
  - `デッキ構築コスト`（既存 `cat_281299.html`）
  - `個別銘柄分析`（既存 `cat_281300.html`）
  - `高額カード史・解説`（既存 `cat_281302.html`）
  - `ニュース・環境まとめ`（既存 `cat_283112.html`）
  - `デッキ解説・構築ガイド`（既存 `cat_284190.html`）
  - `市況レポート`（既存 `cat_281281.html`）

#### 横断（新規1カテゴリ）
1. `週次トレンドまとめ` — 今週のアニメ×ゲーム配信トレンド×ポケカ横断総括

### 2.3 2段グローバルナビメニュー刷新案
`npm run blog:menu` で `https://pokmon.doorblog.jp/` のカテゴリURLを自動取得し、以下テンプレートを再生成する。

- 対象ファイル：`templates/global_nav_menu.html` / `templates/mobile_header_menu.html` / `templates/blog_custom_style.css` / `templates/affiliate_sidebar_widget.html`
- **上段メインナビ**:
  - `🏠 ホーム`
  - `👑 アニメランキング` → `今期アニメランキング`
  - `📺 アニメニュース` → `アニメ最新ニュース`
  - `🎬 配信・放送` → `アニメ配信・放送ガイド`
  - `🎮 配信人気ゲーム` → `配信人気ゲーム`
  - `✨ 隠れた名作・セール` → `隠れた名作・面白いゲーム`
  - `🃏 ポケカ(ゲーム統合)` → `高額ランキング`（ゲーム内TCG特集ハブ）
- **下段サブナビ**:
  - `📊 週次まとめ` → `週次トレンドまとめ`
  - `🆕 新作・体験版` → `やってみたい新作・体験版`
  - `💎 ポケカ高額TOP` → `高額ランキング`
  - `⚔️ ポケカデッキ構築` → `デッキ構築コスト`
  - `📈 ポケカ注目予兆` → `注目銘柄・高騰予兆`

### 2.4 Livedoor管理画面リブランディング手順
1. **基本設定**: ブログタイトル・説明文を「アニメ×ゲーム（配信トレンド・ポケカ統合）」総合メディア向けに更新。
2. **PC用CSS / メニュー / スマホメニュー / サイドバー**: `templates/*` を所定欄へ貼付（初回投稿で新カテゴリ作成後に `npm run blog:menu` を再実行して `cat_*.html` を確定）。
3. **コンプライアンスページ設置**: 「プライバシーポリシー・外部API出典表記・権利者削除窓口」の固定記事またはリンクを必ず配置（Twitch / YouTube / 各種規約要件）。

---

## 3. 毎日2回（朝アニメ・夜ゲーム統合）自動投稿スケジュール

GitHub Actions（`.github/workflows/livedoor-auto-publish.yml`）を 1日2回スケジュールへ拡張し、CLI/ワークフロー側へ `--slot=morning|evening|auto` を追加する。

### 3.1 朝便：JST 08:00（UTC `0 23 * * *` / `--slot=morning`）— アニメ＆総合軸

| 曜日（JST） | 記事種別 | 投稿カテゴリ | 内容 |
| :--- | :--- | :--- | :--- |
| 月 | `anime-morning-digest` | `アニメ最新ニュース` | 国内外RSSニュース＋今日/明日の国内放送ピックアップ |
| 火 | `anime-composite-ranking` | `今期アニメランキング` | ベイズ平均＆マルチソースZスコア統合 独自アニメ総合TOP10 |
| 水 | `anime-morning-digest` | `アニメ最新ニュース` | 国内外RSSニュース＋注目エピソード・話題作 |
| 木 | `anime-vod-broadcast-guide` | `アニメ配信・放送ガイド` | しょぼいカレンダー放送表×Netflixヒット×VOD比較ガイド |
| 金 | `upcoming-anime-watchlist` | `アニメ最新ニュース` | しょぼいカレンダー新番組・最終回＆次期注目アニメ特集 |
| 土 | `anime-niconico-netflix-trend` | `アニメ話題・トレンド` | ニコニココメント熱量×Netflix週間Top 10トレンド分析 |
| 日 | `weekly-anime-game-wrapup` | `週次トレンドまとめ` | アニメ×ゲーム配信トレンド×ポケカの週次横断総括 |

### 3.2 夜便：JST 20:00（UTC `0 11 * * *` / `--slot=evening`）— ゲーム統合軸（配信者起点4枠＋ポケカ統合3枠）

| 曜日（JST） | 記事種別 | 投稿カテゴリ | 構成・切り口 |
| :--- | :--- | :--- | :--- |
| 月 | `game-streamer-popular` | `配信人気ゲーム` | **切り口①「人気のゲーム」**：配信チャンネル数＆視聴者中央値で大手1人案件ノイズを除いたTOP10 ＋ YouTube国内注目配信（独立枠） ＋ Steam「見る専 vs 実プレイ」比較 |
| 火 | `game-hidden-gems-and-sales` | `隠れた名作・面白いゲーム` | **切り口③「面白いゲーム」**：Twitch配信継続率×クリップ熱量×Steam `appreviewhistogram` 好評率（レビュー50〜500件×高好評率の「隠れた良ゲー」発掘） ＋ 配信話題×Steamセールお買い得枠 |
| 水 | `game-pokeca-market` | 各既存ポケカカテゴリ | **ポケカ統合枠①**（ISO週番号 `week % 4` 巡回）：`high-value-ranking` → `catalyst-watchlist` → `grading-spread` → `spread-exit` |
| 木 | `game-want-to-play-radar` | `やってみたい新作・体験版` | **切り口②「やってみたいゲーム」**：配信者が触り始めた未発売/発売直後タイトル・Steam無料体験版/近日登場（Next Fest対応）・4Gamer/電ファミ/GAME Watch初報の波及 |
| 金 | `game-streamer-buzz-digest` | `隠れた名作・面白いゲーム` | **週末プレイ向け総まとめ**：配信者クリップ＆実況トレンド（Twitch / YouTube独立枠 / ニコニコ実況プレイ動画 / 国内ゲームメディア）＋週末セールピックアップ |
| 土 | `game-pokeca-deck` | 各既存ポケカカテゴリ | **ポケカ統合枠②**（ISO週番号 `week % 3` 巡回）：`deck-cost-analysis` → `deck-guide` → `intel-digest` |
| 日 | `game-pokeca-spotlight` | 各既存ポケカカテゴリ | **ポケカ統合枠③**（ISO週番号 `week % 3` 巡回）：`card-valuation` → `asset-history` → `high-value-report` |

#### ゲーム記事の標準テンプレート構成（全4種共通フレーム）
1. **PR表記＋リード文**（`data-compliance="pr-disclosure"` ＋ 今回の発見テーマ・基準日）
2. **定量サマリーKPI＆比較表**（配信チャンネル数・視聴者中央値・好評率・セール割引率・Steam実同接など）
3. **プラットフォーム別セクション（規約厳守・合算禁止）**
   - **Twitch集計枠**（ゲーム単位の匿名集計・クリップ人気ランキング）
   - **YouTube国内注目配信枠**（**独立セクション表示**・配信者単位・ゲーム名推定結果＋公式リンク/正規埋め込み）
   - **ニコニコ実況動画枠**（`実況プレイ動画` タグのコメント熱量）
4. **Steam実測/評価掛け合わせ＋購入・体験版・セール導線**（Steam公式URL・価格・好評率・「見る専／実プレイ／隠れた良ゲー」ラベル）
5. **関連アフィリエイト導線**（パッケージ版/周辺機器/ヘッドセット/コントローラー等のEC検索）
6. **出典クレジット・プライバシーポリシー案内・免責**（`data-compliance="media-disclaimer"`）

### 3.3 後方互換性
- 従来のポケカ全12記事種別は、CLI・`workflow_dispatch` の `--type=<種別>` 指定で引き続き個別実行可能。
- 重複投稿防止は `data/publish-history.json` の `dedupeKey` で管理する。

---

## 4. 商用安全データソース設計（2本の調査レポート完全準拠）

### 4.1 アニメ側（商用・国内メイン構成）

| ソース | 役割 | 認証・必須制御 | 規約・安全対策 |
| :--- | :--- | :--- | :--- |
| **Annict API** | 国内作品マスタ・視聴者数・統計集計（最優先） | `ANNICT_ACCESS_TOKEN`（任意・推奨、`read`スコープ） | 2026年10月規約改定（11月施行）で商用・アフィリエイト許可済み、保存期間上限なし、個人非特定統計の公開OK。**未設定時もエラー停止せず稼働**。原データ再配布・Annict画像転載は厳禁。 |
| **しょぼいカレンダー**（`cal.syoboi.jp`） | 国内TV放送予定・新番組/最終回 | 認証不要・無料 | botルール遵守：**並列禁止**、**直列1.2秒以上待機**、独自 `User-Agent: AnimeGameBlogBot/1.0 (+https://pokmon.doorblog.jp/)`、HTTP 429 `Retry-After`＋指数バックオフ、**障害時は既存キャッシュ保持**。 |
| **Netflix Tudum Top 10 TSV** | 配信ヒット（世界・日本週間Top 10・連続週数） | 認証不要・無料 | `all-weeks-global.tsv`（確認済みHTTP 200）＋日本フィルタ付き `all-weeks-countries.tsv`（30秒タイムアウト、失敗時はグローバルTSVで継続）。 |
| **ニコニコ動画スナップショット検索API v2** | 国内コア層の熱量 | 認証不要・無料 | 確認済みHTTP 200。`_context=animegame-blog`。 |
| **Kitsu Trending API**（`kitsu.app`） | 海外トレンド補助 | 認証不要・無料 | 確認済みHTTP 200。 |
| **アニメ・漫画RSS** | 速報・話題言及数 | 認証不要・無料 | アニメ！アニメ！ / コミックナタリー / Googleニュース / GIGAZINE（キーワード抽出）。見出し＋独自要約＋元リンクのみ。 |
| **YouTube Data API v3**（任意） | 公式PV埋め込み・再生数 | `YOUTUBE_API_KEY`（任意） | **30暦日TTL管理**で自動パージ／リフレッシュ。 |
| **楽天ブックスAPI / DMM API**（任意） | 原作コミック・円盤紹介 | 任意 | **楽天規約第10条厳守**：楽天カード内に Amazon / Yahoo リンクを混在させない分離UI、画像無加工。 |
| **AniList GraphQL API**（既定OFF） | 海外評価補助 | `ENABLE_ANILIST=true` 時のみ | 月収150ドル超商用ライセンス留意のため**既定OFF**。 |

不採用（アニメ側）：TMDB（商用書面契約＆6ヶ月キャッシュ上限）、Jikan（非公式・接続不安定）、MAL公式API（商用書面許諾要）、X API（無料/月額廃止・従量課金高額）、Amazon PA-API 5（2026年4月30日廃止済み）。

### 4.2 ゲーム側（配信者話題起点＋Steam公式API群＋既存ポケカ統合）

| ソース | 役割 | 認証・実機検証・必須制御 |
| :--- | :--- | :--- |
| **Twitch Helix API** | 配信データ主軸（`Get Streams` `language=ja` / `Get Top Games` / `Get Clips`） | `TWITCH_CLIENT_ID` / `TWITCH_CLIENT_SECRET`（任意・推奨、App Access Token、800pt/分ヘッダ監視）。**個別配信の生データは24時間超保持せず、ゲーム単位の匿名集計サマリーのみ保存**。チャット無断収集は行わない。未設定時はスキップして他ソースで稼働。 |
| **YouTube 注目配信者監視** | 日本市場・VTuber・国内大手実況者カバー | `config/game-streamers.json` のチャンネルリストを **無料RSS `https://www.youtube.com/feeds/videos.xml?channel_id=...`（0ユニット）** で監視。`YOUTUBE_API_KEY` 設定時のみ `videos.list` 最大50件一括照会。**`search.list` は使用禁止**。 |
| **YouTubeゲーム名推定辞書**（`src/lib/gameTitleMatcher.ts`） | YouTube API が Game Card を返さない制約を補完 | 配信タイトル・概要欄から Steam 日本語タイトル・英語原題・略称辞書でゲーム名を推定（信頼度スコア付き）。 |
| **Steam Web / Storefront / Reviews API**（無料・キー不要） | プレイ実態・価格・セール・新作・体験版・評価 | **確認済み（HTTP 200 JSON）**：<br>・`ISteamChartsService/GetMostPlayedGames/v1/`（週間TOP100）<br>・`ISteamUserStats/GetNumberOfCurrentPlayers/v1/?appid={id}`（実同接CCU）<br>・`store.steampowered.com/api/featuredcategories?cc=jp&l=japanese`（価格は1/100円単位→`Math.round(price / 100)`）<br>・`store.steampowered.com/api/appdetails?appids={id}&l=japanese&cc=jp`（ペース制御：5分200req以内）<br>・`store.steampowered.com/appreviewhistogram/{id}?l=japanese`（**実機検証注記**：`appreviews/{id}?json=1` はHTML返却のため、クリーンなJSON `rollups` を返す `appreviewhistogram` を採用） |
| **ニコニコ動画スナップショット検索API v2** | 国内実況動画の盛り上がり補完 | **確認済み（HTTP 200 JSON）**：`tagsExact=実況プレイ動画` で再生・コメント数トレンド取得。 |
| **国内ゲームメディアRSS（6系統）** | 発売予定・初報波及・ニュース補完 | 4Gamer.net / GAME Watch / インサイド / 電ファミ / AUTOMATON / Googleニュース（見出し＋独自要約＋元リンクのみ）。 |
| **任意拡張（フェーズ別）** | Kick / IGDB / RAWG | Kick Public API v2（`KICK_CLIENT_ID/SECRET` 任意）。IGDB は商用パートナー条件確認後に `ENABLE_IGDB=true`（既定OFF）。RAWG.io は全ページ被リンク必須。 |
| **既存ポケカ基盤（維持）** | TCG相場・大会メタ・買取・価格履歴 | TCGdex / Limitless TCG / BOOKOFF買取 / Yahoo!ショッピングAPI / ポケカ11媒体RSS / `data/daily-price-log.json`。 |

#### 明確に不採用とするソース（ゲーム側）
- **SteamDB**: パブリックAPIなし・スクレイピング禁止・2026年9月Chosen買収。
- **SteamSpy**: 第三者推定値のため主データ不採用。
- **X（旧Twitter）API**: 2026年2月〜完全従量課金高額化。
- **OPENREC.tv**: 2026年7月一般無料配信終了・mellow-fan刷新。
- **Mildom**: 2024年9月サービス終了。
- **Mirrativ**: 一般向け配信分析API非公開。
- **Playboard / VStats / TwitchTracker / SullyGnome**: 一般公開APIなし（ランキング妥当性の手動検算ベンチマーク用途のみ）。
- **Holodex API v2**: 有料アクセス・商用制限のため商用本基盤には不採用。

---

## 5. スコアリング＆ランキング統計アルゴリズム

### 5.1 アニメ独自総合ランキング（`src/lib/animeRanking.ts`）
- **ベイズ平均（Weighted Rank）**: $WR = \frac{v}{v + m} S + \frac{m}{v + m} C$（既定 $m = 50$）で小標本バイアスを防止。
- **マルチソースZスコア統合**: Annict視聴者数（`0.30`）・Netflix Tudum順位/連続週数（`0.25`）・ニコニコ再生/コメント熱量（`0.25`）・国内RSS言及数（`0.20`）。未取得ソースは除外して重みを `1.0` へ動的再正規化。

### 5.2 ゲーム3軸発掘エンジン（`src/lib/gameDiscovery.ts`）
> **YouTube規約厳守ルール**: YouTube由来データは「異なるコンテンツ所有者間の合算禁止」「Twitch等との異プラットフォーム合算スコア禁止（Section III.E.2 / III.E.4.h）」に従い、**以下の合算スコア計算には一切混ぜず**、「YouTube国内注目配信（独立枠）」として並列提示する。

1. **① 人気スコア（Twitch＋Steam独立併用）**
   - Twitch側：`配信チャンネル数`（重み高）＋`視聴者中央値`＋`総CCU` で大手1人案件配信によるスパイクを抑制。
   - Steam側：`GetMostPlayedGames` 週間順位＋`GetNumberOfCurrentPlayers` 実同接。両者を突合し **「見る専」「実プレイ強」「配信＆プレイ両人気」** ラベルを自動付与。
2. **② やってみたいスコア**
   - 直近7日間の新規配信チャンネル増加傾向 ＋ Steam無料体験版/近日登場（Next Fest含む）フラグ ＋ 国内ゲームメディア（4Gamer/電ファミ/GAME Watch等）の初報言及数。
3. **③ 面白い・隠れた良ゲー指標**
   - Twitch配信継続日数（単発で終わらず複数回配信された割合）＋ Twitchクリップ視聴熱量 ＋ Steam `appreviewhistogram` の累計＆直近好評率 ＋ セール割引率。
   - 特に **「レビュー件数 50〜500件 × 好評率 85%以上」** を **『隠れた良ゲー』** として自動抽出する。

---

## 6. 著作権・API規約・ASPコンプライアンス設計（`src/blog/compliance.ts`）

### 6.1 プラットフォーム規約の必須ガードレール
1. **YouTube API規約（Section III.E.2 / III.E.4 / III.E.4.h）**:
   - 異なる配信者間のデータ合算・Twitch等との異プラットフォーム合算スコアを禁止（データ構造・テンプレート両面で独立枠を強制）。
   - `fetchedAt` が **30暦日** を超過した YouTube 由来キャッシュを自動パージ／リフレッシュ。
   - 字幕ダウンロード・スーパーチャット取得・非公式スクレイパー使用禁止。
2. **Twitch規約**:
   - 個別配信の生データを24時間超保持せず、個人を特定しないゲーム単位の匿名集計サマリーのみ保存。
3. **著作権・画像ルール**:
   - アニメ公式キービジュアル・Annict画像（`cdn.annict.com` 等）・ゲーム配信サムネイル・切り抜き動画・スクショの無断ダウンロード／再ホストを禁止（`compliance.ts` で自動ブロック）。
   - 任天堂等の配信ガイドライン厳格メーカーの非公認画像利用を避け、基本は **HTML/CSSネイティブの定量カードUI** ＋ **公式埋め込みプレイヤー（Twitch Embed / YouTube IFrame）** ＋ **正規API提供URL（無加工・出典明記）** のみ使用。
   - ブログ上に「プライバシーポリシー・出典一覧・権利者削除窓口」を設置。

### 6.2 記事チェック項目
- 全記事共通：`data-compliance="pr-disclosure"`（ステマ規制 `[PR]` 表記）必須
- ポケカ記事：`data-compliance="financial-disclaimer"`（金商法配慮・非公式表記・投資助言非該当）
- アニメ・ゲーム・横断記事：`data-compliance="media-disclaimer"`（出典一覧・非公式ファンメディア表記・著作権配慮・YouTube独立表示注記・AI解説併用有無）
- 全記事：`<script>`禁止・本文145KB上限・禁止断定語句検査・`cdn.annict.com` 等の禁止画像URL検出

---

## 7. GitHub Secrets 一覧（既存継承＋任意追加）

### 7.1 既存継承（変更不要）
- **必須**: `LIVEDOOR_ID`, `LIVEDOOR_API_KEY`
- **既定値あり/任意**: `LIVEDOOR_BLOG_ID`（既定 `ranking000-kmxqorh8`）, `LIVEDOOR_BLOG_URL`（既定 `https://pokmon.doorblog.jp/`）, `LIVEDOOR_ATOMPUB_BASE`, `GEMINI_API_KEY`, `GEMINI_MODEL`, `YAHOO_APP_ID`, `YAHOO_REFERER`, `VALUECOMMERCE_SID`, `VALUECOMMERCE_PID`, `RAKUTEN_AFFILIATE_ID`, `AMAZON_ASSOCIATE_TAG`, `NEXT_PUBLIC_AMAZON_ASSOCIATE_TAG`, `MOSHIMO_*`, `AFFILIATE_BUYBACK_*`, `AFFILIATE_SHOP_*`

### 7.2 アニメ・ゲーム配信強化用（すべて任意・未設定でも初日から稼働）

| Secret / Variable名 | 用途 | 未設定時の挙動 |
| :--- | :--- | :--- |
| `ANNICT_ACCESS_TOKEN` | Annict API（`read`スコープ）で国内アニメ作品・視聴者数取得 | スキップ（Netflix/ニコニコ/しょぼい/RSSで稼働） |
| `TWITCH_CLIENT_ID` / `TWITCH_CLIENT_SECRET` | Twitch Helix API（`Get Streams` / `Get Top Games` / `Get Clips`） | スキップ（YouTube RSS＋Steam＋ニコニコ実況＋RSSで稼働） |
| `YOUTUBE_API_KEY` | アニメ公式PV埋込（30日TTL）＋注目ゲーム配信者 `videos.list` 50件一括照会（`search.list`不使用） | YouTube無料RSS（0ユニット）のみ使用 |
| `KICK_CLIENT_ID` / `KICK_CLIENT_SECRET` | Kick Public API v2 補完（任意） | スキップ |
| `AFFILIATE_VOD_DMMTV_URL` / `UNEXT` / `DANIME` / `PRIME` | アニメVOD 4社アフィリエイト導線 | 非アフィリエイト案内リンク |
| `RAKUTEN_APP_ID` | 楽天ブックスAPI（分離UI・無加工画像） | API枠スキップ |
| `ENABLE_ANILIST` / `ENABLE_IGDB` | 商用条件確認後のみ `true` | 既定 `false`（OFF） |

---

## 8. 段階的拡張ロードマップ（調査レポート準拠）
- **初期稼働（月額\$0）**: Twitch（任意無料）＋ Steam公式API群（無料）＋ YouTube無料RSS（0ユニット）＋ ニコニコ実況/アニメ（無料）＋ しょぼいカレンダー（無料）＋ Netflix Tudum TSV（無料）＋ 各種RSS（無料）。
- **規模拡大後（商用スケール時）**: Streams Charts API（YouTube含む横断・履歴データ）、YouTube公式コンプライアンス審査（長期保存・派生指標特例）、IGDB商用契約／RAWG商用利用、Annict/Twitchの継続的規約監査。
