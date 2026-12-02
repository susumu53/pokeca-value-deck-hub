# Pokeca Value & Deck Hub 実装計画書

> **For Antigravity:** `.agent/workflows/execute-plan.md` / single-flow-task-execution 準拠で Step 1〜7 を順次実行し、`docs/plans/task.md` を更新する。

**Goal:** 法務・規約・SEO防衛ラインを組み込んだ「ポケモンカード 高額取引ランキング × 強いデッキ集」静的Webアプリ（Next.js + TypeScript + Tailwind CSS）をTDDで構築し、公開GitHubリポジトリおよび GitHub Pages へデプロイする。

**Tech Stack:** Next.js 15 (`output: 'export'`), React 19, TypeScript, Tailwind CSS v3, Vitest, Testing Library, Lucide React, GitHub Actions (`deploy-pages`).

## タスク一覧
- **Step 1**: 設計書・実装計画書・`docs/plans/task.md` 作成、`.gitignore` 整備、Git初期化 (`main`)
- **Step 2**: `package.json`, `tsconfig.json`, `next.config.mjs`, `tailwind.config.ts`, `vitest.config.ts`, `public/.nojekyll` 作成と依存インストール
- **Step 3**: `src/types/domain.ts`、2階層カードDBシード（`logicalCards.ts`, `physicalCards.ts`, `decks.ts` — 全6デッキ60枚完全収録・`// DUMMY DATA` 明記）、`src/lib/repository.ts` 実装
- **Step 4**: TDD（Red -> Green）による `deckValidator`, `deckCost`, `payoutSimulator`, `ranking`, `seoGate`, `customDeckParser` 実装と単体テスト全通過
- **Step 5**: 法務・PR・画像非転載準拠 UI コンポーネント（`Header`, `Footer`, `CardVisualBadge`, `PriceTrendChart`, `PayoutSimulator`, `InteractiveDeckBuilder`, `HelpPopover`）実装
- **Step 6**: App Router 全7ルート（`/`, `/ranking`, `/cards/[id]`, `/decks`, `/decks/[slug]`, `/calculator`, `/legal`）および `sitemap.ts`, `robots.ts` 実装
- **Step 7**: `npm.cmd test`, `npm.cmd run lint`, `npm.cmd run build` (`out/` 検証)、`.github/workflows/deploy.yml` 作成、公開GitHubリポジトリ作成・Push・GitHub Pages 有効化と疎通確認
