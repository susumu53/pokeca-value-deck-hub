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
    query: '人気アニメ コミック 新刊 セット',
    amazonKeyword: '人気アニメ コミック 新刊 セット',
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
  if (/特別編成|特番|放送休止/.test(rawTitle)) return '';
  const cleaned = rawTitle
    .normalize('NFKC')
    .replace(/【[^】]*】/g, ' ')
    .replace(/\[[^\]]*\]/g, ' ')
    .replace(/「([^」]*)」/g, ' $1 ')
    .replace(/第\d+[話期章幕回].*$/g, '')
    .replace(/\b\d+(st|nd|rd|th)\s+season\b.*$/i, '')
    .replace(/[:：]?\s*(Season|シーズン)\s*\d+.*$/i, '')
    .replace(/[～~][^～~]*[～~]\s*$/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  if (cleaned.length < 2 || cleaned.length > 28) return '';
  if (/^(アニメ|新作|特番|放送|公式|ニュース|配信|特別)/.test(cleaned)) return '';
  return cleaned;
}

function hasJapaneseChars(text) {
  return typeof text === 'string' && /[\u3040-\u30ff\u3400-\u9fff]/.test(text);
}

const EXCLUDED_ANIME_HIT_PATTERN =
  /Philharmonic|LIVE\s+TOUR|CONCERT|マグネット・磁石|缶バッジ中古|ステッカー/i;

export function buildAnimeCommerceQueries(animeSources = {}, _feeds = {}, maxCount = 8) {
  const specs = [];
  const seenKeys = new Set();

  const pushUnique = (spec) => {
    const key = spec.query.toLowerCase().replace(/\s+/g, '');
    if (seenKeys.has(key) || specs.length >= maxCount) return;
    seenKeys.add(key);
    specs.push({ ...spec, pillar: 'anime' });
  };

  // Prioritize genuine Japanese anime titles: Syoboi -> Annict -> Kitsu (JP) -> Netflix (JP only)
  const titleCandidates = [];
  for (const entry of animeSources?.syoboi?.todayTomorrow ?? []) {
    if (entry?.title && hasJapaneseChars(entry.title)) {
      titleCandidates.push({ title: entry.title, badge: '放送中・原作' });
    }
  }
  for (const work of animeSources?.annict?.works ?? []) {
    if (work?.title && hasJapaneseChars(work.title)) {
      titleCandidates.push({ title: work.title, badge: '今期注目・原作' });
    }
  }
  for (const k of animeSources?.kitsu?.trending ?? []) {
    if (k?.japaneseTitle && hasJapaneseChars(k.japaneseTitle)) {
      titleCandidates.push({ title: k.japaneseTitle, badge: '話題作・関連' });
    }
  }
  for (const entry of animeSources?.netflix?.japanTop10 ?? []) {
    if (entry?.showTitle && hasJapaneseChars(entry.showTitle)) {
      titleCandidates.push({ title: entry.showTitle, badge: '配信人気・原作' });
    }
  }

  let dynamicCount = 0;
  const seenTitles = new Set();
  for (const candidate of titleCandidates) {
    if (dynamicCount >= 4) break;
    const clean = cleanAnimeTitleForQuery(candidate.title);
    if (!clean) continue;
    const titleKey = clean.toLowerCase().replace(/\s+/g, '');
    if (seenTitles.has(titleKey)) continue;
    seenTitles.add(titleKey);
    const isComic = dynamicCount % 2 === 0;
    const suffix = isComic ? 'コミック' : 'アニメ Blu-ray';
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

export function normalizeAnimeWorkKey(rawTitle) {
  if (typeof rawTitle !== 'string') return '';
  return rawTitle
    .normalize('NFKC')
    .toLowerCase()
    .replace(/【[^】]*】/g, '')
    .replace(/\[[^\]]*\]/g, '')
    .replace(/第\d+[話期章幕回].*$/g, '')
    .replace(/\b\d+(st|nd|rd|th)\s+season\b.*$/i, '')
    .replace(/[:：]?\s*(season|シーズン)\s*\d+.*$/i, '')
    .replace(/[～~][^～~]*[～~]\s*$/g, '')
    .replace(/[\s\u3000・:：\-ー_!！?？「」『』()（）.,/／]+/g, '')
    .trim();
}

export function extractCleanDisplayTitle(rawTitle) {
  if (typeof rawTitle !== 'string') return '';
  return rawTitle
    .normalize('NFKC')
    .replace(/【[^】]*】/g, ' ')
    .replace(/\[[^\]]*\]/g, ' ')
    .replace(/第\d+[話期章幕回].*$/g, '')
    .replace(/\b\d+(st|nd|rd|th)\s+season\b.*$/i, '')
    .replace(/[:：]?\s*(season|シーズン)\s*\d+.*$/i, '')
    .replace(/[～~][^～~]*[～~]\s*$/g, '')
    .replace(/[\s(（\[【]+$/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export function buildSpotlightWorkTargets(animeSources = {}, maxWorks = 14) {
  const candidates = [];
  const seenKeys = new Set();

  const pushCandidate = (rawTitle, priority = 0) => {
    if (!hasJapaneseChars(rawTitle)) return;
    if (/特別編成|特番|放送休止|声優と夜あそび|関連特番/.test(rawTitle)) return;
    if (/^[.…・!！?？「『（(]+/.test(rawTitle.trim())) return;
    const displayTitle = extractCleanDisplayTitle(rawTitle);
    const workKey = normalizeAnimeWorkKey(displayTitle);
    if (!displayTitle || displayTitle.length < 2 || displayTitle.length > 34 || !workKey) return;
    if (/^[.…・!！?？「『（(]+/.test(displayTitle)) return;
    if (seenKeys.has(workKey)) return;
    seenKeys.add(workKey);
    candidates.push({ workKey, displayTitle, priority });
  };

  // Pre-build video sets to boost works with official video embeds
  const ytKeys = new Set(
    (animeSources?.youtubePvCache?.entries ?? [])
      .map((e) => normalizeAnimeWorkKey(e?.matchedTitle ?? ''))
      .filter((k) => k.length >= 2),
  );
  const nicoKeys = new Set(
    (animeSources?.niconico?.byViews ?? [])
      .filter((v) => /^so\d+$/.test(v?.contentId ?? ''))
      .map((v) => normalizeAnimeWorkKey(extractCleanDisplayTitle(v?.title ?? '')))
      .filter((k) => k.length >= 2),
  );

  // 1. Official Niconico anime channel videos
  for (const v of animeSources?.niconico?.byViews ?? []) {
    if (!/^so\d+$/.test(v?.contentId ?? '')) continue;
    const cleaned = extractCleanDisplayTitle(v.title);
    if (cleaned) pushCandidate(cleaned, 90);
  }
  // 2. Japanese/localized Netflix JP Top 10 anime works
  for (const e of animeSources?.netflix?.japanTop10 ?? []) {
    if (e?.showTitle && hasJapaneseChars(e.showTitle)) {
      pushCandidate(e.showTitle, 88);
    }
    if (/apothecary/i.test(e?.showTitle ?? '')) pushCandidate('薬屋のひとりごと', 92);
    if (/fool\s*night/i.test(e?.showTitle ?? '')) pushCandidate('フールナイト', 88);
  }
  // 3. Official YouTube PV titles (have real embeddable YouTube PV player!)
  for (const entry of animeSources?.youtubePvCache?.entries ?? []) {
    if (entry?.matchedTitle) pushCandidate(entry.matchedTitle, 85);
  }
  // 4. Cached anime workProfiles (ranking/trending works with Wikipedia/Kitsu metadata)
  for (const wp of Object.values(animeSources?.workProfiles ?? {})) {
    if (wp?.title && hasJapaneseChars(wp.title)) {
      pushCandidate(wp.title, 75);
    }
  }
  // 5. Syoboi Calendar JP anime broadcasts
  for (const b of [...(animeSources?.syoboi?.todayTomorrow ?? []), ...(animeSources?.syoboi?.highlights7Days ?? [])]) {
    if (!b?.title) continue;
    const key = normalizeAnimeWorkKey(b.title);
    const bonus = (ytKeys.has(key) ? 40 : 0) + (nicoKeys.has(key) ? 40 : 0);
    pushCandidate(b.title, 70 + bonus);
  }
  // 6. Kitsu JP trending
  for (const k of animeSources?.kitsu?.trending ?? []) {
    if (k?.japaneseTitle) pushCandidate(k.japaneseTitle, 50);
  }

  candidates.sort((a, b) => b.priority - a.priority);
  return candidates.slice(0, maxWorks).map(({ workKey, displayTitle }) => ({
    workKey,
    displayTitle,
  }));
}

export function inferAnimeProductBadge(productTitle, fallbackBadge = '関連商品') {
  const t = String(productTitle ?? '');
  if (/ライトノベル|ノベル|小説|文庫/i.test(t)) return '原作ノベル';
  if (/Blu-ray|ブルーレイ|DVD|円盤|BOX/i.test(t)) return 'Blu-ray・円盤';
  if (/フィギュア|ねんどろいど|figma|プラモデル/i.test(t)) return 'フィギュア';
  if (/設定資料|画集|イラスト集|ファンブック|ガイドブック/i.test(t)) return '設定資料・公式本';
  if (/アクリル|アクスタ|キーホルダー|ぬいぐるみ|クリアファイル|グッズ/i.test(t)) return '関連グッズ';
  if (/コミック|漫画|全巻/i.test(t)) return '原作コミック';
  return fallbackBadge;
}

export function isProductRelevantToWork(productTitle, workTitle) {
  const workKey = normalizeAnimeWorkKey(workTitle);
  if (!workKey || workKey.length < 2) return true;
  const prodKey = normalizeAnimeWorkKey(productTitle);
  if (!prodKey) return false;
  if (prodKey.includes(workKey)) return true;
  if (workKey.length >= 8 && prodKey.includes(workKey.slice(0, 6))) return true;
  const tokens = String(workTitle ?? '')
    .normalize('NFKC')
    .split(/[\s\u3000・:：\-ー_!！?？「」『』()（）.,/／]+/)
    .map((tok) => normalizeAnimeWorkKey(tok))
    .filter((tok) => tok.length >= 4 && /[\u3040-\u30ff\u3400-\u9fff]/.test(tok));
  return tokens.some((tok) => prodKey.includes(tok));
}

export function selectMultipleCommerceHits(
  hits,
  spec,
  wrapYahooUrl = (u) => u,
  maxItems = 3,
) {
  if (!Array.isArray(hits)) return [];
  const results = [];
  const seenImages = new Set();
  const seenTitles = new Set();

  for (const hit of hits) {
    const title = typeof hit?.name === 'string' ? hit.name.trim() : '';
    const rawUrl = typeof hit?.url === 'string' ? hit.url.trim() : '';
    const priceYen = Math.round(Number(hit?.price) || 0);
    const imageUrl = extractImageUrl(hit);
    const shopName = typeof hit?.seller?.name === 'string' ? hit.seller.name.trim() : 'Yahoo!ショッピング';
    if (!title || !rawUrl || priceYen <= 0 || !imageUrl) continue;
    if (!/^https?:\/\/[a-z0-9.-]*yahoo\.co\.jp\//i.test(rawUrl)) continue;
    if (spec.pillar === 'anime') {
      if (EXCLUDED_ANIME_HIT_PATTERN.test(title)) continue;
      if (priceYen < 450) continue;
      if (spec.workTitle && !isProductRelevantToWork(title, spec.workTitle)) continue;
    }
    const shortTitleKey = title.slice(0, 22).toLowerCase();
    if (seenImages.has(imageUrl) || seenTitles.has(shortTitleKey)) continue;
    seenImages.add(imageUrl);
    seenTitles.add(shortTitleKey);

    const badge = spec.pillar === 'anime' ? inferAnimeProductBadge(title, spec.badge) : spec.badge;

    results.push({
      id: `${spec.id}-${results.length + 1}`,
      pillar: spec.pillar,
      badge,
      query: spec.query,
      title: title.length > 64 ? `${title.slice(0, 63)}…` : title,
      priceYen,
      shopName,
      imageUrl,
      yahooUrl: wrapYahooUrl(rawUrl),
      amazonKeyword: spec.amazonKeyword,
      ...(spec.workTitle ? { workTitle: spec.workTitle } : {}),
      ...(spec.workKey ? { workKey: spec.workKey } : {}),
    });
    if (results.length >= maxItems) break;
  }
  return results;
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
    // Skip ultra-cheap sticker/junk accessories & non-anime concert discs
    if (spec.pillar === 'anime') {
      if (EXCLUDED_ANIME_HIT_PATTERN.test(title)) continue;
      if (spec.id === 'anime-figure' && priceYen < 1500) continue;
      if (spec.id === 'anime-bluray' && priceYen < 1500) continue;
      if (spec.id !== 'anime-goods-acrylic' && priceYen < 450) continue;
      if (spec.workTitle && !isProductRelevantToWork(title, spec.workTitle)) continue;
    }
    if (spec.id === 'nvme-ssd' && priceYen < 5000) continue;
    if (spec.id === 'gaming-monitor' && priceYen < 8000) continue;
    if ((spec.id === 'switch-software' || spec.id === 'ps5-software') && priceYen < 1500) continue;

    const badge = spec.pillar === 'anime' ? inferAnimeProductBadge(title, spec.badge) : spec.badge;

    return {
      id: spec.id,
      pillar: spec.pillar,
      badge,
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
