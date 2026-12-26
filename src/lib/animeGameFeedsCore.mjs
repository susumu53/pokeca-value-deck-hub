import { dedupeFeedItems, parseFeedXml } from './feedParserCore.mjs';

export const ANIME_GAME_BOT_USER_AGENT =
  'AnimeGameBlogBot/1.0 (+https://pokmon.doorblog.jp/)';

const COMMON_EXCLUDES = [
  '競艇',
  '競馬',
  '競輪',
  'ボートレース',
  'パチンコ',
  'スロット',
  'オンラインカジノ',
  'FX',
  '仮想通貨',
  'ログイン',
];

const ANIME_KEYWORDS = [
  'アニメ',
  '声優',
  '劇場版',
  '主題歌',
  'op',
  'ed',
  '放送',
  'netflix',
  'dmm tv',
  'u-next',
  'dアニメ',
  'コミック',
  '漫画',
  'マンガ',
];

const GAME_KEYWORDS = [
  'ゲーム',
  'steam',
  'switch',
  'ps5',
  'xbox',
  'pc',
  'nintendo',
  '任天堂',
  'カプコン',
  'スクエニ',
  'rpg',
  'インディー',
  '体験版',
  'セール',
  '実況',
  '配信',
  'ポケモン',
  'eスポーツ',
];

export const ANIME_GAME_FEED_SOURCES = [
  {
    sourceId: 'animeanime',
    sourceName: 'アニメ！アニメ！',
    sourceCategory: 'anime',
    url: 'https://animeanime.jp/rss20/index.rdf',
    maxItems: 25,
    maxAgeDays: 14,
    excludeKeywords: COMMON_EXCLUDES,
  },
  {
    sourceId: 'comic-natalie',
    sourceName: 'コミックナタリー',
    sourceCategory: 'anime',
    url: 'https://natalie.mu/comic/feed/news',
    maxItems: 25,
    maxAgeDays: 14,
    excludeKeywords: COMMON_EXCLUDES,
  },
  {
    sourceId: 'gnews-anime-new',
    sourceName: 'Googleニュース（アニメ新作）',
    sourceCategory: 'anime',
    url: 'https://news.google.com/rss/search?q=%E3%82%A2%E3%83%8B%E3%83%A1+%E6%96%B0%E4%BD%9C&hl=ja&gl=JP&ceid=JP:ja',
    maxItems: 20,
    maxAgeDays: 14,
    excludeKeywords: COMMON_EXCLUDES,
  },
  {
    sourceId: 'gnews-anime-season',
    sourceName: 'Googleニュース（今期・映画アニメ）',
    sourceCategory: 'anime',
    url: 'https://news.google.com/rss/search?q=%E4%BB%8A%E6%9C%9F%E3%82%A2%E3%83%8B%E3%83%A1+OR+%E3%82%A2%E3%83%8B%E3%83%A1%E5%8C%96+OR+%E6%98%A0%E7%94%BB%E3%82%A2%E3%83%8B%E3%83%A1&hl=ja&gl=JP&ceid=JP:ja',
    maxItems: 20,
    maxAgeDays: 14,
    excludeKeywords: COMMON_EXCLUDES,
  },
  {
    sourceId: 'gnews-anime-airing',
    sourceName: 'Googleニュース（放送中アニメ・話題）',
    sourceCategory: 'anime',
    url: 'https://news.google.com/rss/search?q=TV%E3%82%A2%E3%83%8B%E3%83%A1+%E6%94%BE%E9%80%81%E4%B8%AD+OR+%E6%9C%80%E7%B5%82%E5%9B%9E+OR+%E5%8F%8D%E9%9F%BF&hl=ja&gl=JP&ceid=JP:ja',
    maxItems: 20,
    maxAgeDays: 14,
    excludeKeywords: COMMON_EXCLUDES,
  },
  {
    sourceId: '4gamer-all',
    sourceName: '4Gamer.net',
    sourceCategory: 'game',
    url: 'https://www.4gamer.net/rss/index.xml',
    maxItems: 12,
    maxAgeDays: 14,
    excludeKeywords: COMMON_EXCLUDES,
  },
  {
    sourceId: 'gamewatch-all',
    sourceName: 'GAME Watch',
    sourceCategory: 'game',
    url: 'https://game.watch.impress.co.jp/data/rss/1.0/gmw/feed.rdf',
    maxItems: 12,
    maxAgeDays: 14,
    excludeKeywords: COMMON_EXCLUDES,
  },
  {
    sourceId: 'inside-games-all',
    sourceName: 'インサイド',
    sourceCategory: 'game',
    url: 'https://www.inside-games.jp/rss/index.rdf',
    maxItems: 10,
    maxAgeDays: 14,
    excludeKeywords: COMMON_EXCLUDES,
  },
  {
    sourceId: 'denfaminicogamer',
    sourceName: '電ファミニコゲーマー',
    sourceCategory: 'game',
    url: 'https://news.denfaminicogamer.jp/feed',
    maxItems: 10,
    maxAgeDays: 14,
    excludeKeywords: COMMON_EXCLUDES,
  },
  {
    sourceId: 'automaton-jp',
    sourceName: 'AUTOMATON',
    sourceCategory: 'game',
    url: 'https://automaton-media.com/feed/',
    maxItems: 10,
    maxAgeDays: 14,
    excludeKeywords: COMMON_EXCLUDES,
  },
  {
    sourceId: 'gnews-game-new',
    sourceName: 'Googleニュース（新作ゲーム）',
    sourceCategory: 'game',
    url: 'https://news.google.com/rss/search?q=Nintendo+Switch+OR+PS5+OR+Steam+%E6%96%B0%E4%BD%9C%E3%82%B2%E3%83%BC%E3%83%A0&hl=ja&gl=JP&ceid=JP:ja',
    maxItems: 10,
    maxAgeDays: 14,
    excludeKeywords: COMMON_EXCLUDES,
  },
  {
    sourceId: 'gigazine-mixed',
    sourceName: 'GIGAZINE',
    sourceCategory: 'mixed',
    url: 'https://gigazine.net/news/rss_2.0/',
    maxItems: 15,
    maxAgeDays: 14,
    includeKeywords: ['アニメ', '声優', 'ゲーム', 'steam', 'switch', 'ps5', 'nintendo', 'ポケモン', 'rpg', 'インディー'],
    excludeKeywords: COMMON_EXCLUDES,
  },
];

export function parseAnimeGameFeedXml(xml, sourceConfig, nowDate = new Date()) {
  return parseFeedXml(xml, sourceConfig, nowDate);
}

function isAnimeDominant(item) {
  const text = `${item.title ?? ''} ${item.summary ?? ''} ${item.category ?? ''}`.toLowerCase();
  const animeScore = ANIME_KEYWORDS.filter((kw) => text.includes(kw)).length;
  const gameScore = GAME_KEYWORDS.filter((kw) => text.includes(kw)).length;
  return animeScore > 0 && animeScore >= gameScore;
}

export function classifyAndDedupeAnimeGameItems(items) {
  const deduped = dedupeFeedItems(items);
  const animeItems = [];
  const gameItems = [];

  for (const item of deduped) {
    if (item.sourceCategory === 'anime') {
      animeItems.push(item);
    } else if (item.sourceCategory === 'game') {
      gameItems.push(item);
    } else if (isAnimeDominant(item)) {
      animeItems.push(item);
    } else {
      gameItems.push(item);
    }
  }

  return {
    animeItems,
    gameItems,
  };
}
