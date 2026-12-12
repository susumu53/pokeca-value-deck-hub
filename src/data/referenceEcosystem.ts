export type EcosystemCategory =
  | 'api'
  | 'jp_market'
  | 'global_market'
  | 'jp_deck'
  | 'hybrid';

export type IntegrationMode = 'live_api' | 'api_ready' | 'live_rss' | 'cross_link';

export interface EcosystemSource {
  id: string;
  name: string;
  category: EcosystemCategory;
  integrationMode: IntegrationMode;
  url: string;
  summary: string;
}

export interface CrossCheckLink {
  id: string;
  name: string;
  badge: string;
  url: string;
  description: string;
}

export const ECOSYSTEM_CATEGORY_LABELS: Record<EcosystemCategory, string> = {
  api: '正規API・オープンデータ連携',
  jp_market: '国内相場・買取・価格推移',
  global_market: '海外相場・鑑定価格ガイド',
  jp_deck: '国内大会・環境デッキメディア',
  hybrid: '相場×デッキ ハイブリッド先行モデル',
};

export const INTEGRATION_MODE_META: Record<
  IntegrationMode,
  { label: string; badgeClass: string }
> = {
  live_api: {
    label: 'API直接取得',
    badgeClass: 'border-emerald-300 bg-emerald-50 text-emerald-800',
  },
  api_ready: {
    label: 'APIコネクタ対応',
    badgeClass: 'border-sky-300 bg-sky-50 text-sky-800',
  },
  live_rss: {
    label: '公式RSS自動取得',
    badgeClass: 'border-indigo-300 bg-indigo-50 text-indigo-800',
  },
  cross_link: {
    label: '公式横断リンク',
    badgeClass: 'border-slate-300 bg-slate-50 text-slate-700',
  },
};

export const ECOSYSTEM_SOURCES: EcosystemSource[] = [
  // --- 正規API・オープンデータ ---
  {
    id: 'tcgdex-api',
    name: 'TCGdex API',
    category: 'api',
    integrationMode: 'live_api',
    url: 'https://tcgdex.dev/',
    summary: '多言語・日本語カードDBとCardmarket海外リアルタイム相場・最新拡張パック一覧を取得（キー不要・著作権配慮でテキスト/相場のみ使用）。',
  },
  {
    id: 'cardbase-api',
    name: 'CardBase API',
    category: 'api',
    integrationMode: 'api_ready',
    url: 'https://pokecaai.vercel.app/',
    summary: '日本版H〜Jレギュレーション特化の日本語テキストAPI。CARDBASE_API_KEY設定で特性・ワザ・進化情報を同期可能。',
  },
  {
    id: 'yahoo-shopping-api',
    name: 'Yahoo!ショッピングAPI (V3)',
    category: 'api',
    integrationMode: 'live_api',
    url: 'https://developer.yahoo.co.jp/webapi/shopping/',
    summary: '国内カードショップの実売最安値・在庫数・商品URL・600×600正規商品サムネイル画像を取得。',
  },
  {
    id: 'rakuten-api',
    name: '楽天市場 商品検索API',
    category: 'api',
    integrationMode: 'api_ready',
    url: 'https://webservice.rakuten.co.jp/',
    summary: 'RAKUTEN_APP_ID設定で楽天市場出店カードショップの実在庫・価格・商品サムネイルを追加取得可能。',
  },
  {
    id: 'limitless-tcg',
    name: 'Limitless TCG API',
    category: 'api',
    integrationMode: 'live_api',
    url: 'https://play.limitlesstcg.com/decks',
    summary: '海外・世界スタンダード大会の開催結果と上位デッキ分布（シェア・優勝数・TOP8数）をライブ集計。',
  },

  // --- 国内相場・価格推移 ---
  {
    id: 'torechart',
    name: 'トレチャート',
    category: 'jp_market',
    integrationMode: 'cross_link',
    url: 'https://torechart.com/pokemon',
    summary: '国内カードショップ横断の販売最安・高騰下落ランキングを参照して価格の裏取りが可能。',
  },
  {
    id: 'pokeka-app',
    name: 'pokeka.app',
    category: 'jp_market',
    integrationMode: 'cross_link',
    url: 'https://pokeka.app/',
    summary: 'ポケカ相場推移やフリマ取引・PSA鑑定品相場の変動チェックに活用。',
  },
  {
    id: 'foliva',
    name: 'FOLIVA',
    category: 'jp_market',
    integrationMode: 'cross_link',
    url: 'https://foliva.jp/',
    summary: 'トレカ価格・相場ランキングや新弾カードの値動き比較に対応。',
  },
  {
    id: 'tradecard',
    name: 'TradeCard（トレカジャパン）',
    category: 'jp_market',
    integrationMode: 'cross_link',
    url: 'https://tradecard.jp/',
    summary: '全国カードショップの買取価格・販売相場比較の横断参照先。',
  },
  {
    id: 'bookoff-tcg-selllist',
    name: 'BOOKOFF公式 トレカ高価買取リスト',
    category: 'jp_market',
    integrationMode: 'live_api',
    url: 'https://www.bookoff.co.jp/selllist/tcg/index.html',
    summary: 'BOOKOFF公式のトレーディングカード高価買取リストからポケモンカード実測買取価格を自動取得。',
  },
  {
    id: 'pokeca-chart',
    name: 'ポケカチャート（みんなのポケカ相場 GR）',
    category: 'jp_market',
    integrationMode: 'cross_link',
    url: 'https://grading.pokeca-chart.com/',
    summary: 'PSA10や未開封BOXを含むコレクター向け長期価格推移チャートを確認可能。',
  },
  {
    id: 'altema',
    name: 'Altema（ポケカチ）',
    category: 'jp_market',
    integrationMode: 'cross_link',
    url: 'https://altema.jp/pokemoncard/',
    summary: '当たりカードランキング・買取相場目安・封入率情報の総合メディア。',
  },

  // --- 海外相場・鑑定 ---
  {
    id: 'pricecharting',
    name: 'PriceCharting',
    category: 'global_market',
    integrationMode: 'cross_link',
    url: 'https://www.pricecharting.com/category/pokemon-cards',
    summary: '未鑑定・PSA10・BGS10などグレード別の海外成約推移を型番検索で直接照合。',
  },
  {
    id: 'tcgplayer',
    name: 'TCGplayer',
    category: 'global_market',
    integrationMode: 'cross_link',
    url: 'https://www.tcgplayer.com/categories/trading-and-collectible-card-games/pokemon/price-guides',
    summary: '北米市場の実売マーケットプライス（USD基準）と在庫状況を直接確認。',
  },

  // --- 国内デッキ・環境メディア ---
  {
    id: 'pokekameshi',
    name: 'ポケカ飯',
    category: 'jp_deck',
    integrationMode: 'live_rss',
    url: 'https://pokekameshi.com/strongestdeck-tire/',
    summary: '公式RSSからジムバトル・シティリーグ優勝レシピ速報の見出しを自動取得し、元記事へリンク。',
  },
  {
    id: 'pokecabook',
    name: 'ポケカブック',
    category: 'jp_deck',
    integrationMode: 'live_rss',
    url: 'https://pokecabook.com/archives/26148',
    summary: '公式RSSから環境Tier表・優勝デッキまとめの新着見出しを自動取得し、元記事へリンク。',
  },
  {
    id: 'cardrush-media',
    name: 'カードラッシュメディア',
    category: 'jp_deck',
    integrationMode: 'cross_link',
    url: 'https://cardrush.media/pokemon/articles/981',
    summary: '大手ショップ運営メディアによる環境Tier表・レギュレーション・禁止カード解説。',
  },
  {
    id: 'dmm-myca',
    name: 'DMMマイカ',
    category: 'jp_deck',
    integrationMode: 'cross_link',
    url: 'https://myca.dmm.com/pokemon-trading-card-game/column/player-4',
    summary: 'シティリーグ・CL入賞集計データとトレカ資産管理プラットフォームの公式コラム。',
  },
  {
    id: 'pokeka-win-decks',
    name: 'ポケカ入賞デッキ（WinDecks）',
    category: 'jp_deck',
    integrationMode: 'cross_link',
    url: 'https://pokeka-win-decks.jp/',
    summary: '12万件超の公式大会・シティリーグ入賞デッキアーカイブを横断検索。',
  },
  {
    id: 'hashimu',
    name: 'ハシム（ポケカ優勝デッキ）',
    category: 'jp_deck',
    integrationMode: 'cross_link',
    url: 'https://hashimu.com/decks',
    summary: '3万件超の毎日更新される大会優勝デッキレシピデータベースを参照。',
  },

  // --- ハイブリッド先駆 ---
  {
    id: 'pokecazilla',
    name: 'ポケカジラ',
    category: 'hybrid',
    integrationMode: 'cross_link',
    url: 'https://pokecazilla.com/',
    summary: 'ショップ価格比較・環境メタ分析・新弾抽選情報を統合した先駆的ポータル。',
  },
  {
    id: 'pokeca-synergy-hub',
    name: 'ポケカシナジーハブ',
    category: 'hybrid',
    integrationMode: 'cross_link',
    url: 'https://pokeca-synergy-hub.com/deck/cost.php',
    summary: 'デッキコードベースの最安構築費用・所持差分算出モデルの参考先。',
  },
  {
    id: 'arush',
    name: 'arush.jp',
    category: 'hybrid',
    integrationMode: 'cross_link',
    url: 'https://arush.jp/media/pokeca-environment/',
    summary: '入賞シェア統計とデッキ予算帯（5千円未満〜1.5万円超）分析の参考メディア。',
  },

  // --- 追加連携中の公式・専門メディアRSS ---
  {
    id: 'pokemon-card-official',
    name: 'ポケモンカードゲーム公式 (お知らせRSS)',
    category: 'jp_deck',
    integrationMode: 'live_rss',
    url: 'https://www.pokemon-card.com/info/',
    summary: 'GoogleニュースRSS経由で公式サイトの新弾発表・公式大会・イベントお知らせを自動追跡。',
  },
  {
    id: 'pokecardlab',
    name: 'ポケカードラボ',
    category: 'jp_deck',
    integrationMode: 'live_rss',
    url: 'https://pokecardlab.com/',
    summary: 'WordPress公式RSSからシティリーグ・ジムバトルの最新優勝デッキレシピ見出しを自動取得。',
  },
  {
    id: 'hareruya2',
    name: '晴れる屋2 (ハレツーメディア)',
    category: 'jp_market',
    integrationMode: 'live_rss',
    url: 'https://www.hareruya2.com/blogs/news',
    summary: 'Shopify公式Atomフィードからポケカ専門店のデッキ解説・注目カード企画を自動取得。',
  },
  {
    id: '4gamer-pokeca',
    name: '4Gamer.net (ポケカ専用)',
    category: 'jp_deck',
    integrationMode: 'live_rss',
    url: 'https://www.4gamer.net/games/256/G025620/index_news.html',
    summary: 'アナログ版ポケカ専用XMLフィードから新弾情報・抽選販売・業界ニュースを取得。',
  },
  {
    id: 'inside-games',
    name: 'インサイド (ポケカ抽出)',
    category: 'jp_deck',
    integrationMode: 'live_rss',
    url: 'https://www.inside-games.jp/rss/',
    summary: 'RDFフィードから「ポケカ／ポケモンカード」関連記事のみを抽出（ポケポケ除外）。',
  },
  {
    id: 'gamewatch',
    name: 'GAME Watch (ポケカ抽出)',
    category: 'jp_deck',
    integrationMode: 'live_rss',
    url: 'https://game.watch.impress.co.jp/',
    summary: 'RDFフィードから新製品・ポケセン関連ニュースをキーワード抽出して連携。',
  },
  {
    id: 'note-pokeka',
    name: 'note (#ポケカ考察)',
    category: 'jp_deck',
    integrationMode: 'live_rss',
    url: 'https://note.com/hashtag/%E3%83%9D%E3%82%B1%E3%82%AB',
    summary: 'note公式ハッシュタグRSSからプレイヤーの大会レポート・環境考察・相場記録を厳選抽出。',
  },
  {
    id: 'pokebeach',
    name: 'PokéBeach (海外速報)',
    category: 'global_market',
    integrationMode: 'live_rss',
    url: 'https://www.pokebeach.com/',
    summary: '海外最大のポケモンTCGニュースメディアから英語圏の新弾・プロモ・製品情報を自動取得。',
  },
];

export function buildCardCrossCheckLinks(
  cardName: string,
  setCode: string,
  cardNumber: string,
): CrossCheckLink[] {
  const qName = encodeURIComponent(cardName);
  const qFull = encodeURIComponent(`${cardName} ${setCode} ${cardNumber}`);
  const qGlobal = encodeURIComponent(`Pokemon ${cardNumber}`);

  return [
    {
      id: 'torechart',
      name: 'トレチャート',
      badge: '国内EC横断',
      url: `https://torechart.com/pokemon`,
      description: '国内ショップ最安値比較',
    },
    {
      id: 'pokeka-app',
      name: 'pokeka.app',
      badge: '国内相場',
      url: `https://pokeka.app/`,
      description: '相場・価格推移確認',
    },
    {
      id: 'foliva',
      name: 'FOLIVA',
      badge: '相場ランキング',
      url: `https://foliva.jp/`,
      description: '高騰・下落ランキング',
    },
    {
      id: 'tradecard',
      name: 'TradeCard',
      badge: '買取比較',
      url: `https://tradecard.jp/`,
      description: '店舗買取表比較',
    },
    {
      id: 'bookoff-selllist',
      name: 'BOOKOFF公式買取表',
      badge: '公式買取実測',
      url: 'https://www.bookoff.co.jp/selllist/tcg/index.html',
      description: '公式高価買取リスト',
    },
    {
      id: 'pokeca-chart',
      name: 'ポケカチャート',
      badge: 'PSA推移',
      url: `https://grading.pokeca-chart.com/`,
      description: 'PSA10・長期チャート',
    },
    {
      id: 'altema',
      name: 'Altema',
      badge: '買取目安',
      url: `https://altema.jp/pokemoncard/`,
      description: '当たり・買取目安',
    },
    {
      id: 'pokecazilla',
      name: 'ポケカジラ',
      badge: '価格+メタ',
      url: `https://pokecazilla.com/`,
      description: '在庫比較・大会採用',
    },
    {
      id: 'dmm-myca',
      name: 'DMMマイカ',
      badge: 'アプリ相場',
      url: `https://myca.dmm.com/pokemon-trading-card-game/column/player-4`,
      description: '実売・資産管理',
    },
    {
      id: 'pricecharting',
      name: 'PriceCharting',
      badge: '海外PSA/BGS',
      url: `https://www.pricecharting.com/search-products?q=${qGlobal}&type=prices`,
      description: `型番 ${cardNumber} の海外相場`,
    },
    {
      id: 'tcgplayer',
      name: 'TCGplayer',
      badge: '北米Market',
      url: `https://www.tcgplayer.com/search/pokemon/product?q=${qFull}`,
      description: `北米市場検索 (${setCode})`,
    },
    {
      id: 'google-cross',
      name: '国内買取・相場一括検索',
      badge: '検索ショートカット',
      url: `https://www.google.com/search?q=${encodeURIComponent(`${cardName} ${setCode} ${cardNumber} 買取 相場`)}`,
      description: `${qName ? `${cardName} ` : ''}最新買取表を検索`,
    },
  ];
}

export function buildDeckCrossCheckLinks(deckName: string): CrossCheckLink[] {
  const cleanName = deckName.split('（')[0].trim();
  const qDeck = encodeURIComponent(cleanName);

  return [
    {
      id: 'pokekameshi',
      name: 'ポケカ飯',
      badge: 'Tier・優勝速報',
      url: 'https://pokekameshi.com/strongestdeck-tire/',
      description: 'シティ・ジムバトル入賞まとめ',
    },
    {
      id: 'pokecabook',
      name: 'ポケカブック',
      badge: 'Tier表',
      url: 'https://pokecabook.com/archives/26148',
      description: '環境デッキランキング',
    },
    {
      id: 'cardrush-media',
      name: 'カードラッシュメディア',
      badge: '環境解説',
      url: 'https://cardrush.media/pokemon/articles/981',
      description: 'ショップ目線のTier・構築解説',
    },
    {
      id: 'dmm-myca',
      name: 'DMMマイカ',
      badge: '入賞シェア集計',
      url: 'https://myca.dmm.com/pokemon-trading-card-game/column/player-4',
      description: 'シティリーグ・CL集計統計',
    },
    {
      id: 'pokeka-win-decks',
      name: 'ポケカ入賞デッキ',
      badge: '12万件超DB',
      url: 'https://pokeka-win-decks.jp/',
      description: '大会入賞レシピ検索',
    },
    {
      id: 'hashimu',
      name: 'ハシム',
      badge: '3万件超DB',
      url: 'https://hashimu.com/decks',
      description: '毎日更新の優勝構築',
    },
    {
      id: 'pokeca-synergy-hub',
      name: 'ポケカシナジーハブ',
      badge: '構築予算',
      url: 'https://pokeca-synergy-hub.com/deck/cost.php',
      description: 'デッキコード予算比較',
    },
    {
      id: 'arush',
      name: 'arush.jp',
      badge: '費用帯×Tier',
      url: 'https://arush.jp/media/pokeca-environment/',
      description: '構築コスト帯別環境分析',
    },
    {
      id: 'limitless',
      name: 'Limitless TCG',
      badge: '海外大会メタ',
      url: `https://play.limitlesstcg.com/decks?q=${qDeck}`,
      description: '世界大会最新入賞率',
    },
  ];
}
