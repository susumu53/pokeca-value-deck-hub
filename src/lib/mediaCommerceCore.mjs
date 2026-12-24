export const GAME_COMMERCE_SPECS = [
  {
    id: 'gaming-headset',
    pillar: 'game',
    badge: 'FPS・配信視聴',
    query: 'ゲーミングヘッドセット 軽量 FPS',
    amazonKeyword: 'ゲーミングヘッドセット 軽量 FPS',
  },
  {
    id: 'pc-controller',
    pillar: 'game',
    badge: 'Steam・Switch',
    query: 'PC Switch ワイヤレスコントローラー',
    amazonKeyword: 'Steam コントローラー ワイヤレス',
  },
  {
    id: 'nvme-ssd',
    pillar: 'game',
    badge: 'ロード高速化',
    query: 'NVMe M.2 SSD 2TB ヒートシンク',
    amazonKeyword: 'NVMe SSD 2TB ヒートシンク ゲーム',
  },
  {
    id: 'usb-mic',
    pillar: 'game',
    badge: '実況・ボイチャ',
    query: 'USB コンデンサーマイク 配信 ゲーミング',
    amazonKeyword: 'USB コンデンサーマイク 配信 ゲーミング',
  },
  {
    id: 'gaming-mouse',
    pillar: 'game',
    badge: '精密操作',
    query: 'ゲーミングマウス 軽量 ワイヤレス',
    amazonKeyword: 'ゲーミングマウス 軽量 ワイヤレス',
  },
  {
    id: 'gaming-monitor',
    pillar: 'game',
    badge: '高リフレッシュ',
    query: 'ゲーミングモニター 24インチ 144Hz',
    amazonKeyword: 'ゲーミングモニター 24インチ 144Hz',
  },
  {
    id: 'switch-software',
    pillar: 'game',
    badge: 'Switch注目作',
    query: 'Nintendo Switch ゲームソフト 人気',
    amazonKeyword: 'Nintendo Switch ゲームソフト 人気',
  },
  {
    id: 'ps5-software',
    pillar: 'game',
    badge: 'PS5注目作',
    query: 'PS5 ゲームソフト 人気',
    amazonKeyword: 'PS5 ゲームソフト 人気',
  },
];

const EVERGREEN_ANIME_SPECS = [
  {
    id: 'anime-comic-set',
    badge: '原作コミック',
    query: '人気アニメ 原作コミック セット',
    amazonKeyword: '人気アニメ 原作コミック 全巻セット',
  },
  {
    id: 'anime-bluray',
    badge: 'Blu-ray・円盤',
    query: 'アニメ Blu-ray 完全生産限定版',
    amazonKeyword: 'アニメ Blu-ray 限定版',
  },
  {
    id: 'anime-figure',
    badge: 'フィギュア',
    query: 'アニメ スケールフィギュア',
    amazonKeyword: 'アニメ スケールフィギュア',
  },
  {
    id: 'anime-jump-comic',
    badge: '最新コミック',
    query: 'ジャンプ コミック 新刊',
    amazonKeyword: 'ジャンプ コミック 新刊',
  },
  {
    id: 'anime-artbook',
    badge: '公式設定資料',
    query: 'アニメ 設定資料集 公式イラスト集',
    amazonKeyword: 'アニメ 設定資料集 イラスト集',
  },
  {
    id: 'anime-goods-acrylic',
    badge: '関連グッズ',
    query: 'アニメ アクリルスタンド グッズ',
    amazonKeyword: 'アニメ アクリルスタンド 公式',
  },
];

function cleanAnimeTitleForQuery(rawTitle) {
  if (typeof rawTitle !== 'string') return '';
  const cleaned = rawTitle
    .normalize('NFKC')
    .replace(/【[^】]*】/g, ' ')
    .replace(/\[[^\]]*\]/g, ' ')
    .replace(/「([^」]*)」/g, ' $1 ')
    .replace(/第\d+[話期章幕回].*$/g, '')
    .replace(/(Season|シーズン)\s*\d+.*$/i, '')
    .replace(/[:：].*$/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  if (cleaned.length < 2 || cleaned.length > 26) return '';
  if (/^(アニメ|新作|特番|放送|公式|ニュース|配信)/.test(cleaned)) return '';
  return cleaned;
}

export function buildAnimeCommerceQueries(animeSources = {}, _feeds = {}, maxCount = 8) {
  const specs = [];
  const seenKeys = new Set();

  const pushUnique = (spec) => {
    const key = spec.query.toLowerCase().replace(/\s+/g, '');
    if (seenKeys.has(key) || specs.length >= maxCount) return;
    seenKeys.add(key);
    specs.push({ ...spec, pillar: 'anime' });
  };

  // Seed up to 4 trending titles from Netflix Japan Top 10 & Syoboi Calendar
  const titleCandidates = [];
  for (const entry of animeSources?.netflix?.japanTop10 ?? []) {
    if (entry?.showTitle) titleCandidates.push({ title: entry.showTitle, badge: '話題作・原作' });
  }
  for (const entry of animeSources?.syoboi?.todayTomorrow ?? []) {
    if (entry?.title) titleCandidates.push({ title: entry.title, badge: '放送中・関連' });
  }

  let dynamicCount = 0;
  for (const candidate of titleCandidates) {
    if (dynamicCount >= 4) break;
    const clean = cleanAnimeTitleForQuery(candidate.title);
    if (!clean) continue;
    const suffix = dynamicCount % 2 === 0 ? 'コミック' : 'Blu-ray';
    pushUnique({
      id: `anime-trend-${dynamicCount + 1}`,
      badge: candidate.badge,
      query: `${clean} ${suffix}`,
      amazonKeyword: `${clean} ${suffix}`,
    });
    dynamicCount += 1;
  }

  // Fill remaining slots with evergreen high-converting anime categories
  for (const spec of EVERGREEN_ANIME_SPECS) {
    pushUnique(spec);
  }

  return specs.slice(0, maxCount);
}

function isValidYahooImageUrl(url) {
  return (
    typeof url === 'string' &&
    /^https:\/\/item-shopping\.c\.yimg\.jp\//i.test(url.trim())
  );
}

function extractImageUrl(hit) {
  const candidates = [
    hit?.exImage?.url,
    hit?.image?.medium,
    hit?.image?.small,
  ];
  for (const cand of candidates) {
    if (isValidYahooImageUrl(cand)) {
      return cand.trim();
    }
  }
  return null;
}

export function selectBestCommerceHit(hits, spec, wrapYahooUrl = (u) => u) {
  if (!Array.isArray(hits)) return null;
  for (const hit of hits) {
    const title = typeof hit?.name === 'string' ? hit.name.trim() : '';
    const rawUrl = typeof hit?.url === 'string' ? hit.url.trim() : '';
    const priceYen = Math.round(Number(hit?.price) || 0);
    const imageUrl = extractImageUrl(hit);
    const shopName = typeof hit?.seller?.name === 'string' ? hit.seller.name.trim() : 'Yahoo!ショッピング';
    if (!title || !rawUrl || priceYen <= 0 || !imageUrl) continue;
    if (!/^https?:\/\/[a-z0-9.-]*yahoo\.co\.jp\//i.test(rawUrl)) continue;
    // Skip ultra-cheap sticker/junk accessories when querying main categories
    if (spec.id === 'nvme-ssd' && priceYen < 5000) continue;
    if (spec.id === 'gaming-monitor' && priceYen < 8000) continue;
    if ((spec.id === 'switch-software' || spec.id === 'ps5-software') && priceYen < 1500) continue;

    return {
      id: spec.id,
      pillar: spec.pillar,
      badge: spec.badge,
      query: spec.query,
      title: title.length > 64 ? `${title.slice(0, 63)}…` : title,
      priceYen,
      shopName,
      imageUrl,
      yahooUrl: wrapYahooUrl(rawUrl),
      amazonKeyword: spec.amazonKeyword,
    };
  }
  return null;
}
