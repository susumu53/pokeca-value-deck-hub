import { describe, expect, it } from 'vitest';
import {
  buildSlotDedupeKey,
  getIsoWeekNumber,
  resolveBeautyWeeklyType,
  resolvePokecaRotationType,
  resolveScheduledArticleType,
  resolveSlotForJstHour,
  resolveStrongestWeeklyType,
} from '@/blog/scheduleRouter';

describe('scheduleRouter', () => {
  it('resolves morning and evening slots from JST hour', () => {
    expect(resolveSlotForJstHour(4)).toBe('morning');
    expect(resolveSlotForJstHour(8)).toBe('morning');
    expect(resolveSlotForJstHour(15)).toBe('morning');
    expect(resolveSlotForJstHour(16)).toBe('evening');
    expect(resolveSlotForJstHour(20)).toBe('evening');
    expect(resolveSlotForJstHour(0)).toBe('evening');
    expect(resolveSlotForJstHour(3)).toBe('evening');
  });

  it('routes Mon-Sun morning slot to 1x spotlight, 1x strongest weekly, 1x beauty weekly, ranking, guide, news, and wrapup', () => {
    // 2026-12-21 is Monday (ISO week 52 -> 52 % 4 === 0)
    expect(resolveScheduledArticleType('2026-12-21', 'morning')).toBe('anime-work-spotlight');
    expect(resolveScheduledArticleType('2026-12-22', 'morning')).toBe('anime-composite-ranking');
    expect(resolveScheduledArticleType('2026-12-23', 'morning')).toBe('anime-strongest-ranking');
    expect(resolveScheduledArticleType('2026-12-24', 'morning')).toBe('anime-vod-broadcast-guide');
    expect(resolveScheduledArticleType('2026-12-25', 'morning')).toBe('anime-beauty-ranking');
    expect(resolveScheduledArticleType('2026-12-26', 'morning')).toBe('anime-morning-digest');
    expect(resolveScheduledArticleType('2026-12-27', 'morning')).toBe('weekly-anime-game-wrapup');

    const strongestAcrossWeeks = new Set([
      resolveStrongestWeeklyType('2026-12-09'), // W50 -> matchup
      resolveStrongestWeeklyType('2026-12-16'), // W51 -> character
      resolveStrongestWeeklyType('2026-12-23'), // W52 -> ranking
    ]);
    expect(strongestAcrossWeeks).toEqual(
      new Set(['anime-strongest-character', 'anime-strongest-ranking', 'anime-strongest-matchup']),
    );

    const beautyAcrossWeeks = new Set([
      resolveBeautyWeeklyType('2026-12-18'), // W51 -> character
      resolveBeautyWeeklyType('2026-12-25'), // W52 -> ranking
    ]);
    expect(beautyAcrossWeeks).toEqual(
      new Set(['anime-beauty-character', 'anime-beauty-ranking']),
    );
  });

  it('routes Mon-Sun evening slot to 5 streamer-driven games and 2 curated pokemon slots', () => {
    expect(resolveScheduledArticleType('2026-12-21', 'evening')).toBe('game-streamer-popular');
    expect(resolveScheduledArticleType('2026-12-22', 'evening')).toBe('game-hidden-gems-and-sales');
    expect(resolveScheduledArticleType('2026-12-23', 'evening')).toBe('game-pokeca-market');
    expect(resolveScheduledArticleType('2026-12-24', 'evening')).toBe('game-want-to-play-radar');
    expect(resolveScheduledArticleType('2026-12-25', 'evening')).toBe('game-streamer-buzz-digest');
    expect(resolveScheduledArticleType('2026-12-26', 'evening')).toBe('game-streamer-popular');
    expect(resolveScheduledArticleType('2026-12-27', 'evening')).toBe('game-pokeca-deck');
  });

  it('rotates integrated pokeca wrapper types deterministically by ISO week', () => {
    const marketTypes = new Set([
      resolvePokecaRotationType('game-pokeca-market', '2026-12-09'),
      resolvePokecaRotationType('game-pokeca-market', '2026-12-16'),
      resolvePokecaRotationType('game-pokeca-market', '2026-12-23'),
    ]);
    expect(marketTypes).toEqual(
      new Set(['high-value-ranking', 'catalyst-watchlist', 'intel-digest']),
    );

    const deckTypes = new Set([
      resolvePokecaRotationType('game-pokeca-deck', '2026-12-06'),
      resolvePokecaRotationType('game-pokeca-deck', '2026-12-13'),
      resolvePokecaRotationType('game-pokeca-deck', '2026-12-20'),
    ]);
    expect(deckTypes).toEqual(new Set(['deck-guide', 'deck-cost-analysis', 'card-valuation']));

    const spotlightTypes = new Set([
      resolvePokecaRotationType('game-pokeca-spotlight', '2026-12-06'),
      resolvePokecaRotationType('game-pokeca-spotlight', '2026-12-13'),
      resolvePokecaRotationType('game-pokeca-spotlight', '2026-12-20'),
    ]);
    expect(spotlightTypes).toEqual(
      new Set(['card-valuation', 'asset-history', 'high-value-report']),
    );

    expect(getIsoWeekNumber('2026-12-24')).toBe(52);
  });

  it('builds unique slot-scoped dedupe keys', () => {
    expect(buildSlotDedupeKey('2026-12-24', 'morning', 'anime-vod-broadcast-guide')).toBe(
      '2026-12-24:morning:anime-vod-broadcast-guide',
    );
    expect(buildSlotDedupeKey('2026-12-24', 'evening', 'card-valuation', 'sv8a-217')).toBe(
      '2026-12-24:evening:card-valuation:sv8a-217',
    );
  });
});
