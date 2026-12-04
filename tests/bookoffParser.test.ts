import { describe, expect, it } from 'vitest';
import {
  matchBookoffItemForCard,
  parseBookoffCode,
  parseBookoffTcgHtml,
} from '@/lib/bookoffParser';
import { mergePhysicalCardWithSnapshot } from '@/lib/marketSync';
import { PHYSICAL_CARDS } from '@/data/physicalCards';

describe('bookoffParser', () => {
  it('parses cardNumber, setCode, and setName from BOOKOFF code string', () => {
    const parsed = parseBookoffCode('[247/193]M2a ハイクラスパック「MEGAドリームex」');
    expect(parsed.cardNumber).toBe('247/193');
    expect(parsed.setCode).toBe('M2a');
    expect(parsed.setName).toBe('ハイクラスパック「MEGAドリームex」');
  });

  it('extracts only Pokemon TCG items from #section-genre list and ignores bo-pickup-lists and other TCGs', () => {
    const html = `
      <div>更新日：2026年12月02日</div>
      <a href="/selllist/tcg/index_18.html#section-genre">18</a>
      <div class="bo-pickup-lists">
        <dl class="bo-pickup-item">
          <dt class="bo-pickup-item__title">
            <span class="bo-pickup-genre">ポケモンカードゲーム</span>
            <em class="bo-pickup-title">重複ピックアップ</em>
            <span class="bo-pickup-author">SAR／[001/001]XX</span>
          </dt>
          <dd class="bo-pickup-item__price"><span>買取価格</span> ¥99999</dd>
        </dl>
      </div>
      <section id="section-genre">
        <ul class="bo-purchase-list">
          <li class="bo-purchase-list__item">
            <p class="bo-purchase-list__genre"><span>ポケモンカードゲーム</span></p>
            <p class="bo-purchase-list__title">リーリエの決心</p>
            <p class="bo-purchase-list__info02"><span>SAR</span>
            <p class="bo-purchase-list__code"><span>カードナンバー</span> : <span>[091/063]M1L 拡張パック「メガブレイブ」</span></p>
            <p class="bo-purchase-list__purchase-price"><span>買取価格</span>¥8,000</p>
          </li>
          <li class="bo-purchase-list__item">
            <p class="bo-purchase-list__genre"><span>ポケモンカードゲーム</span></p>
            <p class="bo-purchase-list__title">イーブイ[ﾏｽﾀｰﾎﾞｰﾙ]</p>
            <p class="bo-purchase-list__info02"><span>-</span>
            <p class="bo-purchase-list__code"><span>カードナンバー</span> : <span>[125/187]SV8a ハイクラスパック「テラスタルフェスex」</span></p>
            <p class="bo-purchase-list__purchase-price"><span>買取価格</span>¥850</p>
          </li>
          <li class="bo-purchase-list__item">
            <p class="bo-purchase-list__genre"><span>遊戯王</span></p>
            <p class="bo-purchase-list__title">青眼の白龍</p>
            <p class="bo-purchase-list__info02"><span>UR</span>
            <p class="bo-purchase-list__code"><span>カードナンバー</span> : <span>[001/050]YGO</span></p>
            <p class="bo-purchase-list__purchase-price"><span>買取価格</span>¥5000</p>
          </li>
        </ul>
      </section>
    `;

    const result = parseBookoffTcgHtml(html);
    expect(result.updatedDate).toBe('2026-12-02');
    expect(result.maxPage).toBe(18);
    expect(result.items).toHaveLength(2);
    expect(result.items[0]).toEqual({
      title: 'リーリエの決心',
      rarity: 'SAR',
      cardNumber: '091/063',
      setCode: 'M1L',
      setName: '拡張パック「メガブレイブ」',
      rawCode: '[091/063]M1L 拡張パック「メガブレイブ」',
      buybackPrice: 8000,
    });
    expect(result.items[1].title).toBe('イーブイ[マスターボール]');
    expect(result.items[1].rarity).toBeNull();
    expect(result.items[1].buybackPrice).toBe(850);
  });

  it('requires card name match when logicalName is supplied and distinguishes MASTER_BALL', () => {
    const lillieCard = PHYSICAL_CARDS.find((c) => c.id === 'm1l-091-lillie-determination-sar')!;
    const poffinCard = PHYSICAL_CARDS.find((c) => c.id === 'sv6-130-poffin-ur')!;
    const gengarMasterBall = PHYSICAL_CARDS.find((c) => c.id === 'sv2a-094-gengar-masterball')!;

    const items = [
      {
        title: 'リーリエの決心',
        rarity: 'SAR',
        cardNumber: '091/063',
        setCode: 'M1L',
        setName: 'メガブレイブ',
        rawCode: '[091/063]M1L メガブレイブ',
        buybackPrice: 8000,
      },
      {
        title: 'ゼイユ',
        rarity: 'SAR',
        cardNumber: '130/101',
        setCode: 'SV6',
        setName: '変幻の仮面',
        rawCode: '[130/101]SV6 変幻の仮面',
        buybackPrice: 8500,
      },
      {
        title: 'ゲンガー',
        rarity: 'R',
        cardNumber: '094/165',
        setCode: 'SV2a',
        setName: 'ポケモンカード151',
        rawCode: '[094/165]SV2a ポケモンカード151',
        buybackPrice: 300,
      },
    ];

    expect(matchBookoffItemForCard(lillieCard, items, 'リーリエの決心')?.buybackPrice).toBe(8000);
    // Must not falsely assign ゼイユ to なかよしポフィン even if setCode/cardNumber collide
    expect(matchBookoffItemForCard(poffinCard, items, 'なかよしポフィン')).toBeNull();
    // Must not falsely assign non-MasterBall ゲンガー R to MASTER_BALL variant
    expect(matchBookoffItemForCard(gengarMasterBall, items, 'ゲンガー')).toBeNull();
  });

  it('injects real BOOKOFF buyback price into mergePhysicalCardWithSnapshot', () => {
    const lillieCard = PHYSICAL_CARDS.find((c) => c.id === 'm1l-091-lillie-determination-sar')!;
    const merged = mergePhysicalCardWithSnapshot(
      lillieCard,
      {
        sourceType: 'yahoo_api',
        shopMinPrice: 12001,
        shopMedianPrice: 13800,
        shopMaxPrice: 16000,
        stockCount: 4,
        shopName: 'テスト店',
        evidenceUrl: 'https://shopping.yahoo.co.jp/example',
        thumbnailUrl: 'https://item-shopping.c.yimg.jp/i/n/example',
        fetchedAt: '2026-12-04T09:00:00Z',
      },
      {
        title: 'リーリエの決心',
        rarity: 'SAR',
        cardNumber: '091/063',
        setCode: 'M1L',
        setName: 'メガブレイブ',
        rawCode: '[091/063]M1L メガブレイブ',
        buybackPrice: 8000,
      },
    );

    expect(merged.ungraded.buybackMaxPrice).toBe(8000);
    expect(merged.marketEvidence?.buybackSource).toBe('BOOKOFF公式高価買取リスト');
  });
});
