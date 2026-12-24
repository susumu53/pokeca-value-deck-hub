export function normalizeSteamPriceYen(rawPrice) {
  const num = Number(rawPrice);
  if (!Number.isFinite(num) || num <= 0) return 0;
  return Math.round(num / 100);
}

function buildSteamStoreUrl(appId) {
  return `https://store.steampowered.com/app/${encodeURIComponent(String(appId))}/?l=japanese`;
}

function mapFeaturedItems(rawItems, category, limit = 15) {
  const seen = new Set();
  const result = [];
  for (const item of Array.isArray(rawItems) ? rawItems : []) {
    const appId = Number(item?.id);
    const name = typeof item?.name === 'string' ? item.name.trim() : '';
    if (!Number.isFinite(appId) || appId <= 0 || !name || seen.has(appId)) continue;
    seen.add(appId);
    const originalPriceYen = normalizeSteamPriceYen(item.original_price);
    const finalPriceYen = normalizeSteamPriceYen(item.final_price);
    const discountPercent = Math.max(0, Math.min(100, Number(item.discount_percent) || 0));
    result.push({
      appId,
      name,
      originalPriceYen,
      finalPriceYen,
      discountPercent,
      isFree: finalPriceYen === 0 && originalPriceYen === 0,
      storeUrl: buildSteamStoreUrl(appId),
      ...(typeof item.small_capsule_image === 'string' && /^https:\/\//i.test(item.small_capsule_image)
        ? { smallCapsuleImage: item.small_capsule_image }
        : {}),
      ...(typeof item.large_capsule_image === 'string' && /^https:\/\//i.test(item.large_capsule_image)
        ? { largeCapsuleImage: item.large_capsule_image }
        : {}),
      category,
    });
  }
  if (category === 'specials') {
    result.sort((a, b) => b.discountPercent - a.discountPercent || b.originalPriceYen - a.originalPriceYen);
  }
  return result.slice(0, limit);
}

export function parseSteamFeaturedCategories(payload) {
  return {
    specials: mapFeaturedItems(payload?.specials?.items, 'specials', 15),
    topSellers: mapFeaturedItems(payload?.top_sellers?.items, 'top_sellers', 15),
    newReleases: mapFeaturedItems(payload?.new_releases?.items, 'new_releases', 15),
    comingSoon: mapFeaturedItems(payload?.coming_soon?.items, 'coming_soon', 15),
  };
}

export function parseSteamMostPlayed(payload, limit = 30) {
  const ranks = Array.isArray(payload?.response?.ranks) ? payload.response.ranks : [];
  return ranks
    .filter((r) => r && Number(r.appid) > 0)
    .slice(0, limit)
    .map((r) => ({
      rank: Number(r.rank) || 0,
      appId: Number(r.appid),
      lastWeekRank: typeof r.last_week_rank === 'number' && r.last_week_rank > 0 ? r.last_week_rank : null,
      peakInGame: Number(r.peak_in_game) || 0,
    }));
}

/**
 * Parses clean JSON from https://store.steampowered.com/appreviewhistogram/{appid}?l=japanese
 * (Avoids appreviews?json=1 which returned HTML in live checks.)
 */
export function parseSteamReviewHistogram(payload) {
  const rollups = Array.isArray(payload?.results?.rollups) ? payload.results.rollups : [];
  if (rollups.length === 0) return null;

  let totalUp = 0;
  let totalDown = 0;
  for (const r of rollups) {
    totalUp += Math.max(0, Number(r.recommendations_up) || 0);
    totalDown += Math.max(0, Number(r.recommendations_down) || 0);
  }
  const totalReviews = totalUp + totalDown;
  if (totalReviews === 0) return null;

  const recentSlice = rollups.slice(-3);
  let recentUp = 0;
  let recentDown = 0;
  for (const r of recentSlice) {
    recentUp += Math.max(0, Number(r.recommendations_up) || 0);
    recentDown += Math.max(0, Number(r.recommendations_down) || 0);
  }
  const recentTotal = recentUp + recentDown;

  return {
    totalUp,
    totalDown,
    totalReviews,
    positiveRatioPct: Math.round((totalUp / totalReviews) * 1000) / 10,
    recentUp,
    recentDown,
    recentPositiveRatioPct:
      recentTotal > 0 ? Math.round((recentUp / recentTotal) * 1000) / 10 : null,
  };
}

export function parseSteamAppDetail(appId, rawPayload, currentPlayers = null, reviews = null) {
  const entry = rawPayload?.[String(appId)];
  if (!entry?.success || !entry.data || typeof entry.data.name !== 'string') {
    return null;
  }
  const data = entry.data;
  const priceOverview = data.price_overview;
  const priceYen = priceOverview ? normalizeSteamPriceYen(priceOverview.final) : 0;
  const discountPercent = priceOverview
    ? Math.max(0, Math.min(100, Number(priceOverview.discount_percent) || 0))
    : 0;
  const hasDemo = Array.isArray(data.demos) && data.demos.length > 0;
  const genres = Array.isArray(data.genres)
    ? data.genres.map((g) => String(g.description ?? '').trim()).filter(Boolean)
    : [];
  const metacriticScore =
    typeof data.metacritic?.score === 'number' ? data.metacritic.score : null;
  const rawDesc = typeof data.short_description === 'string'
    ? data.short_description.replace(/<[^>]+>/g, '').trim()
    : '';
  const shortDescription = rawDesc.length > 140 ? `${rawDesc.slice(0, 139)}…` : rawDesc;

  return {
    appId: Number(appId),
    name: data.name.trim(),
    releaseDate: String(data.release_date?.date ?? '').trim(),
    comingSoon: Boolean(data.release_date?.coming_soon),
    isFree: Boolean(data.is_free),
    priceYen,
    discountPercent,
    hasDemo,
    genres,
    metacriticScore,
    shortDescription,
    currentPlayers: typeof currentPlayers === 'number' && currentPlayers >= 0 ? currentPlayers : null,
    reviews: reviews ?? null,
    ...(typeof data.header_image === 'string' && /^https:\/\//i.test(data.header_image)
      ? { headerImage: data.header_image }
      : {}),
    storeUrl: buildSteamStoreUrl(appId),
  };
}
