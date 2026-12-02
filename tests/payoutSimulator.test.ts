import { describe, expect, it } from 'vitest';
import { simulatePayouts } from '@/lib/payoutSimulator';

describe('simulatePayouts', () => {
  it('computes net payouts for 6 marketplaces and shows > 5,000 JPY spread on a 100,000 JPY card', () => {
    const result = simulatePayouts(100000, 80000);

    expect(result.platforms).toHaveLength(6);

    const yahooFlea = result.platforms.find((p) => p.id === 'yahoo-fleamarket')!;
    const mercari = result.platforms.find((p) => p.id === 'mercari')!;
    const magi = result.platforms.find((p) => p.id === 'magi')!;

    expect(yahooFlea.feeRatePct).toBe(5);
    expect(mercari.feeRatePct).toBe(10);
    expect(magi.feeRatePct).toBe(7);

    // Yahoo!フリマ (5% + 210円送料) = 94,790円, メルカリ (10% + 210円送料 + 200円振込) = 89,590円
    expect(yahooFlea.netPayout - mercari.netPayout).toBeGreaterThanOrEqual(5000);
    expect(result.bestFleaPlatform.id).toBe('yahoo-fleamarket');
    expect(result.spreadBetweenBestAndWorstFlea).toBeGreaterThanOrEqual(5000);
    expect(result.differenceVsBuyback).toBe(result.bestFleaPlatform.netPayout - 80000);
  });

  it('recommends buyback when buybackMaxPrice exceeds or nearly matches best flea payout', () => {
    const result = simulatePayouts(1000, 950);
    expect(result.recommendationType).toBe('buyback');
  });

  it('clamps invalid negative prices safely to zero', () => {
    const result = simulatePayouts(-5000, -100);
    expect(result.salePrice).toBe(0);
    expect(result.buybackMaxPrice).toBe(0);
    expect(result.bestFleaPlatform.netPayout).toBe(0);
  });
});
