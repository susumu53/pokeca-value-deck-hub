# Flagship Anime & Game Ranking Redesign Design (`2026-12-26`)

## Background & Root Causes
Review of live published articles on `https://pokmon.doorblog.jp/` identified four structural failures:
1. **Cluttered pre-content & duplicate monetization**: Readers faced 8 stacked boxes (`[PR]` -> eyecatch -> lead -> 30-second summary -> 3 KPI boxes -> TOC -> skinny section banner) before seeing #1, plus repeated affiliate blocks per card and at the footer.
2. **Low-value copy & opaque scores**: Arbitrary composite score bars (`58.5`, `90.6`), duplicated metric lines, and dry Wikipedia encyclopedia lead sentences (`〇〇は日本の漫画作品`) made articles unreadable.
3. **Game ranking mismatch for Japanese readers**: `scripts/sync-steam-store.mjs` and `src/lib/gameDiscovery.ts` ignored Steam Japan `topSellers`, filling TOP 10 with overseas F2P titles (`CS2`, `Dota 2`) and low-rated games (`ROB RUN` 49%, `PUBG` 59%).
4. **Livedoor `og:image` bug**: External lead image URLs (Yahoo!/Steam) were ignored by Livedoor's `og:image` picker, which then fell back to skinny shopping/section banners (`229a9f05.png`) mid-article.

## Approved Design: 5-Block Magazine Feature Ranking

Both flagship ranking articles (`anime-composite-ranking` and `game-streamer-popular`) are rebuilt around 5 clean blocks:

1. **Compact Header**: 1-line `[PR]` disclosure + 16:9 `livedoor.blogimg.jp` illustration eyecatch (no skinny decorative `ag-section-banner` images anywhere in ranking posts so Livedoor picks the intended 16:9 `og:image`).
2. **Weekly Trend Lead (2–3 sentences)**: Crisp summary of #1 and the week's real trend shift (no date-template boilerplate).
3. **TOP 3 Deep-Dive + 4th–10th Speed-Check List**:
   - **Zero composite score bars** anywhere.
   - **TOP 1–3 (`data-ranking-tier="top3"`)**: Large real artwork (Anime: Yahoo! cover `contain` or directly matching official YouTube PV embed; Game: Steam official wide header linked to Steam store), clear achievement badge, genres/format or price/discount, **「どんな作品／ゲーム？」** (real story premise or gameplay appeal), **「今週なぜ人気？」** (non-redundant interpretation), and **「おすすめ層」**.
   - **4th–10th (`data-ranking-tier="sub"`)**: Compact scannable row cards with thumbnail, key metric pill, 1–2 sentence overview, and minimal links.
   - **Smart monetization**: On free-to-play (`priceYen === 0`) PC games, omit Amazon/Yahoo search buttons and show only the official Steam store link.
4. **Single Supporting Context Block**:
   - Anime: Compact Netflix Japan Anime Top 10 reference table (when entries exist).
   - Game: Strictly standalone YouTube 国内注目配信 section (`data-youtube-section="standalone"`, never combined into ranking scores per YouTube API policy III.E.2 / III.E.4.h).
5. **Concise Wrap-Up & Minimal Footer**: `✍️ 今週の編集部まとめ` + at most 1 compact text-only PR box (no giant banner image, no random 6-item shopping gallery) + related articles + compliance disclaimer.

## Ranking Data Upgrades
- **Anime synopsis (`scripts/sync-anime-sources.mjs`)**: Fetch plain-text extracts from Japanese MediaWiki `w/api.php` (`prop=extracts&explaintext=1&exchars=1000`) and strip bibliographic headers to extract the actual setting/premise/plot.
- **Game ranking (`scripts/sync-steam-store.mjs`, `src/lib/gameDiscovery.ts`)**:
  - Prioritize Steam Japan `topSellers` (up to 10) and `specials` (up to 8) while filtering DLC/soundtrack/speed-up packs.
  - Exclude titles with Steam positive review ratio `< 65%` from `popularGames`.
  - Weight Japan `topSellers` rank, Japan `specials`, acclaim bonus (`>= 80%`), multi-channel Twitch, and domestic RSS buzz while damping overseas-only F2P titles.
  - Keep YouTube completely excluded from all scoring.
- **Yahoo! API quota safety (`scripts/sync-media-commerce.mjs`)**: Reuse cached `workGalleries` entries (`>= 2` items), filter punctuation-leading noise titles, and abort immediately on HTTP `429`.

## Staged Rollout
1. Implement redesign for `anime-composite-ranking` and `game-streamer-popular`.
2. Verify with unit tests, `tsc --noEmit`, live data sync, and local preview text inspection.
3. Push to `main` and post 2 Livedoor **draft** test articles for user review before updating existing published posts or expanding to remaining article types.
