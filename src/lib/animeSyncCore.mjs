export const ANIME_BOT_USER_AGENT =
  'AnimeGameBlogBot/1.0 (+https://pokmon.doorblog.jp/)';

const DEFAULT_SLEEP = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export async function runSerialWithDelay(tasks, minDelayMs = 1200, sleepImpl = DEFAULT_SLEEP) {
  const results = [];
  for (let i = 0; i < tasks.length; i += 1) {
    results.push(await tasks[i]());
    if (i < tasks.length - 1 && minDelayMs > 0) {
      await sleepImpl(minDelayMs);
    }
  }
  return results;
}

export async function fetchWithRetryBackoff(
  url,
  {
    fetchImpl = fetch,
    sleepImpl = DEFAULT_SLEEP,
    method = 'GET',
    body = undefined,
    headers = {},
    timeoutMs = 15000,
    maxRetries = 2,
    baseDelayMs = 800,
  } = {},
) {
  let attempt = 0;
  while (true) {
    const fetchOptions = {
      method,
      headers: {
        'User-Agent': ANIME_BOT_USER_AGENT,
        ...headers,
      },
      signal: AbortSignal.timeout(timeoutMs),
    };
    if (body !== undefined) {
      fetchOptions.body = body;
    }
    const res = await fetchImpl(url, fetchOptions);

    if (res.status !== 429 && res.status !== 503) {
      return res;
    }

    if (attempt >= maxRetries) {
      return res;
    }

    const retryAfterRaw = res.headers?.get?.('Retry-After') ?? res.headers?.get?.('retry-after');
    let delayMs = baseDelayMs * Math.pow(2, attempt);
    if (retryAfterRaw) {
      const parsedSeconds = Number(retryAfterRaw);
      if (Number.isFinite(parsedSeconds) && parsedSeconds >= 0) {
        delayMs = Math.round(parsedSeconds * 1000);
      }
    }
    attempt += 1;
    await sleepImpl(delayMs);
  }
}

/**
 * Strips all image URLs from Annict API works per Annict API Terms Art. 10.
 */
export function sanitizeAnnictWorks(rawWorks) {
  if (!Array.isArray(rawWorks)) return [];
  return rawWorks
    .filter((w) => w && typeof w === 'object' && typeof w.title === 'string')
    .map((w) => ({
      id: Number(w.id) || 0,
      title: String(w.title).trim(),
      ...(w.title_kana ? { titleKana: String(w.title_kana).trim() } : {}),
      ...(w.season_name ? { seasonName: String(w.season_name).trim() } : {}),
      ...(w.season_name_text ? { seasonNameText: String(w.season_name_text).trim() } : {}),
      ...(w.media_text ? { mediaText: String(w.media_text).trim() } : {}),
      watchersCount: Number(w.watchers_count) || 0,
      episodesCount: typeof w.episodes_count === 'number' ? w.episodes_count : null,
      officialSiteUrl:
        typeof w.official_site_url === 'string' && /^https?:\/\//i.test(w.official_site_url)
          ? w.official_site_url.trim()
          : null,
    }));
}

function parseTsvLines(tsvText) {
  const lines = String(tsvText || '')
    .split(/\r?\n/)
    .filter((l) => l.trim().length > 0);
  if (lines.length < 2) return { headers: [], rows: [] };
  const headers = lines[0].split('\t').map((h) => h.trim());
  const rows = lines.slice(1).map((line) => line.split('\t'));
  return { headers, rows };
}

function cellValue(row, headers, key) {
  const idx = headers.indexOf(key);
  if (idx < 0 || idx >= row.length) return '';
  return String(row[idx] ?? '').trim();
}

export function parseNetflixTsv(tsvText, maxEntries = 20) {
  const { headers, rows } = parseTsvLines(tsvText);
  if (rows.length === 0) return { latestWeek: null, entries: [] };

  let latestWeek = '';
  for (const row of rows) {
    const week = cellValue(row, headers, 'week');
    if (week && week > latestWeek) latestWeek = week;
  }

  const entries = [];
  for (const row of rows) {
    const week = cellValue(row, headers, 'week');
    if (week !== latestWeek) continue;
    const category = cellValue(row, headers, 'category');
    if (!/non-english/i.test(category)) continue;

    const showTitle = cellValue(row, headers, 'show_title');
    if (!showTitle) continue;
    const seasonTitle = cellValue(row, headers, 'season_title');
    const weeklyHours = Number(cellValue(row, headers, 'weekly_hours_viewed'));
    const weeklyViews = Number(cellValue(row, headers, 'weekly_views'));

    entries.push({
      scope: 'global',
      week,
      category,
      weeklyRank: Number(cellValue(row, headers, 'weekly_rank')) || 0,
      showTitle,
      ...(seasonTitle && seasonTitle !== 'N/A' ? { seasonTitle } : {}),
      weeklyHoursViewed: Number.isFinite(weeklyHours) && weeklyHours > 0 ? weeklyHours : null,
      weeklyViews: Number.isFinite(weeklyViews) && weeklyViews > 0 ? weeklyViews : null,
      cumulativeWeeksInTop10: Number(cellValue(row, headers, 'cumulative_weeks_in_top_10')) || 1,
    });
  }

  entries.sort((a, b) => a.weeklyRank - b.weeklyRank);
  return {
    latestWeek: latestWeek || null,
    entries: entries.slice(0, maxEntries),
  };
}

export function filterNetflixJapanRows(tsvText, maxEntries = 20) {
  const { headers, rows } = parseTsvLines(tsvText);
  if (rows.length === 0) return { latestWeek: null, entries: [] };

  const jpRows = rows.filter(
    (row) =>
      cellValue(row, headers, 'country_name') === 'Japan' ||
      cellValue(row, headers, 'country_iso2') === 'JP',
  );
  if (jpRows.length === 0) return { latestWeek: null, entries: [] };

  let latestWeek = '';
  for (const row of jpRows) {
    const week = cellValue(row, headers, 'week');
    if (week && week > latestWeek) latestWeek = week;
  }

  const entries = [];
  for (const row of jpRows) {
    const week = cellValue(row, headers, 'week');
    if (week !== latestWeek) continue;
    const showTitle = cellValue(row, headers, 'show_title');
    if (!showTitle) continue;
    const seasonTitle = cellValue(row, headers, 'season_title');

    entries.push({
      scope: 'japan',
      week,
      category: cellValue(row, headers, 'category') || 'TV',
      weeklyRank: Number(cellValue(row, headers, 'weekly_rank')) || 0,
      showTitle,
      ...(seasonTitle && seasonTitle !== 'N/A' ? { seasonTitle } : {}),
      weeklyHoursViewed: null,
      weeklyViews: null,
      cumulativeWeeksInTop10: Number(cellValue(row, headers, 'cumulative_weeks_in_top_10')) || 1,
    });
  }

  entries.sort((a, b) => a.weeklyRank - b.weeklyRank);
  return {
    latestWeek: latestWeek || null,
    entries: entries.slice(0, maxEntries),
  };
}

function decodeSyoboiFlag(flagRaw) {
  const flag = Number(flagRaw) || 0;
  if ((flag & 2) === 2) return '新番組';
  if ((flag & 4) === 4) return '最終回';
  if ((flag & 1) === 1) return '注意';
  if ((flag & 8) === 8) return '再放送';
  return undefined;
}

export function parseSyoboiRssJson(payload, maxItems = 40) {
  const items = Array.isArray(payload?.items) ? payload.items : [];
  return items
    .filter((item) => item && typeof item.Title === 'string' && item.Title.trim().length > 0)
    .slice(0, maxItems)
    .map((item) => {
      const startStr = String(item.StTime ?? '').trim();
      const startIso = startStr ? startStr.replace(' ', 'T') + '+09:00' : new Date().toISOString();
      const endStr = String(item.EdTime ?? '').trim();
      const endIso = endStr ? endStr.replace(' ', 'T') + '+09:00' : undefined;
      const flagLabel = decodeSyoboiFlag(item.Flag);
      const urlRaw = String(item.Urls ?? '').trim();
      const firstUrl = urlRaw.split(/\s+/)[0];
      return {
        title: String(item.Title).trim(),
        ...(item.SubTitle ? { subTitle: String(item.SubTitle).trim() } : {}),
        channelName: String(item.ChName ?? '未定').trim(),
        startAtIso: startIso,
        ...(endIso ? { endAtIso: endIso } : {}),
        ...(item.Count ? { episodeNumber: String(item.Count).trim() } : {}),
        ...(flagLabel ? { flagLabel } : {}),
        ...(firstUrl && /^https?:\/\//i.test(firstUrl) ? { url: firstUrl } : {}),
      };
    });
}

export function parseNiconicoSnapshot(payload, maxItems = 15) {
  const data = Array.isArray(payload?.data) ? payload.data : [];
  return data
    .filter((row) => row && typeof row.contentId === 'string' && typeof row.title === 'string')
    .slice(0, maxItems)
    .map((row) => {
      const views = Number(row.viewCounter) || 0;
      const comments = Number(row.commentCounter) || 0;
      const mylists = Number(row.mylistCounter) || 0;
      const ratio = views > 0 ? Math.round((comments / views) * 1000) / 10 : 0;
      return {
        contentId: row.contentId,
        title: row.title.trim(),
        viewCounter: views,
        commentCounter: comments,
        mylistCounter: mylists,
        commentRatioPct: ratio,
        startTime: String(row.startTime ?? ''),
        url: `https://www.nicovideo.jp/watch/${encodeURIComponent(row.contentId)}`,
      };
    });
}

export function parseKitsuTrending(payload, maxItems = 15) {
  const data = Array.isArray(payload?.data) ? payload.data : [];
  return data
    .filter((row) => row && row.id && row.attributes)
    .slice(0, maxItems)
    .map((row) => {
      const attr = row.attributes;
      const avg = attr.averageRating !== null && attr.averageRating !== undefined
        ? Number(attr.averageRating)
        : null;
      return {
        id: String(row.id),
        canonicalTitle: String(attr.canonicalTitle ?? '').trim(),
        ...(attr.titles?.ja_jp ? { japaneseTitle: String(attr.titles.ja_jp).trim() } : {}),
        averageRating: Number.isFinite(avg) ? avg : null,
        userCount: typeof attr.userCount === 'number' ? attr.userCount : null,
        ...(attr.subtype ? { subtype: String(attr.subtype) } : {}),
        ...(attr.slug ? { slug: String(attr.slug) } : {}),
      };
    });
}

export function purgeExpiredYoutubeCache(entries, nowMs = Date.now(), maxAgeDays = 30) {
  if (!Array.isArray(entries)) return [];
  const maxAgeMs = maxAgeDays * 24 * 60 * 60 * 1000;
  return entries.filter((entry) => {
    if (!entry || typeof entry !== 'object' || !entry.fetchedAt) return false;
    const fetchedMs = Date.parse(entry.fetchedAt);
    if (Number.isNaN(fetchedMs)) return false;
    return nowMs - fetchedMs <= maxAgeMs;
  });
}

export function resolveCurrentAnnictSeason(now = new Date()) {
  const jstMs = now.getTime() + 9 * 60 * 60 * 1000;
  const d = new Date(jstMs);
  const year = d.getUTCFullYear();
  const month = d.getUTCMonth() + 1;
  if (month <= 3) return `${year}-winter`;
  if (month <= 6) return `${year}-spring`;
  if (month <= 9) return `${year}-summer`;
  return `${year}-autumn`;
}

function decodeBasicXmlEntities(text) {
  return String(text ?? '')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&apos;/g, "'");
}

const FREE_OFFICIAL_PV_EXCLUDE_PATTERN =
  /ライブ配信|生配信|生放送|ライブビューイング|CONCERT\s*TOUR|アフタートーク|オーディオコメンタリー|ラジオ|Radio|聖地巡礼|活動日誌|課外活動|発売まであと|予約受付中|メイキング|コメント映像|Digital\s*Release|Degital\s*Release|Cover\s*Selection|CINEMA\s*LIVE|メンバー限定|メン限|有料配信|#shorts/i;

const FREE_OFFICIAL_PV_INCLUDE_PATTERN =
  /PV|本予告|ティザー|特報|予告|Trailer|ノンクレジット|第\s*1\s*話|無料|イッキ見|MV|キャラクター解禁|TVアニメ|劇場版|アニメ化|放送開始|放送決定|好評放送/i;

const PV_HIGH_SCORE_PATTERN =
  /PV|本予告|ティザー|特報|予告|Trailer|ノンクレジット|第\s*1\s*話.*無料|期間限定無料/i;

const PV_MED_SCORE_PATTERN = /TVアニメ|劇場版|アニメ化|キャラクター解禁|MV/i;

export function isFreeOfficialAnimePvCandidate(videoTitle, _channelTitle = '') {
  const title = String(videoTitle ?? '').trim();
  if (!title) return false;
  if (FREE_OFFICIAL_PV_EXCLUDE_PATTERN.test(title)) return false;
  return FREE_OFFICIAL_PV_INCLUDE_PATTERN.test(title);
}

export function scoreAnimeYoutubePvEntry(entry) {
  if (!entry || typeof entry !== 'object') return 0;
  const title = String(entry.title ?? '');
  let score = 0;
  if (PV_HIGH_SCORE_PATTERN.test(title)) score += 50;
  if (PV_MED_SCORE_PATTERN.test(title)) score += 20;
  if (entry.matchedTitle && String(entry.matchedTitle).trim().length >= 2) score += 10;
  return score;
}

export function extractAnimeTitleFromVideoTitle(videoTitle) {
  if (typeof videoTitle !== 'string') return undefined;
  const normalized = videoTitle.normalize('NFKC');
  const ignorePattern = /^(公式|公式アニメ|PV|CM|予告|本予告|特報|TVアニメ|劇場版|アニメ|第\d+話|ノンクレジット)/i;

  // 1) Prefer 『...』 (studio convention for anime titles); strip leading #, allow single 。
  for (const match of normalized.matchAll(/『([^』]{2,32})』/g)) {
    const candidate = match[1].replace(/^#+\s*/, '').trim();
    if (candidate.length < 2 || candidate.length > 30) continue;
    if (ignorePattern.test(candidate)) continue;
    if (/…/.test(candidate) || /[。、!?！？]{2,}/.test(candidate)) continue;
    return candidate;
  }

  // 2) Only accept 「...」 when immediately preceded by an anime prefix label
  const prefixedCornerRegex = /(?:TVアニメ|アニメ|劇場版|映画|ミニチュアアニメ)\s*「([^」]{2,30})」/g;
  for (const match of normalized.matchAll(prefixedCornerRegex)) {
    const candidate = match[1].replace(/^#+\s*/, '').trim();
    if (candidate.length < 2 || candidate.length > 28) continue;
    if (ignorePattern.test(candidate)) continue;
    if (/…/.test(candidate) || /[。、!?！？]{2,}/.test(candidate)) continue;
    return candidate;
  }

  return undefined;
}

export function parseAnimeYoutubePvRss(
  xmlText,
  fallbackChannelName = '公式チャンネル',
  fetchedAtIso = new Date().toISOString(),
  maxEntries = 8,
) {
  if (typeof xmlText !== 'string' || !xmlText.includes('<entry>')) return [];
  const feedAuthorMatch = xmlText.match(/<author>\s*<name>([^<]+)<\/name>/i);
  const defaultChannel = feedAuthorMatch
    ? decodeBasicXmlEntities(feedAuthorMatch[1].trim())
    : fallbackChannelName;

  const entries = [];
  const entryBlocks = xmlText.match(/<entry>[\s\S]*?<\/entry>/gi) ?? [];
  for (const block of entryBlocks) {
    const idMatch = block.match(/<yt:videoId>([^<]+)<\/yt:videoId>/i);
    const titleMatch = block.match(/<title>([^<]+)<\/title>/i);
    const pubMatch = block.match(/<published>([^<]+)<\/published>/i);
    const authorMatch = block.match(/<author>\s*<name>([^<]+)<\/name>/i);
    const videoId = idMatch?.[1]?.trim() ?? '';
    const title = titleMatch ? decodeBasicXmlEntities(titleMatch[1].trim()) : '';
    if (!/^[A-Za-z0-9_-]{11}$/.test(videoId) || !title) continue;
    const channelTitle = authorMatch
      ? decodeBasicXmlEntities(authorMatch[1].trim())
      : defaultChannel;
    if (!isFreeOfficialAnimePvCandidate(title, channelTitle)) continue;
    const matchedTitle = extractAnimeTitleFromVideoTitle(title);
    entries.push({
      videoId,
      title,
      channelTitle,
      viewCount: null,
      publishedAt: pubMatch?.[1]?.trim() ?? fetchedAtIso,
      fetchedAt: fetchedAtIso,
      ...(matchedTitle ? { matchedTitle } : {}),
    });
    if (entries.length >= maxEntries) break;
  }
  return entries;
}

const KITSU_CATEGORY_JA_MAP = {
  historical: '歴史',
  mystery: 'ミステリー',
  detective: '推理',
  drama: 'ドラマ',
  comedy: 'コメディ',
  'slice of life': '日常',
  romance: '恋愛',
  action: 'アクション',
  adventure: '冒険',
  fantasy: 'ファンタジー',
  isekai: '異世界',
  'science fiction': 'SF',
  'sci-fi': 'SF',
  thriller: 'スリラー',
  psychological: '心理サスペンス',
  sports: 'スポーツ',
  horror: 'ホラー',
  supernatural: '超常・オカルト',
  school: '学園',
  mecha: 'ロボット',
  music: '音楽',
  seinen: '青年向け',
  shounen: '少年向け',
  shoujo: '少女向け',
  josei: '女性向け',
  magic: '魔法',
  military: 'ミリタリー',
  crime: 'クライム',
  cooking: 'グルメ',
  food: 'グルメ',
  gourmet: 'グルメ',
  'time travel': 'タイムリープ',
  cyberpunk: 'サイバーパンク',
  parody: 'パロディ',
  ecchi: 'お色気',
  harem: 'ハーレム',
  martial: '格闘',
  'martial arts': '格闘',
  samurai: '時代劇',
  ninja: '忍者',
  vampire: 'ヴァンパイア',
  demons: '悪魔・妖怪',
  dystopia: 'ディストピア',
  work: 'お仕事',
  workplace: 'お仕事',
  finance: '金融・経済',
  'american football': 'アメフト',
  baseball: '野球',
  soccer: 'サッカー',
  basketball: 'バスケ',
  'card game': 'カードゲーム',
  'post apocalyptic': 'ポストアポカリプス',
  'post-apocalyptic': 'ポストアポカリプス',
  'high school': '高校生活',
  'urban fantasy': '現代ファンタジー',
  'dark fantasy': 'ダークファンタジー',
  'coming of age': '青春',
  family: '家族',
  friendship: '友情',
  idol: 'アイドル',
  racing: 'レース',
  space: '宇宙',
  survival: 'サバイバル',
  tragedy: '重厚ドラマ',
  war: '戦争',
  'gender bender': 'TS',
  'boys love': 'BL',
  'girls love': '百合',
  yuri: '百合',
  kids: 'キッズ',
};

const KITSU_IGNORED_CATEGORIES = new Set([
  'japan',
  'china',
  'maid',
  'male protagonist',
  'female protagonist',
  'present',
  'earth',
  'asia',
  'manga',
  'novel',
  'light novel',
  'original work',
  'humanoid',
  'contemporary',
  'middle school',
  'tokyo',
  'seinen manga',
  'shounen manga',
  'anime',
  'television',
]);

export function mapKitsuCategoriesToJapanese(categories, maxCount = 4) {
  if (!Array.isArray(categories)) return [];
  const results = [];
  const seen = new Set();
  for (const raw of categories) {
    const label = String(raw ?? '').trim().toLowerCase();
    if (!label || KITSU_IGNORED_CATEGORIES.has(label)) continue;
    const mapped = KITSU_CATEGORY_JA_MAP[label];
    if (!mapped || seen.has(mapped)) continue;
    seen.add(mapped);
    results.push(mapped);
    if (results.length >= maxCount) break;
  }
  return results;
}

export function cleanWikipediaSummary(extract, maxChars = 150) {
  const raw = String(extract ?? '')
    .replace(/\s+/g, ' ')
    .replace(/（[^（）]*(?:音声|発音|listen)[^（）]*）/gi, '')
    .trim();
  if (!raw || raw.length < 10) return null;
  if (/曖昧さ回避|のいずれかを指す|の項目を参照/.test(raw)) return null;
  if (raw.length <= maxChars) return raw;
  const sliced = raw.slice(0, maxChars);
  const lastPeriod = sliced.lastIndexOf('。');
  if (lastPeriod >= Math.floor(maxChars * 0.45)) {
    return sliced.slice(0, lastPeriod + 1);
  }
  return `${sliced.replace(/[、,\s]+$/, '')}…`;
}

const ANIME_WIKI_DOMAIN_PATTERN =
  /アニメ|漫画|マンガ|ライトノベル|小説|連載|放送|メディアミックス|シリーズ|コミックス|文庫|原作/;

export function parseWikipediaSummaryPayload(payload) {
  if (!payload || typeof payload !== 'object') return null;
  if (payload.type && payload.type !== 'standard') return null;
  const extract = typeof payload.extract === 'string' ? payload.extract : '';
  if (!/[\u3040-\u30ff\u3400-\u9fff]/.test(extract)) return null;
  if (!ANIME_WIKI_DOMAIN_PATTERN.test(extract)) return null;
  if (/株式会社|アニメ制作会社/.test(extract) && !/原作|連載|漫画|ライトノベル/.test(extract)) {
    return null;
  }
  const jaSummary = cleanWikipediaSummary(extract, 150);
  if (!jaSummary) return null;
  const pageUrl =
    typeof payload?.content_urls?.desktop?.page === 'string' &&
    /^https:\/\/ja\.wikipedia\.org\//i.test(payload.content_urls.desktop.page)
      ? payload.content_urls.desktop.page
      : null;
  return {
    jaSummary,
    wikipediaUrl: pageUrl,
  };
}

const WIKI_BIBLIO_SENTENCE_PATTERN =
  /^(?:『[^』]+』[^。]{0,40}は、[^。]{0,60}(?:漫画作品?|ライトノベル|小説|テレビアニメ|メディアミックス)|略称は|メディアミックスとして|その後、|さらに|また、[^。]*(?:連載|刊行|発売)|(?:20|19)\d{2}年[^。]*(?:連載|刊行|発売|放送開始|配信されている))/;

export function extractStoryPremiseFromWikiText(fullExtract, maxChars = 180) {
  const raw = String(fullExtract ?? '').replace(/\r\n/g, '\n').trim();
  if (!raw || raw.length < 15) return null;
  if (!/[\u3040-\u30ff\u3400-\u9fff]/.test(raw)) return null;
  if (/曖昧さ回避|のいずれかを指す|の項目を参照/.test(raw)) return null;
  if (!ANIME_WIKI_DOMAIN_PATTERN.test(raw)) return null;
  if (/株式会社|アニメ制作会社/.test(raw) && !/原作|連載|漫画|ライトノベル|小説|あらすじ/.test(raw)) {
    return null;
  }

  // Split around MediaWiki headings to locate story/premise sections first
  const lines = raw.split('\n');
  const sectionBuckets = { story: [], overview: [], intro: [] };
  let current = 'intro';
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    const headingMatch = trimmed.match(/^=+\s*([^=]+?)\s*=+$/);
    if (headingMatch) {
      const h = headingMatch[1];
      if (/あらすじ|ストーリー|物語|内容/.test(h)) current = 'story';
      else if (/概要|作品紹介|設定|世界観/.test(h)) current = 'overview';
      else current = 'other';
      continue;
    }
    if (current === 'story' || current === 'overview' || current === 'intro') {
      sectionBuckets[current].push(trimmed);
    }
  }

  const candidateSentences = [];
  const collectSentences = (paras) => {
    for (const p of paras) {
      // Skip ultra-short glossary labels like "転花（てんか）" or "声 - ..."
      if (p.length < 18 || /^声\s*[-ー]/.test(p)) continue;
      for (const s of p.split(/(?<=。)/)) {
        const cleaned = s.replace(/\s+/g, ' ').trim();
        if (cleaned.length < 14) continue;
        if (WIKI_BIBLIO_SENTENCE_PATTERN.test(cleaned)) continue;
        if (/連載(が開始|中|された)|刊行されている|単行本|コミック版|ISBN|文庫\(|小説投稿サイト/.test(cleaned) && !/舞台|描く|物語|主人公|少女|少年|青年|高校生|大学生|復讐|事件|謎|世界/.test(cleaned)) {
          continue;
        }
        candidateSentences.push(cleaned);
      }
    }
  };

  collectSentences(sectionBuckets.story);
  collectSentences(sectionBuckets.overview);
  collectSentences(sectionBuckets.intro);

  let chosen = '';
  for (const sent of candidateSentences) {
    const next = chosen ? `${chosen}${sent}` : sent;
    if (next.length <= maxChars) {
      chosen = next;
      if (chosen.length >= 90) break;
    } else if (!chosen) {
      chosen = `${sent.slice(0, maxChars - 1).replace(/[、,\s]+$/, '')}…`;
      break;
    } else {
      break;
    }
  }

  if (chosen && chosen.length >= 16) {
    return chosen;
  }

  // Fallback: clean first non-heading text
  const fallbackFlat = lines.filter((l) => !/^=+.*=+$/.test(l.trim())).join(' ');
  return cleanWikipediaSummary(fallbackFlat, maxChars);
}

export function parseMediaWikiExtractPayload(payload) {
  const pages = payload?.query?.pages;
  if (!pages || typeof pages !== 'object') return null;
  const page = Object.values(pages)[0];
  if (!page || typeof page !== 'object' || page.missing !== undefined) return null;
  const extract = typeof page.extract === 'string' ? page.extract : '';
  const jaSummary = extractStoryPremiseFromWikiText(extract, 180);
  if (!jaSummary) return null;
  const title = typeof page.title === 'string' ? page.title.trim() : '';
  const wikipediaUrl = title
    ? `https://ja.wikipedia.org/wiki/${encodeURIComponent(title.replace(/\s+/g, '_'))}`
    : null;
  return { jaSummary, wikipediaUrl };
}

function normalizeTitleForKitsuMatch(title) {
  return String(title ?? '')
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[\s\u3000・:：\-ー_!！?？「」『』()（）.,/／]+/g, '')
    .trim();
}

export function parseKitsuWorkSearch(payload, targetTitle = '') {
  const data = Array.isArray(payload?.data) ? payload.data : [];
  if (data.length === 0) return null;

  const targetNorm = normalizeTitleForKitsuMatch(targetTitle);
  const subtypeRank = { TV: 4, ONA: 3, movie: 3, OVA: 2, special: 1, music: 0 };

  const scored = data
    .filter((row) => row && row.attributes)
    .map((row) => {
      const attr = row.attributes;
      const jaTitle = String(attr.titles?.ja_jp ?? '').trim();
      const jaNorm = normalizeTitleForKitsuMatch(jaTitle);
      const subtype = String(attr.subtype ?? '').trim();
      const isPv = /\bPV\b|promotional|commercial|\bCM\b/i.test(
        `${attr.canonicalTitle ?? ''} ${jaTitle}`,
      );
      let score = subtypeRank[subtype] ?? 1;
      if (isPv) score -= 5;
      if (targetNorm && jaNorm) {
        if (jaNorm === targetNorm) score += 10;
        else if (jaNorm.includes(targetNorm) || targetNorm.includes(jaNorm)) score += 6;
      }
      // Prefer base series (not Season 2/3) slightly when searching base title
      if (
        targetNorm &&
        !/第\d+期|season\d+|\d+nd|\d+rd/.test(targetNorm) &&
        /第\d+期|season\s*\d+|\b(2nd|3rd|4th)\b/i.test(`${attr.canonicalTitle ?? ''} ${jaTitle}`)
      ) {
        score -= 2;
      }
      return { row, score };
    })
    .sort((a, b) => b.score - a.score);

  const best = scored[0]?.row;
  if (!best) return null;
  const attr = best.attributes;

  // Map included categories (fallback to all included categories when relationship refs are omitted)
  const includedByKey = new Map();
  const allIncludedCategories = [];
  for (const inc of Array.isArray(payload?.included) ? payload.included : []) {
    if (!inc || (inc.type !== 'categories' && inc.type !== 'genres')) continue;
    const catName = inc.attributes?.title ?? inc.attributes?.name;
    if (!catName) continue;
    includedByKey.set(`${inc.type}:${inc.id}`, String(catName));
    allIncludedCategories.push(String(catName));
  }

  const bestCategoryRefs = [
    ...(Array.isArray(best.relationships?.categories?.data) ? best.relationships.categories.data : []),
    ...(Array.isArray(best.relationships?.genres?.data) ? best.relationships.genres.data : []),
  ];
  const resolvedCategories =
    bestCategoryRefs.length > 0
      ? bestCategoryRefs
          .map((ref) => includedByKey.get(`${ref.type}:${ref.id}`))
          .filter(Boolean)
      : data.length === 1
        ? allIncludedCategories
        : allIncludedCategories.slice(0, 12);

  const avg =
    attr.averageRating !== null && attr.averageRating !== undefined
      ? Number(attr.averageRating)
      : null;
  const rawYtId = typeof attr.youtubeVideoId === 'string' ? attr.youtubeVideoId.trim() : '';
  const youtubeVideoId = /^[A-Za-z0-9_-]{11}$/.test(rawYtId) ? rawYtId : null;

  return {
    title: String(attr.titles?.ja_jp || attr.canonicalTitle || targetTitle).trim(),
    genres: mapKitsuCategoriesToJapanese(resolvedCategories, 4),
    episodeCount: typeof attr.episodeCount === 'number' && attr.episodeCount > 0 ? attr.episodeCount : null,
    status: typeof attr.status === 'string' && attr.status.trim() ? attr.status.trim() : null,
    startDate: typeof attr.startDate === 'string' && attr.startDate.trim() ? attr.startDate.trim() : null,
    subtype: typeof attr.subtype === 'string' && attr.subtype.trim() ? attr.subtype.trim() : null,
    averageRating: Number.isFinite(avg) ? avg : null,
    youtubeVideoId,
  };
}

export function resolveCurrentAniListSeason(now = new Date()) {
  const jstMs = now.getTime() + 9 * 60 * 60 * 1000;
  const d = new Date(jstMs);
  const seasonYear = d.getUTCFullYear();
  const month = d.getUTCMonth() + 1;
  if (month <= 3) return { season: 'WINTER', seasonYear };
  if (month <= 6) return { season: 'SPRING', seasonYear };
  if (month <= 9) return { season: 'SUMMER', seasonYear };
  return { season: 'FALL', seasonYear };
}

function pickAniListOfficialSiteUrl(externalLinks) {
  if (!Array.isArray(externalLinks)) return null;
  const candidates = externalLinks.filter(
    (link) =>
      link &&
      (link.type === 'INFO' || /official/i.test(String(link.site ?? ''))) &&
      typeof link.url === 'string' &&
      /^https?:\/\//i.test(link.url.trim()),
  );
  if (candidates.length === 0) return null;
  const nonEn = candidates.find(
    (link) => !/aniplexusa|links_eng|\/en\b/i.test(link.url),
  );
  return (nonEn ?? candidates[0]).url.trim();
}

/**
 * Parses a batched AniList GraphQL payload (seasonal + trending aliases).
 * Never extracts or stores coverImage/bannerImage URLs.
 */
export function parseAniListBatchPayload(payload, maxItems = 95) {
  const seasonal = Array.isArray(payload?.data?.seasonal?.media)
    ? payload.data.seasonal.media
    : [];
  const seasonalPage2 = Array.isArray(payload?.data?.seasonalPage2?.media)
    ? payload.data.seasonalPage2.media
    : [];
  const trending = Array.isArray(payload?.data?.trending?.media)
    ? payload.data.trending.media
    : [];
  const seenIds = new Set();
  const items = [];

  for (const m of [...seasonal, ...seasonalPage2, ...trending]) {
    if (!m || typeof m !== 'object') continue;
    const id = Number(m.id);
    if (!Number.isFinite(id) || id <= 0 || seenIds.has(id)) continue;
    const status = typeof m.status === 'string' ? m.status.trim() : undefined;
    if (status === 'NOT_YET_RELEASED') continue;
    const nativeTitle = String(m.title?.native ?? '').trim();
    if (!nativeTitle) continue;
    seenIds.add(id);

    const scoreRaw = m.averageScore ?? m.meanScore;
    const parsedScore =
      scoreRaw !== null && scoreRaw !== undefined ? Number(scoreRaw) : null;
    const studioName =
      typeof m.studios?.nodes?.[0]?.name === 'string' && m.studios.nodes[0].name.trim()
        ? m.studios.nodes[0].name.trim()
        : null;
    const officialSiteUrl = pickAniListOfficialSiteUrl(m.externalLinks);
    const rawTrailerId =
      /^youtube$/i.test(String(m.trailer?.site ?? '')) && typeof m.trailer?.id === 'string'
        ? m.trailer.id.trim()
        : '';
    const trailerYoutubeId = /^[A-Za-z0-9_-]{11}$/.test(rawTrailerId) ? rawTrailerId : null;

    items.push({
      id,
      nativeTitle,
      ...(typeof m.title?.romaji === 'string' && m.title.romaji.trim()
        ? { romajiTitle: m.title.romaji.trim() }
        : {}),
      ...(typeof m.title?.english === 'string' && m.title.english.trim()
        ? { englishTitle: m.title.english.trim() }
        : {}),
      averageScore: Number.isFinite(parsedScore) ? parsedScore : null,
      popularity: Number(m.popularity) || 0,
      trending: Number(m.trending) || 0,
      episodes: typeof m.episodes === 'number' && m.episodes > 0 ? m.episodes : null,
      ...(typeof m.format === 'string' && m.format.trim() ? { format: m.format.trim() } : {}),
      ...(status ? { status } : {}),
      ...(typeof m.season === 'string' && m.season.trim() ? { season: m.season.trim() } : {}),
      seasonYear: typeof m.seasonYear === 'number' ? m.seasonYear : null,
      officialSiteUrl,
      studioName,
      trailerYoutubeId,
    });
    if (items.length >= maxItems) break;
  }

  return items;
}

export function resolveNextAniListSeason(now = new Date()) {
  const { season, seasonYear } = resolveCurrentAniListSeason(now);
  switch (season) {
    case 'WINTER':
      return { season: 'SPRING', seasonYear, labelJa: `${seasonYear}年春` };
    case 'SPRING':
      return { season: 'SUMMER', seasonYear, labelJa: `${seasonYear}年夏` };
    case 'SUMMER':
      return { season: 'FALL', seasonYear, labelJa: `${seasonYear}年秋` };
    case 'FALL':
    default:
      return { season: 'WINTER', seasonYear: seasonYear + 1, labelJa: `${seasonYear + 1}年冬` };
  }
}

function formatAniListStartDateLabel(startDate) {
  if (!startDate || typeof startDate !== 'object') return null;
  const y = Number(startDate.year);
  const m = Number(startDate.month);
  const d = Number(startDate.day);
  if (!Number.isFinite(y) || y <= 0) return null;
  if (Number.isFinite(m) && m >= 1 && m <= 12) {
    if (Number.isFinite(d) && d >= 1 && d <= 31) {
      return `${y}年${m}月${d}日〜`;
    }
    return `${y}年${m}月〜`;
  }
  return `${y}年予定`;
}

/**
 * Parses AniList `nextSeason` alias payload (zero cover/banner image URLs stored).
 */
export function parseAniListNextSeasonPayload(payload, maxItems = 15) {
  const rawList = Array.isArray(payload?.data?.nextSeason?.media)
    ? payload.data.nextSeason.media
    : [];
  const seenIds = new Set();
  const items = [];
  for (const m of rawList) {
    if (!m || typeof m !== 'object' || m.isAdult) continue;
    const id = Number(m.id);
    if (!Number.isFinite(id) || id <= 0 || seenIds.has(id)) continue;
    const nativeTitle = String(m.title?.native ?? '').trim();
    if (!nativeTitle) continue;
    seenIds.add(id);

    const rawTrailerId =
      /^youtube$/i.test(String(m.trailer?.site ?? '')) && typeof m.trailer?.id === 'string'
        ? m.trailer.id.trim()
        : '';
    const trailerYoutubeId = /^[A-Za-z0-9_-]{11}$/.test(rawTrailerId) ? rawTrailerId : null;
    const studioName =
      typeof m.studios?.nodes?.[0]?.name === 'string' && m.studios.nodes[0].name.trim()
        ? m.studios.nodes[0].name.trim()
        : null;
    const sourceLabel = m.source ? (ANILIST_SOURCE_LABEL_MAP[m.source] ?? null) : null;
    const genres = mapKitsuCategoriesToJapanese(Array.isArray(m.genres) ? m.genres : [], 3);
    const hasAnimePrequel = (Array.isArray(m.relations?.edges) ? m.relations.edges : []).some(
      (e) => e?.relationType === 'PREQUEL' && e?.node?.type === 'ANIME',
    );
    const hasSequelTitle =
      /(?:第\s*[2-9]\s*期|[2-9](?:nd|rd|th)\s*(?:season|シーズン)|season\s*[2-9]|第[二三四五]幕|最終.*編|第2クール|続編)/i.test(
        nativeTitle,
      );
    const hasPrequel = hasAnimePrequel || hasSequelTitle;

    items.push({
      id,
      nativeTitle,
      popularity: Number(m.popularity) || 0,
      favourites: Number(m.favourites) || 0,
      ...(typeof m.format === 'string' && m.format.trim() ? { format: m.format.trim() } : {}),
      episodes: typeof m.episodes === 'number' && m.episodes > 0 ? m.episodes : null,
      sourceLabel,
      genres,
      startDateLabel: formatAniListStartDateLabel(m.startDate),
      studioName,
      officialSiteUrl: pickAniListOfficialSiteUrl(m.externalLinks),
      trailerYoutubeId,
      verifiedTrailer: null,
      hasPrequel,
    });
  }

  return items.sort((a, b) => b.popularity - a.popularity).slice(0, maxItems);
}

function normNewsMatchKey(raw) {
  return String(raw ?? '')
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[\s\u3000#＃【】\[\]「」『』()（）!！?？.,。、・:：|｜\-ー_~〜～]/g, '')
    .trim();
}

function hasSharedSubstring(a, b, minLen = 4) {
  if (a.length < minLen || b.length < minLen) return false;
  for (let i = 0; i <= a.length - minLen; i += 1) {
    if (b.includes(a.slice(i, i + minLen))) return true;
  }
  return false;
}

const GENERIC_FRANCHISE_KEYWORDS = new Set([
  'ガンダム',
  '機動戦士ガンダム',
  'ポケモン',
  'ポケットモンスター',
  'ワンピース',
  'ドラゴンボール',
  'プリキュア',
  'ウルトラマン',
  '仮面ライダー',
]);

const GENERIC_FRANCHISE_STEMS = new Set([
  'ガンダム',
  '機動戦士',
  'ポケモン',
  'ポケット',
  'ワンピー',
  'ドラゴン',
  'プリキュ',
  '異世界',
  '転生し',
  '魔術師',
]);

function hasNonGenericSharedSubstring(a, b, minLen = 4) {
  if (a.length < minLen || b.length < minLen) return false;
  for (let i = 0; i <= a.length - minLen; i += 1) {
    const sub = a.slice(i, i + minLen);
    if (GENERIC_FRANCHISE_STEMS.has(sub)) continue;
    if (b.includes(sub)) return true;
  }
  return false;
}

/**
 * Matches an AniList search response against a breaking-news keyword with strict anti-false-match guards.
 */
export function parseAniListNewsTopicMediaMatch(payload, searchKeyword) {
  const keyNorm = normNewsMatchKey(searchKeyword);
  if (keyNorm.length < 2) return null;
  const asciiTokens = keyNorm.match(/[a-z0-9]{4,}/g) ?? [];
  const candidates = (Array.isArray(payload?.data?.Page?.media) ? payload.data.Page.media : []).filter(
    (m) => m && typeof m === 'object' && !m.isAdult && typeof m.title?.native === 'string',
  );
  const matching = candidates.filter((m) => {
    const candNorm = normNewsMatchKey(m.title.native);
    const romajiNorm = normNewsMatchKey(m.title?.romaji ?? '');
    if (candNorm.length < 2) return false;
    if (candNorm === keyNorm) return true;
    if (asciiTokens.length > 0 && !candNorm.includes(keyNorm)) {
      const hasDistinctiveAscii = asciiTokens.some(
        (tok) => candNorm.includes(tok) || romajiNorm.includes(tok),
      );
      if (!hasDistinctiveAscii) return false;
    }
    if (candNorm.includes(keyNorm) || keyNorm.includes(candNorm)) {
      if (keyNorm.includes(candNorm) && GENERIC_FRANCHISE_KEYWORDS.has(candNorm) && keyNorm.length > candNorm.length + 2) {
        return false;
      }
      return Math.min(candNorm.length, keyNorm.length) >= 3 || candNorm === keyNorm;
    }
    return hasNonGenericSharedSubstring(keyNorm, candNorm, 4);
  });
  if (matching.length === 0) return null;

  const extractTrailer = (m) => {
    const site = String(m?.trailer?.site ?? '').toLowerCase();
    const id = typeof m?.trailer?.id === 'string' ? m.trailer.id.trim() : '';
    return site === 'youtube' && /^[A-Za-z0-9_-]{11}$/.test(id) ? id : null;
  };
  const chosen = matching.find((m) => Boolean(extractTrailer(m))) ?? matching[0];
  const netflixLink = (Array.isArray(chosen.externalLinks) ? chosen.externalLinks : []).find(
    (l) => typeof l?.url === 'string' && /^https:\/\/www\.netflix\.com\/title\//i.test(l.url.trim()),
  );
  return {
    matchedNativeTitle: String(chosen.title.native).trim(),
    trailerYoutubeId: extractTrailer(chosen),
    officialSiteUrl: pickAniListOfficialSiteUrl(chosen.externalLinks),
    netflixUrl: netflixLink ? netflixLink.url.trim() : null,
  };
}

/**
 * Pure ESM extractor for breaking-news anime keywords from liveAnimeGameFeedsSnapshot.json.
 */
export function extractNewsSearchKeywordsFromFeeds(animeItems, maxKeywords = 8) {
  const scores = new Map();
  for (const item of Array.isArray(animeItems) ? animeItems : []) {
    const title = String(item?.title ?? '');
    if (!title || /4チャンネル|無料で放送中の番組|-\s*TVer$|見放題\s*[-|｜]\s*ABEMA/i.test(title)) {
      continue;
    }
    const clean = title.replace(/\s*[-–—|｜]\s*[^\-–—|｜]+$/, '').trim();
    for (const m of clean.matchAll(/『([^』]{2,32})』/g)) {
      const raw = m[1].trim();
      if (/^(?:その後|その先|第\d+話|期間限定|アニメ|映画|新作)/.test(raw)) continue;
      if (/(?:編|章|回|話)$/.test(raw)) continue;
      let kw = raw
        .normalize('NFKC')
        .replace(/^[#＃]+/, '')
        .replace(/\s*(?:第\s*\d+\s*期|\d+(?:st|nd|rd|th)\s*(?:season|シーズン)|season\s*\d+)$/i, '')
        .trim();
      if (/^[\u3040-\u30ff\u3400-\u9fff]{2,}\s+[A-Za-z][A-Za-z\s:'-]{6,}$/.test(kw)) {
        kw = kw.split(/\s+/)[0].trim();
      }
      if (kw.length >= 2) {
        const weight =
          GENERIC_FRANCHISE_KEYWORDS.has(raw) || GENERIC_FRANCHISE_KEYWORDS.has(kw) ? 0.5 : 2;
        scores.set(kw, (scores.get(kw) ?? 0) + weight);
      }
    }
  }
  return Array.from(scores.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, maxKeywords)
    .map(([kw]) => kw);
}

const ANILIST_SOURCE_LABEL_MAP = {
  LIGHT_NOVEL: 'ライトノベル原作',
  MANGA: '漫画原作',
  ORIGINAL: 'オリジナルアニメ',
  VIDEO_GAME: 'ゲーム原作',
  VISUAL_NOVEL: 'ビジュアルノベル原作',
  NOVEL: '小説原作',
  WEB_NOVEL: 'Web小説原作',
  DOUJINSHI: '同人原作',
  OTHER: 'メディアミックス',
};

const ANILIST_STAFF_ROLE_MAP = [
  [/^original creator/i, '原作'],
  [/^chief director/i, '総監督'],
  [/^director$/i, '監督'],
  [/^series composition/i, 'シリーズ構成'],
  [/^character design/i, 'キャラデザイン'],
  [/^music$/i, '音楽'],
];

const ANILIST_RELATION_LABEL_MAP = {
  PREQUEL: '前作',
  SEQUEL: '続編',
  PARENT: '本編',
  SIDE_STORY: '関連・劇場版',
};

const ANILIST_SEASON_JA_MAP = {
  WINTER: '冬',
  SPRING: '春',
  SUMMER: '夏',
  FALL: '秋',
};

const ANILIST_TAG_JA_MAP = {
  Medicine: '薬学・医療',
  Drugs: '毒・薬物知識',
  'Female Protagonist': '女性主人公',
  'Male Protagonist': '男性主人公',
  'Ancient China': '中華風宮廷',
  Historical: '歴史・時代劇',
  Detective: '推理・謎解き',
  Politics: '宮廷政治・権謀',
  Mystery: 'ミステリー',
  Maids: '侍女・後宮生活',
  'Surreal Comedy': 'シュール・不条理ギャグ',
  Slapstick: 'ドタバタコメディ',
  Parody: 'パロディ・メタネタ',
  Satire: '風刺・皮肉',
  'Found Family': '疑似家族・仲間の絆',
  'School Club': '部活・生徒会',
  School: '学園生活',
  'Primarily Teen Cast': '中高生メイン',
  Episodic: '一話完結テンポ',
  Nudity: 'お色気・下ネタ要素',
  'Mixed Gender Harem': 'ラブコメ・ハーレム要素',
  'Female Harem': 'ハーレム要素',
  Femboy: '男の娘キャラ',
  'Ensemble Cast': '群像劇・掛け合い',
  Delinquents: '不良・アウトロー',
  Gangs: '抗争・裏社会',
  Magic: '魔法・能力',
  Swordplay: '剣戟アクション',
  Exiled: '追放・セカンドライフ',
  'Urban Fantasy': '現代・異能ファンタジー',
  Isekai: '異世界',
  Dungeon: 'ダンジョン攻略',
  Demons: '魔族・悪魔',
  Dragons: 'ドラゴン',
  Psychological: '心理戦・頭脳戦',
  Revenge: '復讐劇',
  Survival: 'サバイバル',
  'Time Manipulation': '時間遡行・ループ',
  Economics: '経済・投資・商売',
  Gambling: 'ギャンブル・勝負',
  'Cute Girls Doing Cute Things': '日常・きらら系空気感',
  Iyashikei: '癒やし系',
  'Coming of Age': '青春・成長',
  'Love Triangle': '三角関係',
  Heterosexual: '男女恋愛',
  Work: 'お仕事・職場',
  Cooking: '料理・グルメ',
  Music: '音楽・バンド',
  Idol: 'アイドル',
  Sports: 'スポーツ',
  Military: '軍事・戦記',
  Mecha: 'メカ・ロボット',
  'Post-Apocalyptic': '終末世界',
  Gore: '流血・ハード描写',
  Tragedy: 'シリアス・悲劇要素',
  Chibi: 'デフォルメ演出',
  Shounen: '少年漫画ノリ',
  Seinen: '青年向け作風',
  Josei: '女性向け作風',
  Shoujo: '少女漫画テイスト',
};

function roundOneDecimal(value) {
  return Math.round(value * 10) / 10;
}

function truncateCompleteSentence(text, maxChars = 155) {
  const clean = String(text ?? '').trim();
  if (!clean) return '';
  if (clean.length <= maxChars) return clean;
  const slice = clean.slice(0, maxChars);
  const lastPeriod = Math.max(slice.lastIndexOf('。'), slice.lastIndexOf('！'), slice.lastIndexOf('？'));
  if (lastPeriod >= 16) {
    return slice.slice(0, lastPeriod + 1);
  }
  return `${slice.slice(0, maxChars - 1)}…`;
}

function extractWikiSectionBody(text, headingRegex) {
  const match = text.match(headingRegex);
  if (!match) return '';
  const start = match.index + match[0].length;
  const rest = text.slice(start);
  const nextHeading = rest.search(/\n==\s*[^=]/);
  return (nextHeading >= 0 ? rest.slice(0, nextHeading) : rest).trim();
}

function extractWikiSubSectionBody(text, headingRegex) {
  const match = text.match(headingRegex);
  if (!match) return '';
  const start = match.index + match[0].length;
  const rest = text.slice(start);
  const nextHeading = rest.search(/\n==+\s*[^=]/);
  return (nextHeading >= 0 ? rest.slice(0, nextHeading) : rest).trim();
}

function cleanWikiPlainParagraph(line) {
  return String(line ?? '')
    .replace(/\[[^\]]*\]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function truncateAtSentence(text, maxChars) {
  const clean = String(text ?? '').trim();
  if (clean.length <= maxChars) return clean;
  const slice = clean.slice(0, maxChars);
  const lastPeriod = Math.max(slice.lastIndexOf('。'), slice.lastIndexOf('！'), slice.lastIndexOf('？'));
  if (lastPeriod >= Math.floor(maxChars * 0.55)) {
    return slice.slice(0, lastPeriod + 1);
  }
  return `${slice.slice(0, maxChars - 1)}…`;
}

function parseWikiCharacters(charSection) {
  if (!charSection) return [];
  const lines = charSection.split('\n').map((l) => l.trim());
  const chars = [];
  for (let i = 0; i < lines.length; i += 1) {
    const voiceLine = lines[i];
    if (!/^声\s*[-–—−:]\s*/.test(voiceLine)) continue;
    // Find nearest preceding header line (skipping blank lines, === headings, 演 - lines)
    let header = '';
    for (let b = i - 1; b >= Math.max(0, i - 3); b -= 1) {
      const prev = lines[b];
      if (!prev || /^==/.test(prev) || /^(?:演|舞台|朗読|モーションアクター)\s*[-–—−:]/.test(prev)) {
        continue;
      }
      if (prev.length <= 42 && !/[。！？]$/.test(prev)) {
        header = prev;
        break;
      }
    }
    if (!header) continue;

    // Extract clean Japanese name + reading
    const nameMatch = header.match(/^([^（(]{1,22})(?:[（(]([^）)]{1,26})[）)])?/);
    const name = cleanWikiPlainParagraph(nameMatch?.[1] ?? header).replace(/\s+/g, ' ');
    const readingRaw = cleanWikiPlainParagraph(nameMatch?.[2] ?? '');
    const reading = readingRaw && /^[\u3040-\u30ffー・\s]+$/.test(readingRaw) ? readingRaw : undefined;

    // Clean TV anime voice actor (remove drama CD / edition parentheticals)
    const rawVa = voiceLine
      .replace(/^声\s*[-–—−:]\s*/, '')
      .replace(/（[^）]*）/g, '')
      .replace(/\([^)]*\)/g, '')
      .split(/[／/、,]/)[0]
      .trim();
    const voiceActor = rawVa && rawVa.length <= 24 ? rawVa : null;

    // Gather up to 2 short descriptive sentences following the voice/演 lines
    const descLines = [];
    for (let f = i + 1; f < Math.min(lines.length, i + 6); f += 1) {
      const next = lines[f];
      if (!next) {
        if (descLines.length > 0) break;
        continue;
      }
      if (/^==/.test(next) || /^声\s*[-–—−:]/.test(next)) break;
      if (/^(?:演|舞台|モーションアクター)\s*[-–—−:]/.test(next)) continue;
      descLines.push(cleanWikiPlainParagraph(next));
      if (descLines.join('').length >= 155) break;
    }
    const description =
      descLines.length > 0 ? truncateCompleteSentence(descLines.join(''), 155) : null;

    if (name && !chars.some((c) => c.name.replace(/\s+/g, '') === name.replace(/\s+/g, ''))) {
      chars.push({
        name,
        ...(reading ? { reading } : {}),
        voiceActor,
        description,
      });
    }
    if (chars.length >= 28) break;
  }
  return chars;
}

function parseWikiThemeSongs(themeSection) {
  if (!themeSection) return [];
  const lines = themeSection.split('\n').map((l) => l.trim()).filter(Boolean);
  const songs = [];
  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i];
    if (/^(?:各話リスト|放送局|BD|DVD|脚注|出典|外部リンク|劇場)/.test(line)) break;
    const titleMatch = line.match(/^[「『]([^」』]{1,48})[」』]/);
    if (!titleMatch) continue;
    const title = titleMatch[1].trim();
    const follow = lines[i + 1] ?? '';
    const artistTypeMatch = follow.match(
      /^([^\n。、]{1,36}?)による[^\n。]*?(オープニング|エンディング|挿入歌|主題歌)/,
    );
    if (!artistTypeMatch) continue;
    const artist = artistTypeMatch[1].trim();
    const rawType = artistTypeMatch[2];
    const type =
      rawType === 'オープニング'
        ? 'OP'
        : rawType === 'エンディング'
          ? 'ED'
          : rawType === '挿入歌'
            ? '挿入歌'
            : '主題歌';
    if (!songs.some((s) => s.title === title)) {
      songs.push({ type, title, artist });
    }
    if (songs.length >= 4) break;
  }
  return songs;
}

function extractWikiSectionLevelBody(text, headingRegex, maxLevel = 2) {
  const match = text.match(headingRegex);
  if (!match) return '';
  const start = match.index + match[0].length;
  const rest = text.slice(start);
  const stopRegex =
    maxLevel <= 2 ? /\n==\s*[^=]/ : /\n={2,3}\s*[^=]/;
  const nextHeading = rest.search(stopRegex);
  return (nextHeading >= 0 ? rest.slice(0, nextHeading) : rest).trim();
}

function parseWikiGlossary(termSection) {
  if (!termSection) return [];
  const lines = termSection.split('\n').map((l) => l.trim());
  const entries = [];
  const seen = new Set();
  for (let i = 0; i < lines.length; i += 1) {
    const header = lines[i];
    if (
      !header ||
      header.length < 2 ||
      header.length > 30 ||
      /^==/.test(header) ||
      /[。！？]$/.test(header) ||
      /^(?:ISBN|脚注|出典|注釈|参考文献)/.test(header)
    ) {
      continue;
    }
    let descLine = '';
    for (let j = i + 1; j < Math.min(lines.length, i + 3); j += 1) {
      const candidate = lines[j];
      if (!candidate) continue;
      if (/^==/.test(candidate)) break;
      if (candidate.length >= 18 && candidate.includes('。')) {
        descLine = cleanWikiPlainParagraph(candidate);
      }
      break;
    }
    if (!descLine) continue;
    const match = header.match(/^([^（(]{1,20})(?:[（(]([^）)]{1,24})[）)])?/);
    const term = cleanWikiPlainParagraph(match?.[1] ?? header);
    const readingRaw = cleanWikiPlainParagraph(match?.[2] ?? '');
    const reading =
      readingRaw && /^[\u3040-\u30ffー・\s]+$/.test(readingRaw) ? readingRaw : undefined;
    if (!term || (term.length < 2 && !reading) || seen.has(term)) continue;
    seen.add(term);
    entries.push({
      term,
      ...(reading ? { reading } : {}),
      description: truncateCompleteSentence(descLine, 125),
    });
    if (entries.length >= 4) break;
  }
  return entries;
}

function extractWikiProductionNotes(mainText, subText) {
  const combined = `${mainText}\n${subText}`;
  const blocks = [
    extractWikiSectionLevelBody(subText, /\n===\s*制作\s*===\s*\n/, 3),
    extractWikiSectionLevelBody(mainText, /\n==\s*制作\s*==\s*\n/, 2),
    extractWikiSectionLevelBody(mainText, /\n==\s*制作背景\s*==\s*\n/, 2),
    extractWikiSectionLevelBody(mainText, /\n==\s*作風\s*==\s*\n/, 2),
  ].filter(Boolean);

  const liveActionRaw = extractWikiSubSectionBody(combined, /\n===+\s*実写ドラマ\s*===+\s*\n/);
  if (liveActionRaw) {
    const firstPara = liveActionRaw
      .split('\n')
      .map((l) => l.trim())
      .find((l) => l.length >= 25 && !/^==/.test(l));
    if (firstPara) blocks.push(firstPara);
  }

  const picked = [];
  const seen = new Set();
  for (const block of blocks) {
    const lines = block
      .split('\n')
      .map((l) => l.trim())
      .filter(
        (l) =>
          l.length >= 25 &&
          !/^==/.test(l) &&
          !/研究を行う|評論家の|ライターの|先行上映会|舞台挨拶/.test(l),
      )
      .map(cleanWikiPlainParagraph);
    for (const line of lines) {
      const key = line.slice(0, 24);
      if (seen.has(key)) continue;
      seen.add(key);
      picked.push(line);
      if (picked.join('').length >= 820) break;
    }
    if (picked.join('').length >= 820) break;
  }
  return picked.length > 0 ? truncateCompleteSentence(picked.join('\n'), 850) : null;
}

function extractWikiSourceBibliography(mainText, subText) {
  const combined = `${mainText}\n${subText}`;
  const picked = [];
  const seen = new Set();
  const pushUnique = (line) => {
    const clean = cleanWikiPlainParagraph(line);
    if (!clean || clean.length < 12) return;
    if (/^\d{4}年\d+月.*ISBN|ISBN\s*\d{3}/i.test(clean)) return;
    const key = clean.slice(0, 22);
    if (seen.has(key)) return;
    seen.add(key);
    picked.push(clean);
  };

  for (const sec of [
    extractWikiSectionBody(mainText, /\n==\s*概要\s*==\s*\n/),
    extractWikiSectionBody(mainText, /\n==\s*沿革\s*==\s*\n/),
  ]) {
    if (!sec) continue;
    for (const line of sec.split('\n')) {
      const t = line.trim();
      if (!t || /^==/.test(t)) continue;
      if (/小説|文庫|単行本|連載|コミカライズ|漫画|マンガ|外伝|スピンオフ|劇場|総集編/.test(t)) {
        pushUnique(t);
      }
      if (picked.join('\n').length >= 450) break;
    }
  }

  for (const sec of [
    extractWikiSectionBody(mainText, /\n==\s*既刊一覧\s*==\s*\n/),
    extractWikiSectionBody(mainText, /\n==\s*書誌情報\s*==\s*\n/),
    extractWikiSubSectionBody(combined, /\n===+\s*シリーズ総集編\s*===+\s*\n/),
    extractWikiSubSectionBody(combined, /\n===+\s*BD(?:\s*\/\s*DVD)?\s*===+\s*\n/),
  ]) {
    if (!sec) continue;
    for (const line of sec.split('\n')) {
      const t = line.trim();
      if (!t || /^==/.test(t)) continue;
      if (/既刊\s*\d+\s*巻|全\s*\d+\s*巻|クール|単行本|規制解除版|文庫|コミックス|デラックス/.test(t)) {
        pushUnique(t);
      }
      if (picked.join('\n').length >= 640) break;
    }
  }

  return picked.length > 0 ? truncateCompleteSentence(picked.join('\n'), 650) : null;
}

export function parseWikipediaSpotlightSections(mainExtract, animeSubExtract = '') {
  const mainText = `\n${String(mainExtract ?? '').replace(/\r\n/g, '\n')}`;
  const subText = `\n${String(animeSubExtract ?? '').replace(/\r\n/g, '\n')}`;
  const combined = `${mainText}\n${subText}`;

  // Opening story premise (first 1-3 non-heading paragraphs of あらすじ)
  let storySection = extractWikiSectionBody(mainText, /\n==\s*あらすじ\s*==\s*\n/);
  if (!storySection) {
    storySection = extractWikiSectionBody(subText, /\n==\s*あらすじ\s*==\s*\n/);
  }
  const storyParas = storySection
    .split('\n')
    .map((l) => l.trim())
    .filter(
      (l) =>
        l.length >= 18 &&
        !/^==/.test(l) &&
        !/^(?:出典|参考文献|注釈|以下の記述|ネタバレ)/.test(l),
    )
    .map(cleanWikiPlainParagraph)
    .slice(0, 3);
  let storyPremise = storyParas.length > 0 ? truncateAtSentence(storyParas.join(''), 440) : null;

  // Fallback to 概要 section if あらすじ is absent
  if (!storyPremise) {
    const overviewSection = extractWikiSectionBody(mainText, /\n==\s*概要\s*==\s*\n/);
    const ovParas = overviewSection
      .split('\n')
      .map((l) => l.trim())
      .filter((l) => l.length >= 25 && !/^==/.test(l) && !/ISBN|発行部数|累計|販売/.test(l))
      .map(cleanWikiPlainParagraph)
      .slice(0, 2);
    if (ovParas.length > 0) {
      storyPremise = truncateAtSentence(ovParas.join(''), 340);
    }
  }

  // Style / production / evaluation background
  const styleRaw =
    extractWikiSectionBody(combined, /\n==\s*作風\s*==\s*\n/) ||
    extractWikiSectionBody(combined, /\n==\s*制作背景\s*==\s*\n/) ||
    extractWikiSubSectionBody(combined, /\n===+\s*(?:制作|企画|演出|評価|批評)\s*===+\s*\n/);
  const styleParas = styleRaw
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l.length >= 24 && !/^==/.test(l) && !/受賞|ランキング|アワード/.test(l))
    .map(cleanWikiPlainParagraph)
    .slice(0, 2);
  const styleAndBackground =
    styleParas.length > 0 ? truncateAtSentence(styleParas.join(''), 260) : null;

  // Characters & Theme Songs
  const charSection =
    extractWikiSectionBody(mainText, /\n==\s*登場人物\s*==\s*\n/) ||
    extractWikiSectionBody(subText, /\n==\s*登場人物\s*==\s*\n/);
  const characters = parseWikiCharacters(charSection);

  const themeSection =
    extractWikiSubSectionBody(subText, /\n===+\s*主題歌\s*===+\s*\n/) ||
    extractWikiSubSectionBody(mainText, /\n===+\s*主題歌\s*===+\s*\n/);
  const themeSongs = parseWikiThemeSongs(themeSection);

  const termSection =
    extractWikiSectionBody(mainText, /\n==\s*用語\s*==\s*\n/) ||
    extractWikiSectionBody(subText, /\n==\s*用語\s*==\s*\n/);
  const glossaryTerms = parseWikiGlossary(termSection);
  const productionNotesRaw = extractWikiProductionNotes(mainText, subText);
  const sourceBibliographySummary = extractWikiSourceBibliography(mainText, subText);

  return {
    storyPremise,
    styleAndBackground,
    characters,
    themeSongs,
    glossaryTerms,
    productionNotesRaw,
    sourceBibliographySummary,
  };
}

/**
 * Parses a single-work AniList deep dossier payload (zero image URLs stored).
 */
export function parseAniListDeepDossierPayload(payload) {
  const candidates = (Array.isArray(payload?.data?.Page?.media) ? payload.data.Page.media : [])
    .filter((item) => item && typeof item === 'object' && !item.isAdult);
  if (candidates.length === 0) return null;

  const countVotes = (media) =>
    (Array.isArray(media?.stats?.scoreDistribution) ? media.stats.scoreDistribution : []).reduce(
      (sum, row) => sum + (Number(row?.amount) || 0),
      0,
    );

  const m =
    candidates.find(
      (item) => item.status !== 'NOT_YET_RELEASED' && countVotes(item) >= 30,
    ) ?? candidates[0];

  const sourceMaterialLabel = m.source ? (ANILIST_SOURCE_LABEL_MAP[m.source] ?? null) : null;
  const studios = (Array.isArray(m.studios?.nodes) ? m.studios.nodes : [])
    .map((n) => (typeof n?.name === 'string' ? n.name.trim() : ''))
    .filter(Boolean)
    .slice(0, 3);

  const staffSeen = new Set();
  const mainStaff = [];
  for (const edge of Array.isArray(m.staff?.edges) ? m.staff.edges : []) {
    const rawRole = String(edge?.role ?? '').trim();
    const name = String(edge?.node?.name?.native ?? '').trim();
    if (!rawRole || !name) continue;
    const matched = ANILIST_STAFF_ROLE_MAP.find(([re]) => re.test(rawRole));
    if (!matched) continue;
    const entry = `${matched[1]}：${name}`;
    if (staffSeen.has(entry)) continue;
    staffSeen.add(entry);
    mainStaff.push(entry);
    if (mainStaff.length >= 6) break;
  }

  const characters = [];
  for (const edge of Array.isArray(m.characters?.edges) ? m.characters.edges : []) {
    const name = String(edge?.node?.name?.native ?? '').trim();
    if (!name) continue;
    const va = String(edge?.voiceActors?.[0]?.name?.native ?? '').trim() || null;
    characters.push({
      name,
      voiceActor: va,
      role: edge?.role === 'MAIN' ? 'MAIN' : 'SUPPORTING',
      description: null,
    });
    if (characters.length >= 6) break;
  }

  const seriesRelations = (Array.isArray(m.relations?.edges) ? m.relations.edges : [])
    .filter(
      (e) =>
        e?.node?.type === 'ANIME' &&
        e?.node?.title?.native &&
        ANILIST_RELATION_LABEL_MAP[e.relationType],
    )
    .map((e) => ({
      relationType: ANILIST_RELATION_LABEL_MAP[e.relationType],
      title: String(e.node.title.native).trim(),
      ...(e.node.format ? { format: String(e.node.format) } : {}),
      seasonYear: typeof e.node.seasonYear === 'number' ? e.node.seasonYear : null,
      episodes: typeof e.node.episodes === 'number' && e.node.episodes > 0 ? e.node.episodes : null,
    }))
    .sort((a, b) => (a.seasonYear ?? 9999) - (b.seasonYear ?? 9999))
    .slice(0, 6);

  const officialSiteUrl = pickAniListOfficialSiteUrl(m.externalLinks);
  const netflixLink = (Array.isArray(m.externalLinks) ? m.externalLinks : []).find(
    (l) => typeof l?.url === 'string' && /^https:\/\/www\.netflix\.com\/title\//i.test(l.url.trim()),
  );
  const netflixUrl = netflixLink ? netflixLink.url.trim() : null;
  const durationMinutes =
    typeof m.duration === 'number' && m.duration > 0 ? m.duration : null;

  // Viewer score distribution & retention statistics (anonymous aggregate counts)
  const scoreDist = Array.isArray(m.stats?.scoreDistribution) ? m.stats.scoreDistribution : [];
  let scoredVotersCount = 0;
  let votes90To100 = 0;
  let votes80s = 0;
  let votes70s = 0;
  let votes60OrBelow = 0;
  for (const row of scoreDist) {
    const score = Number(row?.score);
    const amount = Number(row?.amount) || 0;
    if (!Number.isFinite(score) || amount <= 0) continue;
    scoredVotersCount += amount;
    if (score >= 90) votes90To100 += amount;
    else if (score === 80) votes80s += amount;
    else if (score === 70) votes70s += amount;
    else if (score <= 60) votes60OrBelow += amount;
  }

  const hasScoreBuckets = scoredVotersCount >= 30;
  const tier90To100Pct = hasScoreBuckets ? roundOneDecimal((votes90To100 / scoredVotersCount) * 100) : null;
  const tier80sPct = hasScoreBuckets ? roundOneDecimal((votes80s / scoredVotersCount) * 100) : null;
  const tier70sPct = hasScoreBuckets ? roundOneDecimal((votes70s / scoredVotersCount) * 100) : null;
  const tier60OrBelowPct = hasScoreBuckets ? roundOneDecimal((votes60OrBelow / scoredVotersCount) * 100) : null;

  const statusCounts = {
    COMPLETED: 0,
    CURRENT: 0,
    PLANNING: 0,
    PAUSED: 0,
    DROPPED: 0,
  };
  for (const row of Array.isArray(m.stats?.statusDistribution) ? m.stats.statusDistribution : []) {
    const key = String(row?.status ?? '').toUpperCase();
    const amount = Number(row?.amount) || 0;
    if (key in statusCounts && amount > 0) {
      statusCounts[key] += amount;
    }
  }
  const activeViewersCount =
    statusCounts.COMPLETED + statusCounts.CURRENT + statusCounts.PAUSED + statusCounts.DROPPED;
  const hasRetentionStats = activeViewersCount >= 50;
  const completionOrContinuePct = hasRetentionStats
    ? roundOneDecimal(((statusCounts.COMPLETED + statusCounts.CURRENT) / activeViewersCount) * 100)
    : null;
  const dropRatePct = hasRetentionStats
    ? roundOneDecimal((statusCounts.DROPPED / activeViewersCount) * 100)
    : null;

  const viewerTags = [];
  const seenTagLabels = new Set();
  for (const tag of Array.isArray(m.tags) ? m.tags : []) {
    if (!tag || tag.isMediaSpoiler || tag.isGeneralSpoiler) continue;
    const agreementPct = Number(tag.rank);
    if (!Number.isFinite(agreementPct) || agreementPct < 55) continue;
    const label = ANILIST_TAG_JA_MAP[String(tag.name ?? '').trim()];
    if (!label || seenTagLabels.has(label)) continue;
    seenTagLabels.add(label);
    viewerTags.push({ label, agreementPct: Math.round(agreementPct) });
    if (viewerTags.length >= 6) break;
  }

  const notableRankings = [];
  for (const r of Array.isArray(m.rankings) ? m.rankings : []) {
    if (!r || typeof r.rank !== 'number' || r.rank <= 0) continue;
    let label = null;
    if (r.allTime && r.type === 'RATED' && r.rank <= 200) {
      label = `歴代アニメ高評価 第${r.rank}位`;
    } else if (r.allTime && r.type === 'POPULAR' && r.rank <= 200) {
      label = `歴代アニメ人気 第${r.rank}位`;
    } else if (!r.allTime && r.year && !r.season && r.type === 'RATED' && r.rank <= 15) {
      label = `${r.year}年アニメ高評価 第${r.rank}位`;
    } else if (!r.allTime && r.year && r.season && r.type === 'RATED' && r.rank <= 10) {
      const seasonJa = ANILIST_SEASON_JA_MAP[String(r.season).toUpperCase()] ?? '';
      if (seasonJa) label = `${r.year}年${seasonJa}アニメ高評価 第${r.rank}位`;
    }
    if (label && !notableRankings.includes(label)) {
      notableRankings.push(label);
    }
    if (notableRankings.length >= 2) break;
  }

  const rawAvg =
    typeof m.averageScore === 'number' && m.averageScore > 0
      ? m.averageScore
      : typeof m.meanScore === 'number' && m.meanScore > 0
        ? m.meanScore
        : null;

  const hasReceptionData =
    rawAvg !== null ||
    scoredVotersCount > 0 ||
    activeViewersCount > 0 ||
    statusCounts.PLANNING > 0 ||
    viewerTags.length > 0 ||
    notableRankings.length > 0;

  const viewerReception = hasReceptionData
    ? {
        averageScore: rawAvg,
        scoredVotersCount,
        favouritesCount:
          typeof m.favourites === 'number' && m.favourites >= 0 ? m.favourites : null,
        popularityCount:
          typeof m.popularity === 'number' && m.popularity >= 0 ? m.popularity : null,
        tier90To100Pct,
        tier80sPct,
        tier70sPct,
        tier60OrBelowPct,
        activeViewersCount,
        completedCount: statusCounts.COMPLETED,
        watchingCount: statusCounts.CURRENT,
        planningCount: statusCounts.PLANNING,
        droppedCount: statusCounts.DROPPED,
        completionOrContinuePct,
        dropRatePct,
        viewerTags,
        notableRankings,
        niconicoTopEpisodes: [],
      }
    : null;

  // Same-franchise YouTube trailer candidates (primary first, then newest sequels/movies)
  const primaryBase = normalizeWorkBaseForNico(m.title?.native ?? '');
  const candidateTrailers = [];
  const seenTrailerIds = new Set();
  const pushTrailer = (item) => {
    const vid = item?.trailer?.id;
    const site = String(item?.trailer?.site ?? '').toLowerCase();
    if (site !== 'youtube' || typeof vid !== 'string' || !/^[A-Za-z0-9_-]{11}$/.test(vid)) return;
    if (seenTrailerIds.has(vid)) return;
    seenTrailerIds.add(vid);
    candidateTrailers.push({
      videoId: vid,
      seasonLabel: String(item?.title?.native ?? '').trim() || null,
    });
  };
  pushTrailer(m);
  const relatedCandidates = candidates
    .filter((item) => {
      if (item === m) return false;
      const candBase = normalizeWorkBaseForNico(item?.title?.native ?? '');
      return (
        primaryBase.length >= 3 &&
        candBase.length >= 3 &&
        (candBase.includes(primaryBase) || primaryBase.includes(candBase))
      );
    })
    .sort((a, b) => {
      const movieDiff = (b.format === 'MOVIE' ? 1 : 0) - (a.format === 'MOVIE' ? 1 : 0);
      if (movieDiff !== 0) return movieDiff;
      return (Number(b.seasonYear) || 0) - (Number(a.seasonYear) || 0);
    });
  for (const item of relatedCandidates) {
    pushTrailer(item);
    if (candidateTrailers.length >= 4) break;
  }

  // Real viewer-voted similar anime recommendations
  const fanRecommendations = [];
  const seenRecKeys = new Set();
  const rawRecNodes = Array.isArray(m.recommendations?.nodes) ? m.recommendations.nodes : [];
  for (const node of [...rawRecNodes].sort((a, b) => (Number(b?.rating) || 0) - (Number(a?.rating) || 0))) {
    const rec = node?.mediaRecommendation;
    const votes = Math.round(Number(node?.rating) || 0);
    if (!rec || rec.isAdult || votes <= 0) continue;
    const recTitle = typeof rec.title?.native === 'string' ? rec.title.native.trim() : '';
    const recKey = normalizeWorkBaseForNico(recTitle);
    if (!recTitle || recKey.length < 2 || recKey === primaryBase || seenRecKeys.has(recKey)) continue;
    seenRecKeys.add(recKey);
    fanRecommendations.push({
      title: recTitle,
      votes,
      averageScore: typeof rec.averageScore === 'number' && rec.averageScore > 0 ? rec.averageScore : null,
      seasonYear: typeof rec.seasonYear === 'number' && rec.seasonYear > 0 ? rec.seasonYear : null,
      ...(rec.format ? { format: String(rec.format) } : {}),
    });
    if (fanRecommendations.length >= 4) break;
  }

  return {
    sourceMaterialLabel,
    studios,
    mainStaff,
    characters,
    seriesRelations,
    officialSiteUrl,
    netflixUrl,
    durationMinutes,
    viewerReception,
    candidateTrailers,
    fanRecommendations,
  };
}

const NICO_NOISE_VIDEO_PATTERN =
  /MAD|歌ってみた|踊ってみた|切り抜き|ゆっくり|反応集|まとめ|メドレー|作業用|AI|パチンコ|スロット/i;

function normalizeWorkBaseForNico(raw) {
  return String(raw ?? '')
    .normalize('NFKC')
    .toLowerCase()
    .replace(/\s*[~〜～][^~〜～]{8,}[~〜～]\s*/g, '')
    .replace(/(?:第\s*\d+\s*期|season\s*\d+|\d+期|part\s*\d+)/gi, '')
    .replace(/[\s\u3000【】\[\]「」『』()（）!！?？.,。、・:：|｜\-ー_~〜～]/g, '')
    .trim();
}

function formatNicoEpisodeLabel(rawVideoTitle, baseTitle) {
  let label = String(rawVideoTitle ?? '')
    .normalize('NFKC')
    .replace(/\s*[~〜～][^~〜～]{10,}[~〜～]\s*/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  const baseClean = String(baseTitle ?? '')
    .normalize('NFKC')
    .replace(/\s*[~〜～][^~〜～]{8,}[~〜～]\s*/g, '')
    .trim();
  if (baseClean) {
    const escaped = baseClean.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/[！!]/g, '[!！]');
    label = label.replace(new RegExp(`^${escaped}\\s*`), '').trim();
  }
  const epIdx = label.search(/(?:第\s*\d+\s*(?:期|話)|#\s*\d+)/);
  if (epIdx > 0) {
    label = label.slice(epIdx).trim();
  }
  if (!label) {
    label = String(rawVideoTitle ?? '').trim();
  }
  if (label.length > 38) {
    return `${label.slice(0, 37).replace(/[、,\s「『]+$/, '')}…`;
  }
  return label;
}

export function parseNiconicoWorkReaction(payload, targetTitle, maxItems = 3) {
  const rows = Array.isArray(payload?.data) ? payload.data : [];
  const baseNorm = normalizeWorkBaseForNico(targetTitle);
  if (rows.length === 0 || baseNorm.length < 2) return [];

  const matched = rows
    .filter((row) => {
      if (!row || typeof row.contentId !== 'string' || typeof row.title !== 'string') return false;
      if (NICO_NOISE_VIDEO_PATTERN.test(row.title)) return false;
      const titleNorm = normalizeWorkBaseForNico(row.title);
      return titleNorm.startsWith(baseNorm) || titleNorm.includes(baseNorm);
    })
    .map((row) => {
      const views = Number(row.viewCounter) || 0;
      const comments = Number(row.commentCounter) || 0;
      const likes = Number(row.likeCounter) || 0;
      const commentRatioPct = views > 0 ? roundOneDecimal((comments / views) * 100) : 0;
      return {
        contentId: row.contentId,
        episodeLabel: formatNicoEpisodeLabel(row.title, targetTitle),
        viewCounter: views,
        commentCounter: comments,
        likeCounter: likes,
        commentRatioPct,
        watchUrl: `https://www.nicovideo.jp/watch/${encodeURIComponent(row.contentId)}`,
      };
    });

  const hasOfficialSo = matched.some((m) => m.contentId.startsWith('so'));
  const filtered = hasOfficialSo
    ? matched.filter((m) => m.contentId.startsWith('so'))
    : matched.filter((m) => m.viewCounter >= 5000);

  return filtered
    .sort((a, b) => b.commentCounter - a.commentCounter)
    .slice(0, maxItems);
}

export function mergeSpotlightDossier(
  wikiParsed,
  anilistParsed,
  fetchedAtIso,
  niconicoTopEpisodes = [],
  officialVideos = [],
) {
  const wikiChars = Array.isArray(wikiParsed?.characters) ? wikiParsed.characters : [];
  const aliChars = Array.isArray(anilistParsed?.characters) ? anilistParsed.characters : [];
  const normChar = (s) => String(s ?? '').normalize('NFKC').replace(/\s+/g, '').toLowerCase();
  const stripHonorific = (s) => normChar(s).replace(/(?:妃|様|公|卿|殿)$/, '');

  const mergedChars = [];
  const usedKeys = new Set();

  for (const ac of aliChars) {
    const key = normChar(ac.name);
    if (!key || usedKeys.has(key)) continue;
    usedKeys.add(key);
    const keyBase = stripHonorific(ac.name);
    const wc = wikiChars.find((w) => {
      const wk = normChar(w.name);
      if (wk === key) return true;
      const wb = stripHonorific(w.name);
      return keyBase.length >= 2 && wb.length >= 2 && wb === keyBase;
    });
    mergedChars.push({
      name: ac.name,
      ...(wc?.reading ? { reading: wc.reading } : {}),
      voiceActor: ac.voiceActor ?? wc?.voiceActor ?? null,
      role: ac.role ?? 'SUPPORTING',
      description: wc?.description ?? null,
    });
  }
  if (mergedChars.length < 4) {
    for (const wc of wikiChars) {
      const key = normChar(wc.name);
      if (!key || usedKeys.has(key)) continue;
      usedKeys.add(key);
      mergedChars.push({
        name: wc.name,
        ...(wc.reading ? { reading: wc.reading } : {}),
        voiceActor: wc.voiceActor ?? null,
        role: mergedChars.length < 2 ? 'MAIN' : 'SUPPORTING',
        description: wc.description ?? null,
      });
      if (mergedChars.length >= 6) break;
    }
  }

  const safeNicoEpisodes = Array.isArray(niconicoTopEpisodes) ? niconicoTopEpisodes.slice(0, 3) : [];
  const baseReception = anilistParsed?.viewerReception ?? null;
  const viewerReception = baseReception
    ? {
        ...baseReception,
        niconicoTopEpisodes: safeNicoEpisodes,
      }
    : safeNicoEpisodes.length > 0
      ? {
          averageScore: null,
          scoredVotersCount: 0,
          favouritesCount: null,
          popularityCount: null,
          tier90To100Pct: null,
          tier80sPct: null,
          tier70sPct: null,
          tier60OrBelowPct: null,
          activeViewersCount: 0,
          completedCount: 0,
          watchingCount: 0,
          planningCount: 0,
          droppedCount: 0,
          completionOrContinuePct: null,
          dropRatePct: null,
          viewerTags: [],
          notableRankings: [],
          niconicoTopEpisodes: safeNicoEpisodes,
        }
      : null;

  return {
    storyPremise: wikiParsed?.storyPremise ?? null,
    styleAndBackground: wikiParsed?.styleAndBackground ?? null,
    sourceMaterialLabel: anilistParsed?.sourceMaterialLabel ?? null,
    studios: Array.isArray(anilistParsed?.studios) ? anilistParsed.studios : [],
    mainStaff: Array.isArray(anilistParsed?.mainStaff) ? anilistParsed.mainStaff : [],
    characters: mergedChars.slice(0, 6),
    themeSongs: Array.isArray(wikiParsed?.themeSongs) ? wikiParsed.themeSongs : [],
    seriesRelations: Array.isArray(anilistParsed?.seriesRelations) ? anilistParsed.seriesRelations : [],
    officialSiteUrl: anilistParsed?.officialSiteUrl ?? null,
    netflixUrl: anilistParsed?.netflixUrl ?? null,
    durationMinutes: anilistParsed?.durationMinutes ?? null,
    viewerReception,
    officialVideos: Array.isArray(officialVideos) ? officialVideos.slice(0, 3) : [],
    glossaryTerms: Array.isArray(wikiParsed?.glossaryTerms) ? wikiParsed.glossaryTerms.slice(0, 4) : [],
    productionNotesRaw: wikiParsed?.productionNotesRaw ?? null,
    sourceBibliographySummary: wikiParsed?.sourceBibliographySummary ?? null,
    fanRecommendations: Array.isArray(anilistParsed?.fanRecommendations)
      ? anilistParsed.fanRecommendations.slice(0, 4)
      : [],
    fetchedAt: fetchedAtIso,
  };
}

/**
 * Selects which work profiles should have their deep spotlight dossier created/refreshed next.
 * Prioritizes published live spotlight articles (on expiry) and unposted Annict/AniList works
 * so the weekly Mon/Wed/Fri rotation automatically expands beyond the initial 14 works.
 */
export function selectSpotlightDossierTargets(profiles, options = {}) {
  const {
    publishedSpotlightKeys = new Set(),
    annictKeys = new Set(),
    anilistKeys = new Set(),
    niconicoTitles = [],
    nowMs = Date.now(),
    ttlMs = 14 * 24 * 60 * 60 * 1000,
    forceRefresh = false,
    maxBatch = 12,
    maxPoolSize = 48,
  } = options;

  const normKey = (raw) =>
    String(raw ?? '')
      .normalize('NFKC')
      .toLowerCase()
      .replace(/[\s\u3000#＃【】\[\]「」『』()（）!！?？.,。、・:：|｜\-ー_~〜～]/g, '')
      .trim();

  const matchesSet = (pNorm, keySet) => {
    if (!pNorm) return false;
    for (const k of keySet) {
      if (k && (k === pNorm || (k.length >= 4 && (k.includes(pNorm) || pNorm.includes(k))))) {
        return true;
      }
    }
    return false;
  };

  const isFreshDossier = (p) => {
    const d = p?.dossier;
    if (!d?.fetchedAt) return false;
    const age = nowMs - Date.parse(d.fetchedAt);
    return (
      Number.isFinite(age) &&
      age >= 0 &&
      age <= ttlMs &&
      Boolean(d.viewerReception) &&
      Array.isArray(d.fanRecommendations) &&
      Array.isArray(d.officialVideos) &&
      (Boolean(d.storyPremise) || (Array.isArray(d.characters) && d.characters.length > 0))
    );
  };

  const all = (Array.isArray(profiles) ? profiles : []).filter((p) => p?.title);
  let freshCount = 0;
  const candidates = [];
  const normNico = (Array.isArray(niconicoTitles) ? niconicoTitles : []).map((t) => normKey(t));

  for (const profile of all) {
    const pNorm = normKey(profile.title);
    const isFresh = isFreshDossier(profile);
    if (isFresh && !forceRefresh) {
      freshCount += 1;
      continue;
    }

    const isPublished = matchesSet(pNorm, publishedSpotlightKeys);
    const inAnnict = matchesSet(pNorm, annictKeys);
    const inAniList = matchesSet(pNorm, anilistKeys);
    const inNico = pNorm.length >= 3 && normNico.some((nt) => nt.includes(pNorm));

    let score = 0;
    if (isPublished) score += 120;
    if ((inAnnict || inAniList) && !isPublished) score += 100;
    else if (inAnnict || inAniList) score += 50;
    if (inNico) score += 25;

    candidates.push({ profile, score });
  }

  candidates.sort((a, b) => b.score - a.score);

  const selected = [];
  for (const item of candidates) {
    if (selected.length >= maxBatch) break;
    if (!forceRefresh && freshCount + selected.length >= maxPoolSize) break;
    selected.push(item.profile);
  }
  return { selected, freshCount, totalProfiles: all.length };
}
