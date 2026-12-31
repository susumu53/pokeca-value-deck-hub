| Phase | Task | Status | Notes |
| :--- | :--- | :--- | :--- |
| Phase 0 | 再構築設計書作成 (`2026-12-24-pokmon-anime-game-rebuild-design.md`) | done | アニメ・ゲーム配信2本の調査レポート完全準拠 |
| Phase 0 | 実装計画書作成 (`2026-12-24-pokmon-anime-game-rebuild-plan.md`) | done | 全6 Phase / 11 TDD Task 定義済み |
| Phase 1 | Task 1: `pokeca-value-deck-hub` 取り込み・作業ブランチ作成 | done | `feat/anime-game-rebuild` / 既存57テスト＆tsc全PASS |
| Phase 1 | Task 2: 型定義・朝/夜スロット判定＆ポケカ統合ローテーション | done | `src/blog/scheduleRouter.ts` / 5テスト＆tsc PASS |
| Phase 2 | Task 3: アニメ・ゲーム多系統RSS/Atom収集 | done | 11ソース全成功 (`anime=45`, `game=65`)・3テスト＆tsc PASS |
| Phase 2 | Task 4: 商用安全アニメAPI同期（Annict/しょぼい/Netflix/ニコニコ/Kitsu/YT TTL） | done | Kitsu15/ニコ15/しょぼい35/Netflix日本&世界15・7テストPASS |
| Phase 2 | Task 5: 独自アニメランキング統計エンジン（ベイズ平均/Zスコア） | done | `src/lib/animeRanking.ts` / 4テスト＆tsc PASS |
| Phase 3 | Task 6: ゲーム配信データ同期（Twitch匿名集計/YouTube RSS/辞書推定/ニコニコ実況） | done | YouTube 10/10ch (0ユニット)・ニコニコ実況15/15・3テスト＆tsc PASS |
| Phase 3 | Task 7: Steam公式API群同期＆ゲーム3軸発掘エンジン（`appreviewhistogram`採用） | done | specials=9/top=10/new=15/mostPlayed=25/details=14・4テストPASS |
| Phase 4 | Task 8: VODアフィリエイト・楽天分離・ドメイン/API別コンプライアンス | done | VOD4社・楽天第10条分離・Annict画像＆YT合算禁止検証PASS |
| Phase 4 | Task 9: アニメ5種・配信者起点ゲーム4種・横断1種・ポケカ統合3種の記事生成 | done | 全24テストファイル(88テスト)＆tsc PASS |
| Phase 5 | Task 10: 2段グローバルナビ・サイドバー刷新 | done | 既存10カテゴリ自動検出・5テスト＆templates生成PASS |
| Phase 5 | Task 11: GitHub Actions 1日2回化・`--slot` 対応・ドキュメント更新 | done | 朝/夜dry-run・全24ファイル88テスト・tsc・7プレビュー全PASS |
| Phase 6 | 総合検証（テスト/型/プレビュー/下書き投稿テスト/プライバシーポリシー設置） | done | `main`マージ(`bc20d3d`)・朝便Run`51561236077`(ID:`18518752`)＆夜便Run`51561730578`(ID:`18518766`)下書き成功（管理画面リブランディングは手動反映待ち） |
| Phase 7 | サムネイル自動生成・アップロード・カスタム指定・既存8記事バックフィル対応 | done | 10種PNG生成→Run`51576122553`で全10件アップロード(計18件)・既存8記事PUT更新＆`og:image`反映確認済み |
| Phase 8 | 全記事アフィリエイト適用＋画像リッチ化（Yahoo商品写真/Steam画像/バナー4種/A8買取/ポケカ実写） | done | Run`51578496356`成功・Yahoo商品14件(anime=6/game=8)・バナー4枚UP・既存8記事更新(画像9〜28枚/記事＆Amazon/VC/A8全反映) |
| Phase 9 | 朝アニメ記事の完全独自化（他社リンク撤去）＋全ランキング・紹介アニメへのアフィリエイト付与＆アニメ物販精度改善 | done | Run`51581031147`成功・朝記事(`18519214`)他社リンク0件＆Amazon29/VC35/A8-2件・アニメ物販7件すべて実アニメ商品化確認済み |
| Phase 10 | 個別アニメ紹介型（`anime-work-spotlight`）導入・公式YouTube9ch＆ニコニコ動画埋込・作品別Yahoo画像ギャラリー | done | 9ch/48動画同期・作品別ギャラリー6作品18枚・既存8記事更新＋個別特集2本公開(`18519706`/`18519718`)＆`<iframe>`埋込維持確認済み |
| Phase 11 | アニメ・ゲーム・横断サムネイル11種をオリジナルイラスト画像へ刷新＆CI再アップロード・記事反映 | done | 11枚すべてイラストJPG化→Run`51586321263`で11件再UP＆既存10記事一括更新完了・本番トップ＆`og:image`反映確認済み |
| Phase 12 | サイト品質・UI/UX・SEO・コンプライアンス全面改善（実写除外/日本語化/非ゲーム除外/スコア正規化/内部変数非表示/PR分離/関連記事/ナビ最適化/スマホメニュー改善/CSS整理） | done | 全26テストファイル(106テスト)＆`tsc --noEmit` PASS・テンプレート＆プレビュー6種再生成＆内容監査完了（管理画面貼付・既存記事更新・VOD ASP登録は手動反映待ち） |
| Phase 13 | 有料動画埋め込み廃止（無料公式YouTube PV厳選化）・Gemini記事本体レビュー化・Steam概要/ジャンル表示・ノイズ除去・開発者用語排除・PR密度適正化 | done | 全26テストファイル(107テスト)＆`tsc --noEmit` PASS・プレビュー4種再生成＆監査完了（有料ニコニコ`so...`埋め込み0件・実写/バラエティ/無関係PV混入0件・本文開発者用語0件） |
| Phase 14 | 全アニメ・ゲーム記事の内容充実化（Wikipedia JPあらすじ＋Kitsuジャンル/話数同期・作品別ギャラリー無関係商品除外＆バッジ自動判定・定型文刷新・英語ゲーム説明の日本語要約化・Geminiログ強化） | done | 24作品メタデータ取得済・全26テストファイル(110テスト)＆`tsc --noEmit` PASS・`main`(`dc69f5c`)反映・Run`51857007615`で`gemini-2.5-flash`生成確認済み |
| Phase 15 | 記事サムネイルを主役アニメ/ゲームの実画像へ自動切替（アニメ＝Yahoo!商品表紙`contain`表示、ゲーム＝Steam公式ヘッダー、未取得時は既存イラストへフォールバック）＋作品別ギャラリー対象を14作品へ拡大 | done | 全26テストファイル(111テスト)＆`tsc --noEmit` PASS・`d961a4b`反映・下書き2件(`18533090`/`18533110`)投稿確認済み |
| Phase 16 | 基本ランキング2種（`anime-composite-ranking` / `game-streamer-popular`）をゼロから再設計（5ブロック雑誌特集型：TOP3深掘り＋4〜10位早見一覧・スコアバー＆装飾バナー廃止・MediaWiki本編あらすじ抽出・Steam日本売上TOP主軸＆低評価<65%除外・無料PCゲームのECボタン撤去・Yahoo! 429即時中断＆キャッシュ再利用） | done | 設計書作成・全26テストファイル(112テスト)＆`tsc --noEmit` PASS・`17bc9c2`反映・下書き2件(`18540806`/`18540808`)投稿確認済み |
| Phase 17 | アニメランキングの根拠明示＆Amazon Prime Video直リンク化（集計方法ボックス・TOP10根拠比較表・0〜100正規化スコアで疎データZスコア歪み解消・全10作に`i=instant-video`付きPrime Videoリンク） | done | 全26テストファイル(113テスト)＆`tsc --noEmit` PASS・プレビュー確認済み（下書き投稿でレビュー待ち） |
| Phase 18 | 多角的アニメランキング情報源拡張（Annict自動有効化・AniList GraphQL一括取得・Kitsu/workProfiles評価統合・国内メディアRSS 6系統拡充・しょぼいカレンダー放送局数集計・独立YouTube PV再生数補完） | done | 全26テスト(116件)＆`tsc --noEmit` PASS・`1429231`反映・Run`51948335023`でAnnict 30作品＋全ソース同期成功・下書きID`18541241`投稿確認済み |
| Phase 19 | アニメ総合ランキングTOP20拡張＋全20作タップ展開式公式YouTube動画埋め込み（Plan B：AniList `trailer` 79作品・公式RSS・YouTube oEmbed 28/28検証・ローマ数字/長副題名寄せ・HTML圧縮`124,792 bytes`） | done | 全26テスト(116件)＆`tsc --noEmit` PASS・`e9b056c`反映・Run`52000899670`で全ソース＋oEmbed 28/28検証成功・下書きID`18543685`投稿確認済み（Geminiは一時503でルールベース解説） |
| Phase 20 | ランキング2種の先頭アイキャッチを1位作品の実画像へ切替（案Aハイブリッド：アニメ＝1位Yahoo!表紙`contain`／ゲーム＝1位Steamヘッダー`cover`＋一覧/OGP保険の16:9 `livedoor.blogimg.jp`イラストを末尾へ小型配置） | done | 全26テスト(116件)＆`tsc --noEmit` PASS・`c5852b5`反映・Run`52002248023`で`featured-anime`＋`gemini-2.5-flash`下書きID`18543713`投稿確認済み |
| Phase 21 | 本番公開＆既存公開記事15件の一括アップグレード（`backfill-thumbnails.ts`でGemini有効化・TOP20新記事`18543731`公開・既存15記事を`PUT`更新・本番HTML/`og:image`/動画20件/Primeリンク40件検証済み） | done | Run`52003356710`＆Run`52003468476`成功・15/15件更新・`18543731`/`18519211`/`18531486`本番HTTP 200＆OGP・動画・リンク確認済み |
| Phase 22 | 放送ガイド（`anime-vod-broadcast-guide` / 本番`18519220`）を直近放送スケジュール主役＋公式サイト直リンク＋Prime Video＋タップ展開式公式PV構成へ刷新 | done | 全26テスト(117件)＆`tsc --noEmit` PASS・`2f05cc4`反映・Run`52005255602`で本番`18519220`更新＆HTTP 200・公式リンク14件・動画7/14・Primeリンク29件検証済み |
| Phase 23 | 放送スケジュール＆各作品カードへABEMA検証済みリンク（実在チャンネル`now-on-air`・番組表`timetable`・作品検索`search?q=`）を追加し本番`18519220`を更新 | done | 全26テスト(117件)＆`tsc --noEmit` PASS・`7063a97`反映・Run`52006289867`で15/15件更新・本番`18519220`のABEMAリンク反映検証済み |
| Phase 24 | 1作品紹介（`anime-work-spotlight`）を7ブロック深掘り設計へ全面刷新（Wikipedia全文＋AniList Cast/Staff/主題歌/視聴順カルテ・他作品混入ゼロの`generateSpotlightDeepDive`・本番3記事`18525034`/`18519718`/`18519706`更新） | done | 全26テスト(119件)＆`tsc --noEmit` PASS・`3609759`反映・Run`52008172728`で15/15件更新・本番3記事HTTP 200＆他作品混入ゼロ・文字数大幅充実検証済み |
| Phase 25 | 1作品紹介へ合法的な一般視聴者評価データ（AniListスコア分布/完走率/離脱率/投票タグ・ニコニコ公式配信各話コメントTOP3・Annict登録数）と両面本音レビュー（好評点／好みが分かれる点・生Wikipedia引用撤去・キャラ説明拡充）を追加し本番3記事を更新 | done | 14カルテ(評価統計13件/82名)同期・全26テスト(121件)＆`tsc --noEmit` PASS・本番反映完了 |
| Phase 26 | 1作品紹介の決定版5大拡充（①公式YouTube複数PV ②原作・コミカライズ比較ガイド ③制作秘話・演出こだわり ④用語集＆神回見どころ ⑤視聴者投票の類似おすすめアニメTOP4）を全実装し本番3記事へ反映 | done | 14カルテ(公式PV計20本/類似投票11件)同期・全26テスト(122件)＆`tsc --noEmit` PASS・本番反映完了 |
| Phase 27 | `anime-morning-digest`（`18535609`/`18519214`）を全面刷新（①厳選5大アニメニュース独自要約・外部リンクゼロ ②重複なし最新公式YouTube PV 5本 ③来期2027年冬アニメ期待度TOP10＋公式PV・公式サイト・予習導線・旧定型ブロック撤去） | done | 来期15作品(PV検証10本)同期・全27テスト(126件)＆`tsc --noEmit` PASS・本番反映完了 |
| Phase 28 | `anime-morning-digest` の空振りリンク解消＆YouTube埋め込み主役化（プランA：①ニュース枠へ検証済み公式PV直接埋込・未登録時はYouTube検索導線 ②続編判定`hasPrequel`＋基本タイトル化で前作予習リンク修正 ③未配信1期新作の空振りPrime/ABEMA撤去） | done | ニュースPV 7/8件＆来期PV 15/15件検証・全27テスト(128件)＆`tsc --noEmit` PASS・本番反映完了 |
| Phase 29 | 残り4つの旧テンプレート自動投稿枠（日曜朝`weekly-anime-game-wrapup`／火・木・金夜`game-hidden-gems-and-sales`・`game-want-to-play-radar`・`game-streamer-buzz-digest`）を雑誌特集型へ全面刷新し週14/14枠を品質統一（非ゲームノイズ除去・YouTubeタップ再生埋込・旧目次/バナー撤去） | done | 全27テスト(129件)＆`tsc --noEmit` PASS・本番4記事反映完了 |
| Phase 30 | プランA投稿整理（Livedoor AtomPub `DELETE`実装・重複/廃止公開6件＋検証用下書き10件の計16件削除・履歴同期・残存アニメ/ゲーム11記事の関連記事リンク再生成） | done | Run`52088665795`成功（16/16削除・履歴42件/下書き0件）・削除6URL=404／残存主力13URL=200／404内部リンク0件確認済み |
| Phase 31 | 改善案2・5・6実装＆本番11記事反映（ニュースPV汎用名誤一致ガード・続編タイトル整形順修正・作品カルテ自動拡張51件・SEO検索意図タイトル＆Schema.org Microdata[Article/ItemList/FAQPage]・YouTube再生数/LIVEバッジ＆Twitch日本語列名＆`game-streamer-popular`動画埋込・`videos.list`ログ/キャッシュ保持） | done | 全29テスト(135件)＆`tsc --noEmit` PASS・`5e6cfc1`反映・Run`52090946844`成功(11/11更新)・本番5URL検証でMicrodata保持/ガンダム誤一致解消/狼と香辛料整形修正確認済み（`YOUTUBE_API_KEY`/`TWITCH_*`も登録＆疎通反映済み） |
| Phase 32 | 週3回の`anime-work-spotlight`枠（月・水・金 08:00 JST）を独自看板企画「最強アニメキャラ考察」3本柱（月：キャラ徹底解剖16体／水：評価軸ランキング6テーマ／金：頂上対決12カード）へ刷新＋第1弾公開 | done | 全30テスト(138件)＆`tsc --noEmit` PASS・3種DRY-RUN PASS・Run`52107071775`成功・看板記事ID`18552629`(HTTP 200/カテゴリ`最強アニメキャラ考察`/Microdata 3種/Primeリンク10件)本番確認済み |
| Phase 33 | 朝スケジュール再バランス（月：1作深掘り／水：最強キャラ週1／金：美人キャラ週1新設）＋外部JSONレジストリ化＆キャラ追加CLI/GitHub Actionsフォーム構築＋美人キャラ第1弾公開 | done | 全31テスト(140件)＆`tsc --noEmit` PASS・`add-character.ts`両種DRY-RUN PASS・Run`52108132559`成功・美人第1弾ID`18552687`(猫猫・HTTP 200/カテゴリ`美人アニメキャラ特集`/Microdata/動画1件/Prime1件)本番確認済み |
| Phase 34 | 美人アニメキャラ批評をミス・ユニバース・ジャパン基準の5軸100点満点採点（知性・感性・人間性・内面・自信 各20点＋審査員総評＋現実基準での課題）へ全面刷新＋本番14記事更新 | done | 全31テスト(140件)＆`tsc --noEmit` PASS・全12キャラ採点データ＆`--scores`入力対応・Run`52185095783`成功(14/14更新)・本番ID`18552687`(猫猫88点/Rank S/5軸スコアバー/総評・課題/Microdata)確認済み |
| Phase 35 | 最強アニメキャラにも5軸100点満点採点システム（破壊規模・異能・防御・技術・普遍性 各20点＋総評＋減点ポイント）を全16キャラ・3種テンプレート（個別／ランキング／対決）・追加CLI/フォームへ実装＋本番14記事更新 | done | 全31テスト(140件)＆`tsc --noEmit` PASS・3種＆`--scores` DRY-RUN PASS・Run`52187644750`成功(14/14更新)・本番ID`18552629`(HTTP 200/5軸スコア表/95点S+/Microdata 3種)確認済み |
| Phase 36 | 全アニメ記事のトップサムネイル画像（薬屋のひとりごと等へのフォールバック含む`ag-eyecatch`・OGPフォールバックイラスト）を完全削除しテキストヒーローヘッダーへ統一＋本番公開記事一括更新 | done | 全31テスト(140件)＆`tsc --noEmit` PASS・`baf811a`反映・Run`52948868779`成功(19/19更新)・本番アニメ記事11件すべてHTTP 200＆`ag-eyecatch`/`ag-eyecatch-img`/`ogp-fallback`ゼロ確認済み（ゲーム記事は既存仕様維持） |
