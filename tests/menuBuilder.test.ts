import { describe, expect, it } from 'vitest';
import { EMPTY_AFFILIATE_CONFIG } from '@/blog/affiliate';
import {
  buildAffiliateSidebarWidgetHtml,
  buildBlogCustomCss,
  buildGlobalNavMenuHtml,
  buildMobileHeaderMenuHtml,
  extractLivedoorCategoryMap,
  FEATURED_MENU_ITEMS,
  PRIMARY_MENU_ITEMS,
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
        今期アニメランキング: 'https://pokmon.doorblog.jp/archives/cat_290001.html',
        ポケモン: 'https://pokmon.doorblog.jp/archives/cat_290002.html',
      },
      'https://pokmon.doorblog.jp/',
    );

    expect(html).toContain('href="https://pokmon.doorblog.jp/"');
    expect(html).toContain('href="https://pokmon.doorblog.jp/archives/cat_290001.html"');
    expect(html).toContain('href="https://pokmon.doorblog.jp/archives/cat_290002.html"');
    expect(html).toContain(
      `href="https://pokmon.doorblog.jp/search?q=${encodeURIComponent('配信人気ゲーム')}"`,
    );
    expect(PRIMARY_MENU_ITEMS).toHaveLength(6);
    expect(FEATURED_MENU_ITEMS).toHaveLength(4);

    expect(html).toContain('ホーム');
    expect(html).toContain('アニメランキング');
    expect(html).toContain('アニメニュース');
    expect(html).toContain('配信・放送');
    expect(html).toContain('配信人気ゲーム');
    expect(html).toContain('名作・セール');
    expect(html).toContain('アニメ話題');
    expect(html).toContain('新作・体験版');
    expect(html).toContain('週次まとめ');
    expect(html).toContain('ポケモン');
    expect(html).toContain('data-pillar="anime"');
    expect(html).toContain('data-pillar="game"');
    expect(html).toContain('data-pillar="pokeca"');
    expect(html).toContain('flex-wrap: wrap');
    const navOnly = html.match(/<nav[\s\S]*?<\/nav>/)?.[0] ?? '';
    expect(navOnly.match(/data-pillar="pokeca"/g)?.length).toBe(1);
    expect(navOnly).toContain('data-cat="ポケモン"');
    expect(html).not.toContain('ポケカ高額TOP');
    expect(html).not.toContain('デッキ構築費');
    expect(html).not.toContain('注目・高騰予兆');
  });

  it('builds mobile header menu and Livedoor custom CSS cleanly', () => {
    const mobileHtml = buildMobileHeaderMenuHtml(
      {
        今期アニメランキング: 'https://pokmon.doorblog.jp/archives/cat_290001.html',
      },
      'https://pokmon.doorblog.jp/',
    );
    expect(mobileHtml).toContain('<nav');
    expect(mobileHtml).toContain('overflow-x:auto');
    expect(mobileHtml).toContain('https://pokmon.doorblog.jp/archives/cat_290001.html');
    expect(mobileHtml).toContain('アニメ話題');
    expect(mobileHtml).toContain('新作・体験版');
    expect(mobileHtml).toContain('ポケモン');
    expect(mobileHtml.match(/ポケモン/g)?.length).toBe(1);
    expect(mobileHtml.match(/overflow-x:auto/g)?.length).toBe(2);
    expect(mobileHtml).toContain('横スクロール可');
    expect(mobileHtml).toContain('padding:9px 13px');

    const css = buildBlogCustomCss();
    expect(css).toContain('#blog-header');
    expect(css).toContain('#blog-title a');
    expect(css).toContain('.article');
    expect(css).toContain('.sidewrapper');
    expect(css).toContain('.pk-card-hero');
    expect(css).toContain('.pk-toc');
    expect(css).toContain('max-width: 240px');

    const widget = buildAffiliateSidebarWidgetHtml();
    expect(widget).toContain('pk-affiliate-widget');
    expect(widget).not.toContain('アニメ配信VOD');
    expect(widget).not.toContain('アニメ原作コミック・Blu-ray・グッズ');
    expect(widget).not.toContain('ゲーム・配信向け周辺機器');
    expect(widget).toContain('ポケモン・トレカ関連');
    expect(widget).toContain('トレトク');
    expect(widget).not.toContain('カード傷・反り防止グッズ');
    expect(widget).toContain('非公式ファンメディア');
    expect(widget).toContain('href="https://pokmon.doorblog.jp/"');
    expect(widget).toContain('rel="sponsored nofollow noopener noreferrer"');

    const withVodAndEc = buildAffiliateSidebarWidgetHtml({
      ...EMPTY_AFFILIATE_CONFIG,
      amazonAssociateTag: 'test-22',
      vod: {
        dmmTvUrl: 'https://example.com/aff/dmmtv',
        uNextUrl: '',
        dAnimeUrl: '',
        primeVideoUrl: '',
      },
    });
    expect(withVodAndEc).toContain('アニメ配信VOD');
    expect(withVodAndEc).toContain('アニメ原作コミック・Blu-ray・グッズ');
    expect(withVodAndEc).toContain('https://example.com/aff/dmmtv');
    expect(withVodAndEc).not.toContain('https://video.unext.jp/');
    expect(withVodAndEc).toContain('ゲーム・配信向け周辺機器');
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
    expect(html).toContain('maxFallbackFetches = 2');
    expect(html).not.toContain('width: 240px !important;');
    expect(html.trimStart().startsWith('<nav')).toBe(true);
    expect(buildMobileHeaderMenuHtml({}, 'https://pokmon.doorblog.jp/').trimStart().startsWith('<nav')).toBe(true);
    expect(buildAffiliateSidebarWidgetHtml().trimStart().startsWith('<div')).toBe(true);
  });
});
