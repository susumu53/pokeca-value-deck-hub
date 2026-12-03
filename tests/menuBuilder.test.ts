import { describe, expect, it } from 'vitest';
import {
  buildAffiliateSidebarWidgetHtml,
  buildBlogCustomCss,
  buildGlobalNavMenuHtml,
  buildMobileHeaderMenuHtml,
  extractLivedoorCategoryMap,
} from '@/blog/menuBuilder';

describe('menuBuilder', () => {
  it('extracts category names and archive URLs from Livedoor blog HTML', () => {
    const sampleHtml = `
      <div id="plugin-categorize-452327">
        <a href="https://pokmon.doorblog.jp/archives/cat_281281.html">市況レポート (1)</a>
        <a href="https://pokmon.doorblog.jp/archives/cat_281999.html">高額ランキング (4)</a>
      </div>
    `;
    const map = extractLivedoorCategoryMap(sampleHtml);
    expect(map['市況レポート']).toBe('https://pokmon.doorblog.jp/archives/cat_281281.html');
    expect(map['高額ランキング']).toBe('https://pokmon.doorblog.jp/archives/cat_281999.html');
  });

  it('ignores links inside #pokeca-global-nav and mobile nav when extracting categories', () => {
    const sampleHtml = `
      <nav id="pokeca-global-nav" class="pk-gnav-container" aria-label="メインメニュー">
        <a href="https://pokmon.doorblog.jp/archives/cat_281295.html" class="pk-gnav-link">
          <span class="pk-gnav-icon">👑</span>
          <span class="pk-gnav-text">高額ランキング</span>
        </a>
      </nav>
      <nav aria-label="スマホメニュー">
        <a href="https://pokmon.doorblog.jp/archives/cat_281296.html">⚖️ スプレッド・出口</a>
      </nav>
      <div id="plugin-categorize-452327">
        <a href="https://pokmon.doorblog.jp/archives/cat_281295.html">高額ランキング (1)</a>
        <a href="https://pokmon.doorblog.jp/archives/cat_281296.html">スプレッド・出口戦略 (1)</a>
      </div>
    `;
    const map = extractLivedoorCategoryMap(sampleHtml);
    expect(Object.keys(map)).toEqual(['高額ランキング', 'スプレッド・出口戦略']);
    expect(map['高額ランキング']).toBe('https://pokmon.doorblog.jp/archives/cat_281295.html');
    expect(map['スプレッド・出口戦略']).toBe('https://pokmon.doorblog.jp/archives/cat_281296.html');
  });

  it('uses resolved category URLs when present and falls back to search URLs otherwise', () => {
    const html = buildGlobalNavMenuHtml(
      {
        市況レポート: 'https://pokmon.doorblog.jp/archives/cat_281281.html',
      },
      'https://pokmon.doorblog.jp/',
    );

    expect(html).toContain('href="https://pokmon.doorblog.jp/"');
    expect(html).toContain('href="https://pokmon.doorblog.jp/archives/cat_281281.html"');
    expect(html).toContain(
      `href="https://pokmon.doorblog.jp/search?q=${encodeURIComponent('高額ランキング')}"`,
    );
    expect(html).toContain('ホーム');
    expect(html).toContain('高額ランキング');
    expect(html).toContain('スプレッド・出口');
    expect(html).toContain('鑑定プレミアム');
    expect(html).toContain('注目・高騰予兆');
    expect(html).toContain('デッキ構築費');
    expect(html).toContain('個別銘柄分析');
    expect(html).toContain('高額カード史');
    expect(html).toContain('市況レポート');
    expect(html).toContain('https://www.pokemon-card.com/card-search/');
  });

  it('builds mobile header menu and Livedoor custom CSS cleanly', () => {
    const mobileHtml = buildMobileHeaderMenuHtml(
      {
        市況レポート: 'https://pokmon.doorblog.jp/archives/cat_281281.html',
      },
      'https://pokmon.doorblog.jp/',
    );
    expect(mobileHtml).toContain('<nav');
    expect(mobileHtml).toContain('overflow-x:auto');
    expect(mobileHtml).toContain('https://pokmon.doorblog.jp/archives/cat_281281.html');

    const css = buildBlogCustomCss();
    expect(css).toContain('#blog-header');
    expect(css).toContain('#blog-title a');
    expect(css).toContain('.article');
    expect(css).toContain('.sidewrapper');
    expect(css).toContain('.pk-card-hero');
    expect(css).toContain('.pk-toc');

    const widget = buildAffiliateSidebarWidgetHtml();
    expect(widget).toContain('pk-affiliate-widget');
    expect(widget).toContain('トレトク');
    expect(widget).toContain('rel="sponsored nofollow noopener noreferrer"');
  });

  it('embeds card thumbnail map and real-card thumbnail CSS/extraction script in global nav HTML', () => {
    const html = buildGlobalNavMenuHtml(
      {
        高額ランキング: 'https://pokmon.doorblog.jp/archives/cat_281295.html',
      },
      'https://pokmon.doorblog.jp/',
      {
        '18222772': 'https://item-shopping.c.yimg.jp/i/l/test_card_thumb',
      },
    );

    expect(html).toContain('pk-card-real-thumb');
    expect(html).toContain('18222772');
    expect(html).toContain('https://item-shopping.c.yimg.jp/i/l/test_card_thumb');
    expect(html).toContain('img.pk-lead-card-thumb');
    expect(html.trimStart().startsWith('<nav')).toBe(true);
    expect(buildMobileHeaderMenuHtml({}, 'https://pokmon.doorblog.jp/').trimStart().startsWith('<nav')).toBe(true);
    expect(buildAffiliateSidebarWidgetHtml().trimStart().startsWith('<div')).toBe(true);
  });
});
