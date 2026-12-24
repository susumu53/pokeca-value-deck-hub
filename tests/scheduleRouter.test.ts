import { describe, expect, it } from 'vitest';
import {
  buildSlotDedupeKey,
  getIsoWeekNumber,
  resolvePokecaRotationType,
  resolveScheduledArticleType,
  resolveSlotForJstHour,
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

  it('routes Mon-Sun morning slot to anime and cross-topic articles', () => {
    // 2026-12-21 is Monday
    expect(resolveScheduledArticleType('2026-12-21', 'morning')).toBe('anime-morning-digest');
    expect(resolveScheduledArticleType('2026-12-22', 'morning')).toBe('anime-composite-ranking');
    expect(resolveScheduledArticleType('2026-12-23', 'morning')).toBe('anime-morning-digest');
    expect(resolveScheduledArticleType('2026-12-24', 'morning')).toBe('anime-vod-broadcast-guide');
    expect(resolveScheduledArticleType('2026-12-25', 'morning')).toBe('upcoming-anime-watchlist');
    expect(resolveScheduledArticleType('2026-12-26', 'morning')).toBe('anime-niconico-netflix-trend');
    expect(resolveScheduledArticleType('2026-12-27', 'morning')).toBe('weekly-anime-game-wrapup');
  });

  it('routes Mon-Sun evening slot to streamer-driven games and integrated pokeca slots', () => {
    expect(resolveScheduledArticleType('2026-12-21', 'evening')).toBe('game-streamer-popular');
    expect(resolveScheduledArticleType('2026-12-22', 'evening')).toBe('game-hidden-gems-and-sales');
    expect(resolveScheduledArticleType('2026-12-23', 'evening')).toBe('game-pokeca-market');
    expect(resolveScheduledArticleType('2026-12-24', 'evening')).toBe('game-want-to-play-radar');
    expect(resolveScheduledArticleType('2026-12-25', 'evening')).toBe('game-streamer-buzz-digest');
    expect(resolveScheduledArticleType('2026-12-26', 'evening')).toBe('game-pokeca-deck');
    expect(resolveScheduledArticleType('2026-12-27', 'evening')).toBe('game-pokeca-spotlight');
  });

  it('rotates integrated pokeca wrapper types deterministically by ISO week', () => {
    const marketTypes = new Set([
      resolvePokecaRotationType('game-pokeca-market', '2026-12-02'),
      resolvePokecaRotationType('game-pokeca-market', '2026-12-09'),
      resolvePokecaRotationType('game-pokeca-market', '2026-12-16'),
      resolvePokecaRotationType('game-pokeca-market', '2026-12-23'),
    ]);
    expect(marketTypes).toEqual(
      new Set(['high-value-ranking', 'catalyst-watchlist', 'grading-spread', 'spread-exit']),
    );

    const deckTypes = new Set([
      resolvePokecaRotationType('game-pokeca-deck', '2026-12-05'),
      resolvePokecaRotationType('game-pokeca-deck', '2026-12-12'),
      resolvePokecaRotationType('game-pokeca-deck', '2026-12-19'),
    ]);
    expect(deckTypes).toEqual(new Set(['deck-cost-analysis', 'deck-guide', 'intel-digest']));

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
