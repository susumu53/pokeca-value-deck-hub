import { decodeXmlText } from './feedParserCore.mjs';
import { purgeExpiredYoutubeCache } from './animeSyncCore.mjs';

function computeMedian(values) {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  if (sorted.length % 2 === 1) return sorted[mid];
  return Math.round((sorted[mid - 1] + sorted[mid]) / 2);
}

/**
 * Aggregates Twitch Helix streams anonymously at game granularity.
 * Individual streamer identities/logins are NEVER persisted (24h retention safeguard).
 */
export function aggregateTwitchStreamsAnonymously(
  rawStreams,
  prevContinuityHistory = {},
  dateJst = new Date().toISOString().slice(0, 10),
  limit = 25,
) {
  const byGame = new Map();
  for (const stream of Array.isArray(rawStreams) ? rawStreams : []) {
    if (!stream || !stream.game_id || !stream.game_name) continue;
    const gameId = String(stream.game_id);
    const viewers = Math.max(0, Number(stream.viewer_count) || 0);
    if (!byGame.has(gameId)) {
      byGame.set(gameId, {
        gameId,
        gameName: String(stream.game_name).trim(),
        viewerCounts: [],
      });
    }
    byGame.get(gameId).viewerCounts.push(viewers);
  }

  const cutoffDate = new Date(Date.parse(`${dateJst}T00:00:00Z`) - 6 * 86400000)
    .toISOString()
    .slice(0, 10);

  const nextContinuityHistory = {};
  for (const [gameId, dates] of Object.entries(prevContinuityHistory || {})) {
    const kept = Array.isArray(dates)
      ? Array.from(new Set(dates.filter((d) => typeof d === 'string' && d >= cutoffDate)))
      : [];
    if (kept.length > 0) nextContinuityHistory[gameId] = kept;
  }

  const topGames = Array.from(byGame.values()).map((entry) => {
    const totalViewers = entry.viewerCounts.reduce((acc, v) => acc + v, 0);
    const maxSingle = Math.max(...entry.viewerCounts);
    const medianViewers = computeMedian(entry.viewerCounts);
    const existingDates = new Set(nextContinuityHistory[entry.gameId] ?? []);
    existingDates.add(dateJst);
    const updatedDates = Array.from(existingDates).sort();
    nextContinuityHistory[entry.gameId] = updatedDates;

    return {
      gameId: entry.gameId,
      gameName: entry.gameName,
      channelCount: entry.viewerCounts.length,
      totalViewers,
      medianViewers,
      maxSingleChannelShare:
        totalViewers > 0 ? Math.round((maxSingle / totalViewers) * 1000) / 1000 : 1,
      continuityDays7d: updatedDates.length,
    };
  });

  topGames.sort(
    (a, b) =>
      b.channelCount * 200 + b.medianViewers * 2 - (a.channelCount * 200 + a.medianViewers * 2),
  );

  return {
    topGames: topGames.slice(0, limit),
    gameContinuityHistory: nextContinuityHistory,
  };
}

export function sanitizeTwitchClips(rawClips, limit = 15) {
  if (!Array.isArray(rawClips)) return [];
  return rawClips
    .filter((c) => c && c.id && c.game_id && c.url)
    .map((c) => ({
      clipId: String(c.id),
      gameId: String(c.game_id),
      gameName: String(c.game_name ?? '').trim(),
      title: String(c.title ?? '').trim(),
      viewCount: Math.max(0, Number(c.view_count) || 0),
      url: String(c.url),
      embedUrl: String(c.embed_url ?? ''),
      createdAt: String(c.created_at ?? ''),
    }))
    .sort((a, b) => b.viewCount - a.viewCount)
    .slice(0, limit);
}

const NON_GAME_YT_PATTERN =
  /雑談|歌枠|歌ってみた|替え歌|クリスマス|誕生日|生誕|記念配信|告知|ASMR|お絵描き|同時視聴|振り返り|マシュマロ|朝活|晩酌|料理|実写|有馬記念|競馬|ボートレース|パチンコ|パチスロ|開封|福袋|総選挙|ラジオ/i;

export function isNonGameYoutubeEntry(title, url, matchedGame) {
  const safeUrl = String(url ?? '');
  const safeTitle = String(title ?? '');
  if (/\/shorts\//i.test(safeUrl) || /#shorts\b/i.test(safeTitle)) {
    return true;
  }
  if (!matchedGame && NON_GAME_YT_PATTERN.test(safeTitle)) {
    return true;
  }
  return false;
}

export function parseYoutubeChannelRssXml(xml, meta) {
  if (!xml || typeof xml !== 'string') return [];
  const entries = [];
  const blocks = xml.matchAll(/<entry\b[^>]*>([\s\S]*?)<\/entry>/gi);
  for (const match of blocks) {
    const block = match[1];
    const videoIdMatch = block.match(/<yt:videoId>([^<]+)<\/yt:videoId>/i);
    const titleMatch = block.match(/<title>([\s\S]*?)<\/title>/i);
    const publishedMatch = block.match(/<published>([^<]+)<\/published>/i);
    const linkMatch = block.match(/<link\b[^>]*href=["']([^"']+)["']/i);
    const videoId = videoIdMatch ? videoIdMatch[1].trim() : '';
    const title = titleMatch ? decodeXmlText(titleMatch[1]).trim() : '';
    if (!videoId || !title) continue;
    const url = linkMatch?.[1]
      ? decodeXmlText(linkMatch[1]).trim()
      : `https://www.youtube.com/watch?v=${encodeURIComponent(videoId)}`;
    if (/\/shorts\//i.test(url) || /#shorts\b/i.test(title)) continue;
    entries.push({
      videoId,
      channelId: meta.channelId,
      channelName: meta.displayName,
      title,
      publishedAt: publishedMatch ? publishedMatch[1].trim() : meta.fetchedAt,
      fetchedAt: meta.fetchedAt,
      url,
      concurrentViewers: null,
      viewCount: null,
      matchedGame: null,
    });
  }
  return entries.slice(0, meta.maxItems ?? 5);
}

export function purgeExpiredYoutubeStreamerItems(items, nowMs = Date.now(), maxAgeDays = 30) {
  return purgeExpiredYoutubeCache(items, nowMs, maxAgeDays);
}
