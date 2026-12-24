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
    headers = {},
    timeoutMs = 15000,
    maxRetries = 2,
    baseDelayMs = 800,
  } = {},
) {
  let attempt = 0;
  while (true) {
    const res = await fetchImpl(url, {
      headers: {
        'User-Agent': ANIME_BOT_USER_AGENT,
        ...headers,
      },
      signal: AbortSignal.timeout(timeoutMs),
    });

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

export function extractAnimeTitleFromVideoTitle(videoTitle) {
  if (typeof videoTitle !== 'string') return undefined;
  const normalized = videoTitle.normalize('NFKC');
  const ignorePattern = /^(公式|公式アニメ|PV|CM|予告|本予告|特報|TVアニメ|劇場版|アニメ|第\d+話|ノンクレジット)/i;

  // Prefer 『...』 first (studio convention for anime titles), then 「...」
  const bracketPatterns = [/『([^』]{2,30})』/g, /「([^」]{2,30})」/g];
  for (const pat of bracketPatterns) {
    for (const match of normalized.matchAll(pat)) {
      const candidate = match[1].trim();
      if (candidate.length < 2 || candidate.length > 28) continue;
      if (ignorePattern.test(candidate)) continue;
      // Skip dialogue lines containing sentence punctuation
      if (/[。、!?！？…]{2,}/.test(candidate) || /[。…]/.test(candidate)) continue;
      return candidate;
    }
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
    if (/ライブ配信|生配信|生放送/.test(title)) continue;
    const channelTitle = authorMatch
      ? decodeBasicXmlEntities(authorMatch[1].trim())
      : defaultChannel;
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
