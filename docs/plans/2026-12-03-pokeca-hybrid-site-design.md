# Pokeca Value & Deck Hub 全体設計書

**作成日**: 2026-12-03  
**プロジェクト名**: Pokeca Value & Deck Hub（ポケモンカード 高額取引ランキング × 環境最強デッキ統合サイト）

---

## 1. プロダクトコンセプトと差別化戦略

既存のポケモンカード関連メディアが「コレクター・投資家向けの相場サイト」と「競技プレイヤー向けのデッキサイト」に分断されている課題に対し、単一データベース上で**価値（3軸相場・鑑定グレード・売却手取り）**と**デッキ（Tier表・最安構築コスト・所持差分計算）**を統合するハイブリッドWebアプリケーションを構築する。

### コア価値
1. **3軸価格＋鑑定グレードの透明化**: ショップ販売最安値・フリマ直近成約中央値・店舗買取最高額を分離表示し、未鑑定および鑑定品（PSA10 / ARS10 / ARS10+ / BGS10）を切り替えてランキング・推移比較できる。
2. **同名・同効果カード自動マッピングによる現実的構築コスト算出**: デッキレシピ上の高レア版を「同レギュレーションで使用可能な最安通常版」に自動マッピングしつつ、「フルレート（最高レア）」との比較や、手持ちカード除外による「残りの必要購入予算」を即算する。
3. **出口別・売却手取りシミュレーター**: フリマ各社（Yahoo!フリマ 5%、magi 7%、スニダン 7.0〜9.5%、ラクマ 4.5〜10%、メルカリ・ヤフオク 10%）の手数料・送料・振込手数料控除後の実質手取り額と店舗最高買取額を可視化し、最適な売却出口を案内する。

---

## 2. システムアーキテクチャ

- **フロントエンド / SSG**: Next.js 15 (App Router / TypeScript) + Tailwind CSS (`output: 'export'` による静的生成、GitHub Pages サブパス `NEXT_PUBLIC_BASE_PATH` 対応)
- **テスト基盤**: Vitest + React Testing Library + jsdom
- **データ抽象化層 (`src/lib/repository.ts`)**:
  - MVP段階では `src/data/` 配下の構造化シードデータ（`// DUMMY DATA` 明示）を同期・非同期互換インターフェースで提供。
  - 将来 Cloudflare D1 (SQLite) + CardBase API + 楽天/Yahoo/提携ショップCSVパイプラインへ移行する際も、`src/lib/repository.ts` の内部実装のみ差し替えることで UI・計算ロジックをそのまま流用可能。

### 2階層カードデータベース構造
1. **`LogicalCard`（論理カード：ゲーム性能マスタ）**
   - `id`, `name`, `category`, `pokemonType`, `hp`, `regulationMark` (`H` / `I` / `J` / `BASIC_ENERGY` / `G`), `isAceSpec`, `isBasicEnergy`, `roleSummary`, `officialKeyword`
   - 有効スタンダードレギュレーションはコード内にハードコードせず、`ACTIVE_STANDARD_MARKS` マスタ定数として外出し、レギュ落ちに即座に追従できる設計とする。
2. **`PhysicalCard`（物理カード：収録パック・型番・相場マスタ）**
   - `id`, `logicalCardId`, `setCode`, `setName`, `cardNumber`, `rarity`, `releaseDate`, `updatedAt`, `priceDriver`, `priceDriverNote`
   - `ungraded` (3軸価格 + 在庫数 + 7日/30日騰落率)
   - `graded` (`PSA10` / `ARS10` / `ARS10+` / `BGS10` の各相場)
   - `priceHistory30d` (日次3軸価格推移)
3. **`DeckArchetype`（環境デッキマスタ）**
   - `slug`, `name`, `tier`, `sharePct`, `winRatePct`, `eventSampleCount`, `summary`, `playstyleNotes`, `strengths`, `weaknesses`, `cards` (厳密に60枚)

---

## 3. 法務・利用規約・2026年SEO防衛ライン

### 法務・規約遵守
1. **カード画像・ロゴの完全非転載**: 株式会社ポケモン公式サイトの画像やロゴは一切転載・直リンクしない。タイプ別カラーアクセント、レギュレーションマーク枠、レアリティバッジ、型番タイポグラフィで視認性を担保し、ビジュアル確認は公式トレーナーズウェブサイト検索への**テキストリンクのみ**を設置する。
2. **景品表示法（ステマ規制）遵守**: 全ページのファーストビューに「PR・アフィリエイト広告を利用しています」表記を表示する。
3. **高リスク案件の排除**: 改正景表法直罰化・集団訴訟等のリスクがあるオンラインオリパ案件は掲載せず、宅配買取比較・フリマ手取り比較・物販導線に特化する。
4. **免責・非公式明記**: `/legal/` ページおよび全ページフッターにて、株式会社ポケモン等とは一切関係のない非公式ファンサイトである旨を明記する。

### プログラマティックSEO 5原則
1. **データ充足ゲート (`shouldIndexCardPage`)**: 価格3軸がすべて `null` または履歴データ不足の薄いカードページには `robots: { index: false, follow: true }` を出力し、`sitemap.xml` からも自動除外する。
2. **共通定型文のHTML本文分離 (`HelpPopover`)**: 相場の見方や鑑定グレード解説など複数ページで重複する説明文は、クリック時のみ描画されるポップオーバーに分離する。
3. **誠実な `lastmod` 判定 (`shouldUpdateLastMod`)**: 実質的な価格変動（±3%以上）や採用デッキ数の変化があった場合のみ更新フラグを true とする。
4. **統合 JSON-LD (`buildCardJsonLd`)**: `WebPage` / `BreadcrumbList` / `Product` (`AggregateOffer`, `JPY`) を単一 `@graph` 配列で出力する。
5. **需要直結型タイトル・内部リンク**: カード詳細⇔採用環境デッキ⇔売却手取り比較を相互リンクで接続する。

---

## 4. 本番データ連携への差し替えガイド

`src/data/` 配下の全シードデータは MVP 用の `// DUMMY DATA` である。本番運用時は以下を差し替える：
1. `src/lib/repository.ts` 内の `getLogicalCards()`, `getPhysicalCards()`, `getDecks()` を、Cloudflare D1 クエリまたはビルド時バッチ生成 JSON 読み込みに置き換える。
2. 日本語カードテキストマスタは **CardBase API** 等の正規テキストAPIで同期する。
3. 国内価格3軸は **楽天市場API / Yahoo!ショッピングAPI / 提携カードショップCSV** および規約準拠の統計処理で定期更新する。
