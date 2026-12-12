import { describe, expect, it } from 'vitest';
import {
  buildCardCrossCheckLinks,
  buildDeckCrossCheckLinks,
  ECOSYSTEM_SOURCES,
} from '@/data/referenceEcosystem';

describe('referenceEcosystem', () => {
  it('includes all required domestic and global TCG market & deck reference sources', () => {
    const names = ECOSYSTEM_SOURCES.map((s) => s.name);
    const expectedKeywords = [
      'TCGdex',
      'CardBase',
      'トレチャート',
      'pokeka.app',
      'FOLIVA',
      'TradeCard',
      'ポケカチャート',
      'Altema',
      'PriceCharting',
      'TCGplayer',
      'ポケカ飯',
      'ポケカブック',
      'カードラッシュメディア',
      'DMMマイカ',
      'ポケカ入賞デッキ',
      'ハシム',
      'ポケカジラ',
      'ポケカシナジーハブ',
      'arush.jp',
      'Limitless TCG',
      'ポケモンカードゲーム公式',
      'ポケカードラボ',
      '晴れる屋2',
      '4Gamer.net',
      'インサイド',
      'GAME Watch',
      'note',
      'PokéBeach',
    ];

    for (const kw of expectedKeywords) {
      expect(
        names.some((name) => name.includes(kw)),
        `Expected ECOSYSTEM_SOURCES to contain ${kw}`,
      ).toBe(true);
    }

    for (const src of ECOSYSTEM_SOURCES) {
      expect(src.url).toMatch(/^https:\/\//);
    }
  });

  it('builds valid HTTPS cross-check links for cards and decks', () => {
    const cardLinks = buildCardCrossCheckLinks('ブラッキーex', 'SV8a', '217/187');
    expect(cardLinks.length).toBeGreaterThanOrEqual(10);
    expect(cardLinks.some((l) => l.name === 'PriceCharting' && l.url.includes('217'))).toBe(true);
    expect(cardLinks.some((l) => l.name === 'TCGplayer')).toBe(true);
    for (const link of cardLinks) {
      expect(link.url).toMatch(/^https:\/\//);
    }

    const deckLinks = buildDeckCrossCheckLinks('ドラパルトex（カースドボム型）');
    expect(deckLinks.length).toBeGreaterThanOrEqual(8);
    expect(deckLinks.some((l) => l.name === 'Limitless TCG')).toBe(true);
    expect(deckLinks.some((l) => l.name === 'ポケカ飯')).toBe(true);
    for (const link of deckLinks) {
      expect(link.url).toMatch(/^https:\/\//);
    }
  });
});
