# `pokmon.doorblog.jp` アニメ×ゲーム（配信者起点＋ポケカ統合）再構築 Implementation Plan

> **For Antigravity:** REQUIRED WORKFLOW: Use `.agent/workflows/execute-plan.md` to execute this plan in single-flow mode.

**Goal:** `https://pokmon.doorblog.jp/`（`susumu53/pokeca-value-deck-hub`）を無停止・SEO保全で「アニメ × ゲーム（配信者話題起点＋ポケカ・TCG統合）」総合エンタメブログへ再構築し、2026年最新規約に準拠した商用安全データソースと1日2回（朝アニメ・夜ゲーム統合）のGitHub Actions自動投稿を稼働させる。

**Architecture:** 単一モノレポ（`susumu53/pokeca-value-deck-hub`）を専用ブランチ `feat/anime-game-rebuild` で拡張し、既存のポケカ資産（金融指標・TCGdex・Limitless・BOOKOFF・Yahoo!・全テスト・GitHub Secrets）を継承しつつ、①商用安全アニメ同期＋ベイズ平均/Zスコアランキングエンジン、②ゲーム配信者データ同期（Twitch Helix・YouTube無料RSS/50件一括・タイトル推定辞書・ニコニコ実況）＋Steam公式API群（`appreviewhistogram`採用）＋ゲーム3軸発掘エンジン、③朝/夜スロットルーター＋規約厳守コンプライアンス（YouTube合算禁止・30日TTL・Twitch24h非永続）＋2段ナビ刷新を追加する。

**Tech Stack:** TypeScript 5.7, Node.js 22+, Vitest 3, tsx, GitHub Actions, Livedoor Blog AtomPub API, Gemini API (任意・0円ルールベースフォールバック)

**Reference Design:**
- [2026-12-24-pokmon-anime-game-rebuild-design.md](file:///c:/Users/user/Desktop/animegame/docs/plans/2026-12-24-pokmon-anime-game-rebuild-design.md)
- [アニメランキングの情報ソース調査.md](file:///c:/Users/user/Desktop/animegame/アニメランキングの情報ソース調査.md)
- [ゲーム配信データ情報源の調査.md](file:///c:/Users/user/Desktop/animegame/ゲーム配信データ情報源の調査.md)

---

## Phase 1: ベースリポジトリ統合と開発基盤セットアップ

### Task 1: `susumu53/pokeca-value-deck-hub` の取り込みと作業ブランチ作成

**Files:**
- Workspace: `c:\Users\user\Desktop\animegame`（既存の `.agent/`, `docs/plans/`, `アニメランキングの情報ソース調査.md`, `ゲーム配信データ情報源の調査.md` を退避・保持）
- Branch: `feat/anime-game-rebuild`

**Step 1: 既存ローカルファイルの保全とリポジトリ取得**
Run:
```powershell
git clone https://github.com/susumu53/pokeca-value-deck-hub.git _upstream
```
退避後、`_upstream` の中身（`.git` 含む）をワークスペースルートへ展開し、既存の `.agent/`・2本の調査Markdown・`docs/plans/*` を保持する。

**Step 2: 作業ブランチ作成と依存インストール**
Run:
```powershell
git checkout -b feat/anime-game-rebuild
npm.cmd ci
```
Expected: ブランチ作成成功、`npm.cmd ci` exit code 0。

**Step 3: ベースラインテスト＆型チェック**
Run:
```powershell
npm.cmd test; npm.cmd run lint
```
Expected: 既存ポケカテスト全件 PASS、`tsc --noEmit` エラー 0 件。

**Step 4: 計画ドキュメントのコミット**
```powershell
git add docs/plans/
git commit -m "docs: add pokmon.doorblog.jp anime-game rebuild design and plan"
```

---

### Task 2: 型定義と朝/夜スロット判定・ポケカ統合ローテーション (`scheduleRouter.ts`)

**Files:**
- Create: `src/types/animeGame.ts`
- Modify: `src/blog/types.ts`
- Create: `src/blog/scheduleRouter.ts`
- Test: `tests/scheduleRouter.test.ts`

**Step 1: 失敗するテストを書く (`tests/scheduleRouter.test.ts`)**
以下を検証するユニットテストを作成：
- 朝便（`slot: 'morning'`）：月・水=`anime-morning-digest`, 火=`anime-composite-ranking`, 木=`anime-vod-broadcast-guide`, 金=`upcoming-anime-watchlist`, 土=`anime-niconico-netflix-trend`, 日=`weekly-anime-game-wrapup`
- 夜便（`slot: 'evening'`）：月=`game-streamer-popular`, 火=`game-hidden-gems-and-sales`, 水=`game-pokeca-market`, 木=`game-want-to-play-radar`, 金=`game-streamer-buzz-digest`, 土=`game-pokeca-deck`, 日=`game-pokeca-spotlight`
- ポケカ統合枠（`game-pokeca-market` / `deck` / `spotlight`）が ISO 週番号で既存ポケカ `BlogArticleType` へ重複なく解決されること
- `auto` スロット判定（JST 04:00〜15:59=`morning`、16:00〜03:59=`evening`）
- `buildSlotDedupeKey(dateJst, slot, resolvedType, targetKey?)` が一意なキーを返すこと

**Step 2: テスト実行（FAIL確認）**
Run: `npx.cmd vitest run tests/scheduleRouter.test.ts`
Expected: FAIL

**Step 3: 最小実装を作成**
- `src/types/animeGame.ts`: アニメ系（`AnimeEntry`, `SyoboiBroadcastItem`, `NetflixTop10Entry`, `NiconicoVideoMetric`, `KitsuTrendingItem`, `YoutubePvCacheEntry`, `AnimeRankingScore`, `AnimeSourcesSnapshot`）とゲーム配信系（`StreamerChannelConfig`, `TwitchGameAggregate`, `TwitchClipSummary`, `YoutubeStreamerVideoItem`, `GameDiscoveryCandidate`, `SteamChartGame`, `SteamReviewHistogramSummary`, `SteamGameDetail`, `GameStreamersSnapshot`, `SteamStoreSnapshot`, `AnimeGameFeedsSnapshot`）を定義。
- `src/blog/types.ts`: `PublishSlot = 'morning' | 'evening' | 'auto'` と全記事種別（アニメ5種・配信者起点ゲーム4種・横断1種・ポケカ統合ラッパー3種＋既存ポケカ12種互換）を追加。
- `src/blog/scheduleRouter.ts`: `resolveSlotForJstHour`, `getIsoWeekNumber`, `resolveScheduledArticleType`, `resolvePokecaRotationType`, `buildSlotDedupeKey` を実装。

**Step 4: テスト＆型チェック実行（PASS確認）**
Run: `npx.cmd vitest run tests/scheduleRouter.test.ts; npm.cmd run lint`
Expected: PASS

**Step 5: コミット**
```powershell
git add src/types/animeGame.ts src/blog/types.ts src/blog/scheduleRouter.ts tests/scheduleRouter.test.ts
git commit -m "feat: add anime-game types and morning/evening schedule router"
```

---

## Phase 2: 商用安全アニメデータ同期基盤

### Task 3: アニメ・ゲーム多系統RSS/Atom収集 (`animeGameFeedsCore.mjs`)

**Files:**
- Create: `src/lib/animeGameFeedsCore.mjs`
- Create: `scripts/sync-anime-game-feeds.mjs`
- Test: `tests/animeGameFeeds.test.ts`
- Output snapshot: `src/data/liveAnimeGameFeedsSnapshot.json`

**Step 1: 失敗するテストを書く (`tests/animeGameFeeds.test.ts`)**
- 既存 `feedParserCore.mjs` の `parseFeedXml` / `dedupeFeedItems` を再利用し、RSS 2.0 / RDF (1.0) / Atom 1.0 を抽出できること
- `GIGAZINE` がアニメ・ゲーム関連キーワードのみ通過すること
- NG語句・140文字要約切り詰め・URL/タイトル重複排除が機能すること

**Step 2: テスト実行（FAIL確認）**
Run: `npx.cmd vitest run tests/animeGameFeeds.test.ts`
Expected: FAIL

**Step 3: 最小実装を作成**
- `ANIME_GAME_FEED_SOURCES`: アニメ！アニメ！, コミックナタリー, Googleニュース（アニメ新作／今期・映画）, 4Gamer.net, GAME Watch, インサイド, 電ファミニコゲーマー, AUTOMATON, Googleニュース（新作ゲーム Switch/PS5/Steam）, GIGAZINE。
- `scripts/sync-anime-game-feeds.mjs`: 独自UAで取得・重複排除し `src/data/liveAnimeGameFeedsSnapshot.json` へ保存（個別失敗は継続、全件失敗時は既存保持）。

**Step 4: テスト＆実機動作確認**
Run: `npx.cmd vitest run tests/animeGameFeeds.test.ts; node scripts/sync-anime-game-feeds.mjs`
Expected: PASS、スナップショット生成確認。

**Step 5: コミット**
```powershell
git add src/lib/animeGameFeedsCore.mjs scripts/sync-anime-game-feeds.mjs tests/animeGameFeeds.test.ts src/data/liveAnimeGameFeedsSnapshot.json
git commit -m "feat: add anime and game multi-source RSS/Atom sync"
```

---

### Task 4: 商用安全アニメAPI同期 (`animeSyncCore.mjs` / `sync-anime-sources.mjs`)

**Files:**
- Create: `src/lib/animeSyncCore.mjs`
- Create: `scripts/sync-anime-sources.mjs`
- Test: `tests/animeSync.test.ts`
- Output snapshot: `src/data/liveAnimeSourcesSnapshot.json`

**Step 1: 失敗するテストを書く (`tests/animeSync.test.ts`)**
- しょぼいカレンダー：直列実行・1200ms以上待機・独自UA・HTTP 429 `Retry-After` / 指数バックオフ・失敗時の既存キャッシュ保持
- Netflix Tudum TSV：`all-weeks-global.tsv` / `all-weeks-countries.tsv`（Japan抽出）パース
- ニコニコ動画スナップショットv2：再生・コメント・マイリスト抽出
- Annict API：トークン未設定時は例外なく `skipped-no-token`、設定時は画像URLを保存データへ含めない（規約第10条）
- YouTube 30暦日TTL：`fetchedAt` 30日超キャッシュの自動パージ
- AniList：`ENABLE_ANILIST !== 'true'` 時は呼び出さない

**Step 2: テスト実行（FAIL確認）**
Run: `npx.cmd vitest run tests/animeSync.test.ts`
Expected: FAIL

**Step 3: 最小実装を作成**
- `src/lib/animeSyncCore.mjs` と `scripts/sync-anime-sources.mjs` を実装。Netflix Countries TSV は30秒タイムアウトで失敗時 Global TSV のみで継続。

**Step 4: テスト＆実機動作確認**
Run: `npx.cmd vitest run tests/animeSync.test.ts; node scripts/sync-anime-sources.mjs`
Expected: PASS、スナップショット生成確認。

**Step 5: コミット**
```powershell
git add src/lib/animeSyncCore.mjs scripts/sync-anime-sources.mjs tests/animeSync.test.ts src/data/liveAnimeSourcesSnapshot.json
git commit -m "feat: add compliant anime source sync with TTL and serial bot guard"
```

---

### Task 5: 独自アニメランキング統計エンジン (`src/lib/animeRanking.ts`)

**Files:**
- Create: `src/lib/animeRanking.ts`
- Test: `tests/animeRanking.test.ts`

**Step 1: 失敗するテストを書く (`tests/animeRanking.test.ts`)**
- ベイズ平均 `computeBayesianWeightedRank(S, v, C, m=50)` が少投票作品を `C` 側へ適切に縮小すること
- `computeZScores(values)` が分散0でも `NaN` にならず `0` を返すこと
- Annict未設定時（Netflix＋ニコニコ＋RSSのみ）でも動的重み再正規化（合計`1.0`）で0〜100スコアを算出すること

**Step 2: テスト実行（FAIL確認）**
Run: `npx.cmd vitest run tests/animeRanking.test.ts`
Expected: FAIL

**Step 3: 最小実装を作成**
- `src/lib/animeRanking.ts` を実装（タイトル正規化・ベイズ平均・Zスコア・動的重み・ソース内訳）。

**Step 4: テスト＆型チェック実行（PASS確認）**
Run: `npx.cmd vitest run tests/animeRanking.test.ts; npm.cmd run lint`
Expected: PASS

**Step 5: コミット**
```powershell
git add src/lib/animeRanking.ts tests/animeRanking.test.ts
git commit -m "feat: add Bayesian and Z-score composite anime ranking engine"
```

---

## Phase 3: 配信者話題起点のゲームデータ同期＆3軸発掘基盤

### Task 6: ゲーム配信データ同期基盤 (`gameTitleMatcher.ts` / `gameStreamerSyncCore.mjs` / `sync-game-streamers.mjs`)

**Files:**
- Create: `config/game-streamers.json`（国内ゲーム配信者・VTuber等の注目チャンネルIDリスト／YouTube無料RSS監視用）
- Create: `src/lib/gameTitleMatcher.ts`（YouTubeタイトル・概要欄からゲーム名を推定する辞書マッチャー）
- Create: `src/lib/gameStreamerSyncCore.mjs`（Twitch匿名集計・YouTube RSS/50件一括・30日TTL・ニコニコ実況）
- Create: `scripts/sync-game-streamers.mjs`
- Test: `tests/gameStreamerSync.test.ts`
- Output snapshot: `src/data/liveGameStreamersSnapshot.json`

**Step 1: 失敗するテストを書く (`tests/gameStreamerSync.test.ts`)**
- Twitch Helix `Get Streams` レスポンスを**ゲーム単位の匿名集計**（`gameId`, `gameName`, `channelCount`, `totalViewers`, `medianViewers`）へ変換し、個別配信の生コピー（配信者ID・タイトル等）を永続出力に含めないこと（24時間保持制限配慮）
- `TWITCH_CLIENT_ID` / `TWITCH_CLIENT_SECRET` 未設定時に例外を投げず `status: 'skipped-no-credentials'` を返すこと
- YouTube チャンネルRSS XML（`feeds/videos.xml`）を0ユニットでパースし、`videoId`・`title`・`publishedAt`・`channelId` を抽出すること（`search.list` を一切呼ばない構造）
- YouTube キャッシュの `purgeExpiredYoutubeCache`（30暦日TTL）が機能すること
- **YouTubeデータが配信者別・独立配列として保持され、Twitch集計オブジェクトへ合算されないこと**
- `matchGameTitleFromText(text, dictionary)` が日本語名・英語原題・略称（「モンハン」「スト6」「マイクラ」等）を抽出し、誤検知しやすい短語を避けること
- ニコニコ動画スナップショットv2 `実況プレイ動画` レスポンスをパースできること

**Step 2: テスト実行（FAIL確認）**
Run: `npx.cmd vitest run tests/gameStreamerSync.test.ts`
Expected: FAIL

**Step 3: 最小実装を作成**
- `config/game-streamers.json`: ユーザーが自由に追加・編集できる注目チャンネルリスト（`channelId`, `displayName`, `platform`, `genreTag`）。
- `src/lib/gameTitleMatcher.ts`: Steam日本語タイトル＋主要定番タイトル・略称辞書による正規表現/部分一致スコアリング。
- `src/lib/gameStreamerSyncCore.mjs` & `scripts/sync-game-streamers.mjs`:
  - Twitch Helix（`Get Streams?language=ja&first=100`、`Get Top Games`、`Get Clips`、800pt/分ヘッダ監視）
  - YouTube無料RSS＋任意 `YOUTUBE_API_KEY` 時 `videos.list` 最大50件一括照会（`search.list` 使用禁止・30日TTL）
  - ニコニコ実況（`tagsExact=実況プレイ動画`）
  - 失敗時は既存スナップショット保持

**Step 4: テスト＆実機動作確認**
Run: `npx.cmd vitest run tests/gameStreamerSync.test.ts; node scripts/sync-game-streamers.mjs`
Expected: テスト PASS、`src/data/liveGameStreamersSnapshot.json` 生成確認（Twitch未設定でも正常終了）。

**Step 5: コミット**
```powershell
git add config/game-streamers.json src/lib/gameTitleMatcher.ts src/lib/gameStreamerSyncCore.mjs scripts/sync-game-streamers.mjs tests/gameStreamerSync.test.ts src/data/liveGameStreamersSnapshot.json
git commit -m "feat: add compliant Twitch/YouTube/Niconico game streamer sync"
```

---

### Task 7: Steam公式API群同期＆ゲーム3軸発掘エンジン (`steamParserCore.mjs` / `sync-steam-store.mjs` / `gameDiscovery.ts`)

**Files:**
- Create: `src/lib/steamParserCore.mjs`
- Create: `scripts/sync-steam-store.mjs`
- Create: `src/lib/gameDiscovery.ts`
- Test: `tests/steamParser.test.ts`
- Test: `tests/gameDiscovery.test.ts`
- Output snapshot: `src/data/liveSteamSnapshot.json`

**Step 1: 失敗するテストを書く (`tests/steamParser.test.ts`, `tests/gameDiscovery.test.ts`)**
- `steamParser.test.ts`:
  - `featuredcategories` の1/100円単位価格変換（例：`979000` → `9790`円）・セール割引率降順ソート・無料タイトル安全処理
  - `ISteamChartsService/GetMostPlayedGames/v1` の `ranks` パース（`rank`, `appid`, `last_week_rank`, `peak_in_game`）
  - `appreviewhistogram/{appid}?l=japanese` の `rollups` から累計好評件数・不評件数・好評率・直近90日好評急増数を算出すること（`appreviews?json=1` はHTML返却のため不使用）
- `gameDiscovery.test.ts`:
  - ①人気ゲーム：Twitchの1人案件スパイク（`channelCount=1, totalViewers=50000`）より多人数配信タイトル（`channelCount=25, medianViewers=1200`）が上位に来ること＋「見る専 / 実プレイ強 / 両人気」判定
  - ②やってみたいゲーム：体験版/近日登場＋新規配信増加＋メディア初報言及数でランキングされること
  - ③面白い・隠れた良ゲー：レビュー50〜500件 × 好評率85%以上が `isHiddenGem: true` になること
  - **YouTubeデータが3軸合算スコアへ一切混入せず、独立フィールド `youtubeStandaloneHighlights` で返ること**

**Step 2: テスト実行（FAIL確認）**
Run: `npx.cmd vitest run tests/steamParser.test.ts tests/gameDiscovery.test.ts`
Expected: FAIL

**Step 3: 最小実装を作成**
- `src/lib/steamParserCore.mjs` & `scripts/sync-steam-store.mjs`: `featuredcategories`, `GetMostPlayedGames`, 注目上位への `GetNumberOfCurrentPlayers` / `appdetails`（ペース制御・最大20件/回）/ `appreviewhistogram` 照会。
- `src/lib/gameDiscovery.ts`: 3軸スコア計算・隠れた良ゲー抽出・見る専/実プレイ判定・YouTube独立枠分離。

**Step 4: テスト＆実機動作確認**
Run: `npx.cmd vitest run tests/steamParser.test.ts tests/gameDiscovery.test.ts; node scripts/sync-steam-store.mjs`
Expected: テスト PASS、`src/data/liveSteamSnapshot.json` 生成確認。

**Step 5: コミット**
```powershell
git add src/lib/steamParserCore.mjs scripts/sync-steam-store.mjs src/lib/gameDiscovery.ts tests/steamParser.test.ts tests/gameDiscovery.test.ts src/data/liveSteamSnapshot.json
git commit -m "feat: add Steam Web/Reviews API sync and 3-axis game discovery engine"
```

---

## Phase 4: 記事生成・コンプライアンス・アフィリエイト・Gemini補完の統合

### Task 8: アフィリエイト拡張（VOD 4社＋楽天分離）＆ドメイン別コンプライアンス検証

**Files:**
- Modify: `src/blog/affiliate.ts`
- Modify: `src/blog/compliance.ts`
- Modify: `config/affiliate.json`
- Test: `tests/affiliate.test.ts`（追記）
- Test: `tests/complianceAndGemini.test.ts`（追記）

**Step 1: 失敗するテストを追記**
- VOD 4社（DMM TV / U-NEXT / dアニメストア / Prime Video）設定読み込み・未設定時フォールバック
- 楽天規約第10条対応ヘルパー（楽天商品ブロック内に Amazon / Yahoo リンク非混入）
- `validateArticleCompliance` が：
  - ポケカ記事で `financial-disclaimer` 必須チェックを維持すること
  - アニメ・ゲーム・横断記事で `media-disclaimer`＋`pr-disclosure` を必須チェックすること
  - `cdn.annict.com` 等の禁止画像URL・`<script>`・145KB超過をブロックすること
  - YouTube配信データとTwitch/Steamの合算スコア表記を防ぐマーカー確認（`data-youtube-section="standalone"`）が機能すること

**Step 2: テスト実行（FAIL確認）**
Run: `npx.cmd vitest run tests/affiliate.test.ts tests/complianceAndGemini.test.ts`
Expected: 新規ケース FAIL

**Step 3: 最小実装を作成**
- `src/blog/affiliate.ts`, `src/blog/compliance.ts`, `config/affiliate.json` を更新。

**Step 4: テスト＆型チェック実行（PASS確認）**
Run: `npx.cmd vitest run tests/affiliate.test.ts tests/complianceAndGemini.test.ts; npm.cmd run lint`
Expected: PASS

**Step 5: コミット**
```powershell
git add src/blog/affiliate.ts src/blog/compliance.ts config/affiliate.json tests/affiliate.test.ts tests/complianceAndGemini.test.ts
git commit -m "feat: add VOD affiliate offers and strict media/API compliance rules"
```

---

### Task 9: アニメ5種・配信者起点ゲーム4種・横断1種・ポケカ統合3種の記事生成

**Files:**
- Create: `src/blog/animeGameTemplates.ts`
- Create: `src/blog/animeGameGenerator.ts`
- Modify: `src/blog/articleGenerator.ts`
- Modify: `src/blog/geminiEnhancer.ts`
- Test: `tests/animeGameGenerator.test.ts`

**Step 1: 失敗するテストを書く (`tests/animeGameGenerator.test.ts`)**
- アニメ5種・配信者起点ゲーム4種（`game-streamer-popular`, `game-hidden-gems-and-sales`, `game-want-to-play-radar`, `game-streamer-buzz-digest`）・横断1種（`weekly-anime-game-wrapup`）すべてが `compliance.valid === true` で生成されること
- ポケカ統合ラッパー3種が既存ポケカ記事生成ロジックへ委譲しつつ `compliance.valid === true` を満たすこと
- YouTubeデータ出力時は必ず `data-youtube-section="standalone"` 属性付きの独立セクションになること
- `--no-ai` で費用0円ルールベース解説が使われ、空スナップショットでも安全にフォールバックすること

**Step 2: テスト実行（FAIL確認）**
Run: `npx.cmd vitest run tests/animeGameGenerator.test.ts`
Expected: FAIL

**Step 3: 最小実装を作成**
- `src/blog/animeGameTemplates.ts`: HTML/CSSネイティブのスコアゲージカード、Twitchゲーム別集計表、YouTube独立配信ピックアップ枠、放送表、Steamセール/隠れた良ゲーカード、YouTube/Twitch正規 `<iframe>` 埋め込みヘルパー、VOD比較ボックス、楽天分離カード。
- `src/blog/geminiEnhancer.ts`: アニメ・配信者起点ゲーム・横断向けルールベース解説＋Geminiプロンプト対応（NG語句検査・自動フォールバック）。
- `src/blog/animeGameGenerator.ts` & `src/blog/articleGenerator.ts`: 全10種新規＋ポケカ統合3種のディスパッチ追加。

**Step 4: テスト＆型チェック実行（PASS確認）**
Run: `npx.cmd vitest run tests/animeGameGenerator.test.ts tests/articleGenerator.test.ts; npm.cmd run lint`
Expected: PASS

**Step 5: コミット**
```powershell
git add src/blog/animeGameTemplates.ts src/blog/animeGameGenerator.ts src/blog/articleGenerator.ts src/blog/geminiEnhancer.ts tests/animeGameGenerator.test.ts
git commit -m "feat: add anime, streamer-driven game, and integrated pokeca generators"
```

---

## Phase 5: 2段ナビメニュー刷新・CI/CD（1日2回）・ローカル運用更新

### Task 10: 2段グローバルナビ＆サイドバー再構築 (`menuBuilder.ts` / `templates/`)

**Files:**
- Modify: `src/blog/menuBuilder.ts`
- Modify: `scripts/build-livedoor-menu.ts`
- Regenerate: `templates/global_nav_menu.html`, `templates/mobile_header_menu.html`, `templates/blog_custom_style.css`, `templates/affiliate_sidebar_widget.html`
- Test: `tests/menuBuilder.test.ts`

**Step 1: 失敗するテストを更新 (`tests/menuBuilder.test.ts`)**
- 上段メニュー：「アニメランキング / アニメニュース / 配信・放送 / 配信人気ゲーム / 隠れた名作・セール / ポケカ(ゲーム統合)」が含まれること
- 下段メニュー：「週次まとめ / 新作・体験版 / ポケカ高額TOP / ポケカデッキ構築 / ポケカ注目予兆」が含まれ、既存 `cat_*.html` URLへ解決されること
- サイドバーに VOD 導線＋ゲーム/配信関連EC＋ポケカ宅配買取が分離配置されていること

**Step 2: テスト実行（FAIL確認）**
Run: `npx.cmd vitest run tests/menuBuilder.test.ts`
Expected: FAIL

**Step 3: 最小実装とテンプレート再生成**
- `src/blog/menuBuilder.ts` 更新後、`npm.cmd run blog:menu` を実行。

**Step 4: テスト＆型チェック実行（PASS確認）**
Run: `npx.cmd vitest run tests/menuBuilder.test.ts; npm.cmd run lint`
Expected: PASS

**Step 5: コミット**
```powershell
git add src/blog/menuBuilder.ts scripts/build-livedoor-menu.ts templates/ tests/menuBuilder.test.ts
git commit -m "feat: rebuild 2-tier navigation and sidebar for anime-game hub"
```

---

### Task 11: GitHub Actions 1日2回化・CLI `--slot` 対応・運用ドキュメント更新

**Files:**
- Modify: `scripts/blog-publish.ts`
- Modify: `scripts/blog-generate.ts`
- Modify: `scripts/sync-all.mjs`
- Modify: `.github/workflows/livedoor-auto-publish.yml`
- Modify: `package.json`
- Modify: `.env.example`
- Modify: `README.md`

**Step 1: CLI・同期パイプライン更新**
- `scripts/blog-publish.ts` / `scripts/blog-generate.ts`: `--slot=morning|evening|auto` 対応。
- `scripts/sync-all.mjs`: アニメ・ゲームRSS同期、商用安全アニメAPI同期、ゲーム配信者同期、Steam公式API群同期を追加（既存ポケカ同期も維持）。
- `package.json`: `sync:anime-game-feeds`, `sync:anime`, `sync:game-streamers`, `sync:steam` を追加。
- `.env.example`: `ANNICT_ACCESS_TOKEN`, `TWITCH_CLIENT_ID`, `TWITCH_CLIENT_SECRET`, `YOUTUBE_API_KEY`, `KICK_CLIENT_ID`, `KICK_CLIENT_SECRET`, `AFFILIATE_VOD_*`, `RAKUTEN_APP_ID`, `ENABLE_ANILIST`, `ENABLE_IGDB` をコメント付きで追記。

**Step 2: GitHub Actions 1日2回スケジュール化 (`.github/workflows/livedoor-auto-publish.yml`)**
- `schedule`:
  - `- cron: '0 23 * * *'`（JST 08:00 朝便・アニメ＆総合）
  - `- cron: '0 11 * * *'`（JST 20:00 夜便・ゲーム統合［配信者起点＋ポケカ］）
- `workflow_dispatch.inputs`: `slot`（`auto` / `morning` / `evening`）と新規 `article_type` 選択肢（＋既存ポケカ12種すべて後方互換）。
- 新スナップショット（`src/data/liveAnime*.json`, `src/data/liveGameStreamersSnapshot.json`, `src/data/liveSteam*.json`）を `git add` コミット対象へ追加。

**Step 3: 構文・CLIドライラン検証**
Run:
```powershell
npm.cmd run blog:publish -- --slot=morning --no-ai --dry-run
npm.cmd run blog:publish -- --slot=evening --no-ai --dry-run
```
Expected: 朝便・夜便ともにコンプライアンスPASS・DRY-RUN正常終了。

**Step 4: README更新とコミット**
```powershell
git add scripts/blog-publish.ts scripts/blog-generate.ts scripts/sync-all.mjs .github/workflows/livedoor-auto-publish.yml package.json .env.example README.md
git commit -m "ci: enable twice-daily anime morning and streamer-game evening publishing"
```

---

## Phase 6: 総合検証・プレビュー確認・本番移行

### Step 1: 全テスト＆型チェック
Run:
```powershell
npm.cmd test; npm.cmd run lint
```
Expected: 既存ポケカテスト＋新規アニメ・ゲーム配信・Steamテスト全件 PASS、`tsc --noEmit` エラー 0 件。

### Step 2: 代表記事のローカルHTMLプレビュー生成
Run:
```powershell
npm.cmd run blog:generate -- --type=anime-composite-ranking --no-ai
npm.cmd run blog:generate -- --type=game-streamer-popular --no-ai
npm.cmd run blog:generate -- --type=game-hidden-gems-and-sales --no-ai
npm.cmd run blog:generate -- --type=game-want-to-play-radar --no-ai
npm.cmd run blog:generate -- --type=game-pokeca-market --no-ai
npm.cmd run blog:generate -- --type=weekly-anime-game-wrapup --no-ai
```
Expected: `preview/latest-article.html` 出力、全記事コンプライアンスPASS、YouTube独立セクション確認。

### Step 3: PR / `main` マージ & 本番切り替え
1. `feat/anime-game-rebuild` を `origin` へ push し、差分確認後に `main` へマージ。
2. GitHub Actions の `workflow_dispatch` で `publish_mode: draft` を指定し、朝便・夜便それぞれ 1 本ずつ下書き投稿テスト。
3. Livedoor 管理画面でリブランディング（タイトル・説明文・`templates/*` 貼付）と**プライバシーポリシー・API出典表記・権利者削除窓口**を設置。
4. 新カテゴリ作成後に `npm.cmd run blog:menu` を再実行し、確定した `cat_*.html` URL をメニューへ反映。
5. 以降、JST 08:00（アニメ）・JST 20:00（ゲーム配信トレンド／ポケカ統合）の定時自動投稿を本稼働。

---

## Execution Handoff

Plan complete and saved to `docs/plans/2026-12-24-pokmon-anime-game-rebuild-plan.md`.
Next step: run `.agent/workflows/execute-plan.md` to execute this plan task-by-task in single-flow mode.
