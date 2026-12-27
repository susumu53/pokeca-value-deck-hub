import { extractAnimeTitleFromVideoTitle } from '@/lib/animeSync';
import { AnimeGameFeedItem, YoutubePvCacheEntry } from '@/types/animeGame';

export interface ClusteredAnimeNewsTopic {
  topicKey: string;
  searchKeyword: string;
  representativeHeadline: string;
  factualHeadlines: string[];
  coverageCount: number;
  latestPublishedAt: string;
  categoryBadge: string;
}

const JUNK_NEWS_PATTERN =
  /4チャンネル|無料で放送中の番組|見放題\s*[-|｜]\s*ABEMA|-\s*TVer$|配信中.*見放題|番組表$|見逃し配信まとめ|特集ページ/i;

const OUTLET_SUFFIX_PATTERN =
  /\s*[-–—|｜]\s*(?:Yahoo!ニュース|アニメ！アニメ！|ナタリー|コミックナタリー|オリコンニュース|ORICON NEWS|クランクイン！|4Gamer\.net|KAI-YOU(?:\.net)?|ファミ通(?:\.com)?|PASH! PLUS|ENCOUNT|マイナビニュース|ライブドアニュース|WEBザテレビジョン|アニメハック|au Webポータル|MANTANWEB|ITmedia|映画\.com|電撃オンライン|Game\*Spark|IGN Japan|シネマトゥデイ|モデルプレス|ABEMA TIMES|Real Sound|マグミクス|アニメイトタイムズ|ねとらぼ)\s*$/i;

const GENERIC_NEWS_STOP_WORDS = new Set([
  'アニメ',
  '新作',
  '完全新作',
  '放送',
  '放送開始',
  '放送決定',
  '決定',
  '公開',
  '無料',
  '映画',
  'テレビ',
  'TVアニメ',
  '発表',
  '最新',
  '2026',
  '2027',
  '2026年',
  '2027年',
  '来年',
  '今年',
  'スタート',
  '記念',
  'シリーズ',
  'エピソード',
  'ニュース',
  '情報',
  '情報解禁',
  'スピンオフ',
  'キャンペーン',
  'プレゼント',
  'その後',
  'その先',
  '追加',
  '出演',
  '第1話',
  '第2話',
  '第3話',
  '期間限定',
]);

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

const PV_NOISE_PATTERN =
  /Blu-ray\s*&\s*DVD\s*発売中\s*CM|発売中\s*CM|発売告知|ASMR版|名場面集|イッキ見|ダイジェスト|#shorts|オーディオコメンタリー/i;

function hasJapaneseText(text: string): boolean {
  return /[\u3040-\u30ff\u3400-\u9fff]/.test(text);
}

export function cleanAnimeNewsHeadline(rawTitle: string): string {
  let clean = String(rawTitle ?? '')
    .replace(/\s+/g, ' ')
    .replace(/\s*[（(]\s*\d{4}年\d{1,2}月\d{1,2}日掲載\s*[)）]/g, '')
    .replace(/\s*[（(]\s*(?:クランクイン！|MANTANWEB|オリコン|ナタリー|ENCOUNT|ファミ通)\s*[)）]/g, '')
    .replace(/\s*-\s*アニメ\s*-\s*ニュース\s*-/g, ' - ')
    .trim();

  // Strip outlet suffix up to twice (e.g., "... - クランクイン！ - Yahoo!ニュース")
  for (let i = 0; i < 2; i += 1) {
    const next = clean.replace(OUTLET_SUFFIX_PATTERN, '').trim();
    if (next === clean) break;
    clean = next;
  }
  // Remove leading/trailing dangling punctuation
  clean = clean.replace(/^[\s\-–—]+|[\s\-–—]+$/g, '').trim();
  return clean;
}

function normalizeToken(raw: string): string {
  return raw
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[\s\u3000【】\[\]「」『』()（）!！?？.,。、・:：|｜\-ー_~〜～]/g, '')
    .trim();
}

function extractQuotedEntities(headline: string): string[] {
  const entities: string[] = [];
  for (const match of headline.matchAll(/[『「]([^』」]{2,32})[』」]/g)) {
    const candidate = match[1].trim();
    const norm = normalizeToken(candidate);
    if (norm.length < 3) continue;
    if (GENERIC_NEWS_STOP_WORDS.has(candidate) || GENERIC_NEWS_STOP_WORDS.has(norm)) continue;
    if (/^(?:その後|その先|第\d+話|期間限定)/.test(candidate)) continue;
    entities.push(candidate);
  }
  return entities;
}

function extractSignificantTokens(headline: string): string[] {
  const tokens = new Set<string>();
  const matches = headline.match(/[A-Za-z0-9]{3,}|[\u30a0-\u30ffー]{3,}|[\u4e00-\u9fff]{3,}/g) ?? [];
  for (const m of matches) {
    const norm = normalizeToken(m);
    if (norm.length < 3) continue;
    if (GENERIC_NEWS_STOP_WORDS.has(m) || GENERIC_NEWS_STOP_WORDS.has(norm)) continue;
    tokens.add(norm);
  }
  // Common Japanese franchise stems in headlines (e.g., "超かぐやメシ" / "超かぐや姫" -> "超かぐや")
  for (const q of extractQuotedEntities(headline)) {
    const nq = normalizeToken(q);
    if (nq.length >= 4) {
      tokens.add(nq);
      if (/^[\u3040-\u30ff\u4e00-\u9fff]{4,}/.test(nq)) {
        tokens.add(nq.slice(0, 4));
      }
    }
  }
  if (/ガンダム/.test(headline)) tokens.add('ガンダム');
  if (/ワンピース|one\s*piece/i.test(headline)) tokens.add('ワンピース');
  if (/ポケモン/.test(headline)) tokens.add('ポケモン');
  return Array.from(tokens);
}

function classifyNewsBadge(text: string): string {
  if (/アニメ化決定|完全新作|制作決定|新シリーズ|第\d+期|続編決定/.test(text)) {
    return '新作・制作決定';
  }
  if (/放送開始|放送決定|来年\d+月|2027年\d*月/.test(text)) {
    return '放送・公開速報';
  }
  if (/PV|映像公開|予告|ED映像|OP映像/.test(text)) {
    return '新映像解禁';
  }
  if (/キャスト|声優|主題歌|ライブ|イベント/.test(text)) {
    return 'キャスト・イベント';
  }
  return '話題トピック';
}

export function extractBaseSeriesTitle(rawTitle: string): string {
  let clean = String(rawTitle ?? '')
    .normalize('NFKC')
    .replace(/\s+/g, ' ')
    .trim();
  clean = clean
    .replace(/\s*[~〜～][^~〜～]{8,}[~〜～]\s*(?:第[一二三四五]幕|\d+(?:st|nd|rd|th)\s*(?:season|シーズン)|season\s*\d+|第\s*\d+\s*期|\d+\s*期)?$/i, '')
    .replace(/\s*MERCHANT MEETS THE WISE WOLF(?:\s*(?:第?\s*\d+\s*期|season\s*\d+|\d+(?:st|nd|rd|th)\s*season|II|Ⅱ))?$/i, '')
    .replace(/\s*三魔対争.*$/i, '')
    .replace(/\s*最終.*編$/i, '')
    .replace(/\s*(?:第\s*\d+\s*期(?:\s*第\s*\d+\s*クール)?|\d+(?:st|nd|rd|th)\s*(?:season|シーズン)|season\s*\d+|第[一二三四五]幕|\d+\s*期(?:\s*第\s*\d+\s*クール)?|part\s*\d+|続編|\b(?:II|III|IV)\b|[ⅡⅢⅣ])$/i, '')
    .replace(/\s*-[A-Za-z]+-\s*$/, '')
    .replace(/^[#＃]+/, '')
    .trim();
  return clean || String(rawTitle ?? '').replace(/^[#＃]+/, '').trim();
}

function cleanPickedNewsKeyword(raw: string): string {
  let kw = raw
    .normalize('NFKC')
    .replace(/^[#＃]+/, '')
    .replace(/\s*(?:第\s*\d+\s*期|\d+(?:st|nd|rd|th)\s*(?:season|シーズン)|season\s*\d+)$/i, '')
    .trim();
  // Trim trailing long English subtitle after a Japanese series name (e.g., "一騎当千 Archetype Advent" -> "一騎当千")
  if (/^[\u3040-\u30ff\u3400-\u9fff]{2,}\s+[A-Za-z][A-Za-z\s:'-]{6,}$/.test(kw)) {
    kw = kw.split(/\s+/)[0].trim();
  }
  return kw;
}

export function pickSearchKeyword(headlines: string[]): string {
  const scores = new Map<string, number>();
  const addQuoteScore = (raw: string, baseScore: number) => {
    const isArc = /(?:編|章|回|話)$/.test(raw);
    const cleaned = cleanPickedNewsKeyword(raw);
    const isGeneric =
      GENERIC_FRANCHISE_KEYWORDS.has(raw) || GENERIC_FRANCHISE_KEYWORDS.has(cleaned);
    const weight = isArc ? Math.min(baseScore, 1) * 0.2 : isGeneric ? 0.5 : baseScore;
    scores.set(raw, (scores.get(raw) ?? 0) + weight);
  };
  for (const h of headlines) {
    // Prefer 『...』 titles strongly over 「...」 quotes (which are often arcs like 「董卓編」)
    for (const m of h.matchAll(/『([^』]{2,32})』/g)) {
      const raw = m[1].trim();
      if (GENERIC_NEWS_STOP_WORDS.has(raw) || /^(?:その後|その先|第\d+話|期間限定)/.test(raw)) continue;
      addQuoteScore(raw, 5);
    }
    for (const m of h.matchAll(/「([^」]{2,32})」/g)) {
      const raw = m[1].trim();
      if (GENERIC_NEWS_STOP_WORDS.has(raw) || /^(?:その後|その先|第\d+話|期間限定)/.test(raw)) continue;
      addQuoteScore(raw, 2);
    }
  }
  if (scores.size > 0) {
    const best = Array.from(scores.entries()).sort((a, b) => {
      if (b[1] !== a[1]) return b[1] - a[1];
      const na = normalizeToken(a[0]);
      const nb = normalizeToken(b[0]);
      if (na.includes(nb) || nb.includes(na)) return b[0].length - a[0].length;
      return a[0].length - b[0].length;
    })[0][0];
    const cleaned = cleanPickedNewsKeyword(best);
    if (cleaned.length >= 2) return cleaned;
  }
  const fallback = headlines[0] ?? '';
  return fallback.slice(0, 20).trim();
}

export function clusterAnimeNewsTopics(
  items: AnimeGameFeedItem[],
  maxTopics = 5,
): ClusteredAnimeNewsTopic[] {
  const cleanedItems = (Array.isArray(items) ? items : [])
    .filter((item) => {
      if (!item || typeof item.title !== 'string') return false;
      if (!hasJapaneseText(item.title)) return false;
      if (JUNK_NEWS_PATTERN.test(item.title)) return false;
      return true;
    })
    .map((item) => {
      const cleanHeadline = cleanAnimeNewsHeadline(item.title);
      return {
        cleanHeadline,
        publishedAt: String(item.publishedAt ?? ''),
        entities: extractQuotedEntities(cleanHeadline).map(normalizeToken),
        tokens: extractSignificantTokens(cleanHeadline),
      };
    })
    .filter((x) => x.cleanHeadline.length >= 10)
    .sort((a, b) => String(b.publishedAt).localeCompare(String(a.publishedAt)));

  interface Cluster {
    headlines: Array<{ text: string; publishedAt: string }>;
    entitySet: Set<string>;
    tokenSet: Set<string>;
  }

  const clusters: Cluster[] = [];

  for (const entry of cleanedItems) {
    let matchedCluster: Cluster | null = null;
    for (const cluster of clusters) {
      const entityHit = entry.entities.some(
        (e) =>
          e.length >= 3 &&
          Array.from(cluster.entitySet).some(
            (ce) => ce === e || (ce.length >= 4 && e.length >= 4 && (ce.includes(e) || e.includes(ce))),
          ),
      );
      let tokenOverlap = 0;
      let hasFranchiseStem = false;
      for (const tok of entry.tokens) {
        if (cluster.tokenSet.has(tok)) {
          tokenOverlap += 1;
          if (tok === 'ガンダム' || tok === 'ワンピース' || tok === 'ポケモン' || tok.length >= 4) {
            if (tok === 'ガンダム' || tok === 'ワンピース' || tok === 'ポケモン' || cluster.entitySet.has(tok)) {
              hasFranchiseStem = true;
            }
          }
        }
      }
      if (entityHit || tokenOverlap >= 2 || hasFranchiseStem) {
        matchedCluster = cluster;
        break;
      }
    }

    if (matchedCluster) {
      matchedCluster.headlines.push({ text: entry.cleanHeadline, publishedAt: entry.publishedAt });
      for (const e of entry.entities) matchedCluster.entitySet.add(e);
      for (const t of entry.tokens) matchedCluster.tokenSet.add(t);
    } else {
      clusters.push({
        headlines: [{ text: entry.cleanHeadline, publishedAt: entry.publishedAt }],
        entitySet: new Set(entry.entities),
        tokenSet: new Set(entry.tokens),
      });
    }
  }

  const nowMs = Date.now();
  const scored = clusters.map((cluster, idx) => {
    const uniqueAngles: string[] = [];
    const seenAngleNorm = new Set<string>();
    for (const h of cluster.headlines) {
      const norm = normalizeToken(h.text).slice(0, 18);
      if (seenAngleNorm.has(norm)) continue;
      seenAngleNorm.add(norm);
      uniqueAngles.push(h.text);
      if (uniqueAngles.length >= 4) break;
    }
    const latestPublishedAt = cluster.headlines
      .map((h) => h.publishedAt)
      .filter(Boolean)
      .sort()
      .reverse()[0] ?? '';
    const rep = uniqueAngles[0] ?? cluster.headlines[0].text;
    const joined = uniqueAngles.join(' ');
    const coverageCount = cluster.headlines.length;
    const hasHighImpact = /アニメ化決定|完全新作|制作決定|新シリーズ|放送開始|放送決定|第\d+期|劇場版|ライブ|PV|映像公開/.test(
      joined,
    );
    const ageHours = latestPublishedAt
      ? Math.max(0, (nowMs - Date.parse(latestPublishedAt)) / 3600000)
      : 72;
    const recencyBonus = Number.isFinite(ageHours) ? Math.max(0, 24 - ageHours * 0.5) : 0;
    const score = coverageCount * 35 + (hasHighImpact ? 25 : 0) + recencyBonus;
    const searchKeyword = pickSearchKeyword(uniqueAngles);
    const topicKey = normalizeToken(searchKeyword || rep).slice(0, 24) || `topic-${idx + 1}`;
    return {
      score,
      topic: {
        topicKey,
        searchKeyword,
        representativeHeadline: rep,
        factualHeadlines: uniqueAngles,
        coverageCount,
        latestPublishedAt,
        categoryBadge: classifyNewsBadge(joined),
      } satisfies ClusteredAnimeNewsTopic,
    };
  });

  return scored
    .sort((a, b) => b.score - a.score)
    .slice(0, maxTopics)
    .map((s) => s.topic);
}

function normalizeWorkKeyForPvDedup(entry: YoutubePvCacheEntry): string {
  const raw =
    entry.matchedTitle?.trim() ||
    extractAnimeTitleFromVideoTitle(entry.title) ||
    entry.title;
  return normalizeToken(
    raw
      .replace(/(?:第\s*\d+\s*期|season\s*\d+|\d+期|part\s*\d+|第二期|第三期|劇場版)/gi, ''),
  );
}

export function pickDistinctRecentOfficialPvs(
  entries: YoutubePvCacheEntry[],
  maxCount = 5,
): YoutubePvCacheEntry[] {
  const valid = (Array.isArray(entries) ? entries : [])
    .filter(
      (e) =>
        e &&
        typeof e.videoId === 'string' &&
        /^[A-Za-z0-9_-]{11}$/.test(e.videoId) &&
        e.oembedVerified !== false,
    )
    .sort((a, b) => String(b.publishedAt ?? '').localeCompare(String(a.publishedAt ?? '')));

  const clean = valid.filter((e) => !PV_NOISE_PATTERN.test(e.title));
  const pool = clean.length >= 2 ? clean : valid;

  const picked: YoutubePvCacheEntry[] = [];
  const seenKeys = new Set<string>();
  const seenIds = new Set<string>();

  for (const entry of pool) {
    if (seenIds.has(entry.videoId)) continue;
    const workKey = normalizeWorkKeyForPvDedup(entry);
    if (workKey && seenKeys.has(workKey)) continue;
    seenIds.add(entry.videoId);
    if (workKey) seenKeys.add(workKey);
    picked.push(entry);
    if (picked.length >= maxCount) break;
  }

  return picked;
}
