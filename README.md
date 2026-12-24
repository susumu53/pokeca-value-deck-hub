# アニメ × ゲーム（配信トレンド・ポケカ統合）Livedoor 自動投稿エンジン

[`https://pokmon.doorblog.jp/`](https://pokmon.doorblog.jp/)（BlogID: `ranking000-kmxqorh8`）を、既存ポケカURL・10カテゴリ・Secretsを保全したまま **「アニメ × ゲーム（配信者話題起点＋ポケカ・TCG統合）」総合エンタメブログ** へ再構築・自動運用するリポジトリです。

## 投稿スケジュール（1日2回・GitHub Actions）

### 朝便（JST 08:00 / UTC `0 23 * * *` / `--slot=morning`）— アニメ＆総合軸
- 月・水：`anime-morning-digest`（`アニメ最新ニュース`）
- 火：`anime-composite-ranking`（`今期アニメランキング` — ベイズ平均×Zスコア統合TOP10）
- 木：`anime-vod-broadcast-guide`（`アニメ配信・放送ガイド` — しょぼいカレンダー×VOD4社比較）
- 金：`upcoming-anime-watchlist`（`アニメ最新ニュース` — 新番組・最終回＆次期注目作）
- 土：`anime-niconico-netflix-trend`（`アニメ話題・トレンド` — ニコニコ熱量×Netflix週間Top 10）
- 日：`weekly-anime-game-wrapup`（`週次トレンドまとめ` — アニメ×ゲーム×ポケカ横断）

### 夜便（JST 20:00 / UTC `0 11 * * *` / `--slot=evening`）— ゲーム統合軸（配信者起点＋ポケカ統合）
- 月：`game-streamer-popular`（`配信人気ゲーム` — 案件ノイズ除去×Steam実同接＋YouTube独立枠）
- 火：`game-hidden-gems-and-sales`（`隠れた名作・面白いゲーム` — Steam `appreviewhistogram` 好評率×セール）
- 水：`game-pokeca-market`（**ポケカ統合枠①**：`high-value-ranking` → `catalyst-watchlist` → `grading-spread` → `spread-exit`）
- 木：`game-want-to-play-radar`（`やってみたい新作・体験版` — 体験版・近日登場・メディア初報）
- 金：`game-streamer-buzz-digest`（`隠れた名作・面白いゲーム` — 週末プレイ向け配信・ニコニコ実況・セール）
- 土：`game-pokeca-deck`（**ポケカ統合枠②**：`deck-cost-analysis` → `deck-guide` → `intel-digest`）
- 日：`game-pokeca-spotlight`（**ポケカ統合枠③**：`card-valuation` → `asset-history` → `high-value-report`）

従来のポケカ12種も `--type=<旧種別>` 指定で引き続き個別実行できます。

## 2026年API規約・著作権ガードレール
- **YouTube Data API v3 / 無料RSS**：`search.list` 不使用、無料RSS（0ユニット）＋任意 `videos.list` 50件一括照会。配信者間合算・他プラットフォーム合算スコアを禁止し、`data-youtube-section="standalone"` で独立表示（30暦日TTL管理）。
- **Twitch Helix API**：個別配信生データを24時間超保持せず、ゲーム単位の匿名集計サマリーのみ保存。
- **Annict API**：画像URLを保存・転載せず統計データのみ利用（2026年10月規約改定準拠）。
- **しょぼいカレンダー**：並列禁止・直列1.25秒以上待機・独自UA（`AnimeGameBlogBot/1.0 (+https://pokmon.doorblog.jp/)`）・障害時キャッシュ保持。
- **Steam公式API群**：`appreviews?json=1`（HTML返却）を避け、クリーンなJSON `appreviewhistogram` を採用。価格は1/100円単位を正確換算。
- **楽天規約第10条**：楽天商品検索枠は他社ECリンク非混載の独立ブロック（`data-affiliate-isolated="rakuten"`）。

## GitHub Secrets / Variables
- **既存必須**：`LIVEDOOR_ID`, `LIVEDOOR_API_KEY`
- **既存任意**：`LIVEDOOR_BLOG_ID`, `LIVEDOOR_BLOG_URL`, `GEMINI_API_KEY`, `YAHOO_APP_ID`, `VALUECOMMERCE_SID`, `VALUECOMMERCE_PID`, `RAKUTEN_AFFILIATE_ID`, `AMAZON_ASSOCIATE_TAG`, `AFFILIATE_BUYBACK_*`, `AFFILIATE_SHOP_*`
- **新規任意（未設定でも稼働可）**：`ANNICT_ACCESS_TOKEN`, `TWITCH_CLIENT_ID`, `TWITCH_CLIENT_SECRET`, `YOUTUBE_API_KEY`, `KICK_CLIENT_ID`, `KICK_CLIENT_SECRET`, `AFFILIATE_VOD_DMMTV_URL`, `AFFILIATE_VOD_UNEXT_URL`, `AFFILIATE_VOD_DANIME_URL`, `AFFILIATE_VOD_PRIME_URL`, `RAKUTEN_APP_ID`, Variables `ENABLE_ANILIST` / `ENABLE_IGDB`（既定 `false`）

## ローカル実行コマンド
```powershell
npm.cmd test
npm.cmd run lint
npm.cmd run sync:all
npm.cmd run blog:generate -- --type=anime-composite-ranking --no-ai
npm.cmd run blog:generate -- --type=game-streamer-popular --no-ai
npm.cmd run blog:publish -- --slot=morning --no-ai --dry-run
npm.cmd run blog:publish -- --slot=evening --no-ai --dry-run
npm.cmd run blog:menu
```

## Livedoor 管理画面リブランディング チェックリスト
1. ブログタイトル・説明文を「アニメ × ゲーム（配信トレンド・ポケカ統合）」向けに更新。
2. `templates/blog_custom_style.css` / `global_nav_menu.html` / `mobile_header_menu.html` / `affiliate_sidebar_widget.html` を反映。
3. **プライバシーポリシー・外部API出典表記・権利者削除要請窓口** の固定案内ページを設置。
4. 新規カテゴリ初回投稿後に `npm.cmd run blog:menu` を再実行し、`cat_*.html` リンクを確定させる。

設計書・実装計画書は `docs/plans/2026-12-24-pokmon-anime-game-rebuild-*.md` を参照してください。
