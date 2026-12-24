import { describe, expect, it } from 'vitest';
import {
  normalizeSteamPriceYen,
  parseSteamAppDetail,
  parseSteamFeaturedCategories,
  parseSteamMostPlayed,
  parseSteamReviewHistogram,
} from '@/lib/steamParser';

describe('steamParserCore', () => {
  it('converts Steam 1/100 JPY prices accurately and handles free titles', () => {
    expect(normalizeSteamPriceYen(979000)).toBe(9790);
    expect(normalizeSteamPriceYen(685300)).toBe(6853);
    expect(normalizeSteamPriceYen(0)).toBe(0);
    expect(normalizeSteamPriceYen(null)).toBe(0);
  });

  it('parses featuredcategories and deduplicates specials sorted by discount', () => {
    const parsed = parseSteamFeaturedCategories({
      specials: {
        items: [
          { id: 10, name: 'Small Sale', original_price: 200000, final_price: 160000, discount_percent: 20 },
          { id: 20, name: 'Big Sale', original_price: 500000, final_price: 150000, discount_percent: 70 },
          { id: 20, name: 'Big Sale Dup', original_price: 500000, final_price: 150000, discount_percent: 70 },
        ],
      },
      new_releases: {
        items: [
          { id: 30, name: 'Fresh Indie', original_price: 120000, final_price: 120000, discount_percent: 0 },
        ],
      },
      top_sellers: { items: [] },
      coming_soon: { items: [] },
    });

    expect(parsed.specials.map((s) => s.appId)).toEqual([20, 10]);
    expect(parsed.specials[0].originalPriceYen).toBe(5000);
    expect(parsed.specials[0].finalPriceYen).toBe(1500);
    expect(parsed.specials[0].storeUrl).toBe('https://store.steampowered.com/app/20/?l=japanese');
    expect(parsed.newReleases[0].name).toBe('Fresh Indie');
  });

  it('parses GetMostPlayedGames and appreviewhistogram JSON rollups', () => {
    const mostPlayed = parseSteamMostPlayed({
      response: {
        ranks: [
          { rank: 1, appid: 730, last_week_rank: 1, peak_in_game: 1311476 },
          { rank: 2, appid: 570, last_week_rank: 2, peak_in_game: 769977 },
        ],
      },
    });
    expect(mostPlayed).toHaveLength(2);
    expect(mostPlayed[0].appId).toBe(730);

    const reviews = parseSteamReviewHistogram({
      success: 1,
      results: {
        rollups: [
          { date: 1700000000, recommendations_up: 100, recommendations_down: 20 },
          { date: 1703000000, recommendations_up: 90, recommendations_down: 10 },
          { date: 1706000000, recommendations_up: 95, recommendations_down: 5 },
          { date: 1709000000, recommendations_up: 50, recommendations_down: 5 },
        ],
      },
    });
    expect(reviews?.totalUp).toBe(335);
    expect(reviews?.totalDown).toBe(40);
    expect(reviews?.totalReviews).toBe(375);
    expect(reviews?.positiveRatioPct).toBeCloseTo(89.3, 1);
    expect(reviews?.recentUp).toBe(235);

    const detail = parseSteamAppDetail(
      1030300,
      {
        '1030300': {
          success: true,
          data: {
            name: 'テスト新作',
            is_free: false,
            release_date: { date: '2026年12月20日', coming_soon: false },
            price_overview: { final: 298000, discount_percent: 10 },
            demos: [{ appid: 999999 }],
            genres: [{ description: 'アクション' }],
            metacritic: { score: 88 },
            short_description: '爽快なアクションゲーム。',
          },
        },
      },
      12345,
      reviews,
    );
    expect(detail?.hasDemo).toBe(true);
    expect(detail?.priceYen).toBe(2980);
    expect(detail?.currentPlayers).toBe(12345);
    expect(detail?.reviews?.positiveRatioPct).toBeCloseTo(89.3, 1);
  });
});
