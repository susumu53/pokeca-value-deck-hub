import { describe, expect, it } from 'vitest';
import {
  buildAtomEntryXml,
  LivedoorAtomPubClient,
  parseAtomEntryResponse,
  parseAtomImageResponse,
} from '@/blog/livedoorAtomPub';

describe('livedoorAtomPub', () => {
  it('builds AtomPub entry XML with escaped title, safe CDATA HTML, category, and draft flag', () => {
    const xml = buildAtomEntryXml({
      title: '【市況】ブラッキーex & ピカチュウex <分析>',
      htmlBody: '<div>本文]]>テスト</div>',
      categoryName: '市況レポート',
      publish: true,
    });

    expect(xml).toContain('<title>【市況】ブラッキーex &amp; ピカチュウex &lt;分析&gt;</title>');
    expect(xml).toContain('<![CDATA[<div>本文]]]]><![CDATA[>テスト</div>]]>');
    expect(xml).toContain('<category term="市況レポート" />');
    expect(xml).toContain('<app:draft>no</app:draft>');

    const draftXml = buildAtomEntryXml({
      title: '下書きテスト',
      htmlBody: '<p>draft</p>',
      publish: false,
    });
    expect(draftXml).toContain('<app:draft>yes</app:draft>');
  });

  it('parses AtomPub 201 XML response to extract postId and alternate URL', () => {
    const sampleResponse = `<?xml version="1.0" encoding="utf-8"?>
<entry xmlns="http://www.w3.org/2005/Atom" xmlns:app="http://www.w3.org/2007/app">
  <title>テスト記事</title>
  <link rel="alternate" type="text/html" href="https://pokmon.doorblog.jp/archives/12345678.html" />
  <link rel="edit" type="application/atom+xml;type=entry" href="https://livedoor.blogcms.jp/atompub/ranking000-kmxqorh8/article/12345678" />
  <id>tag:blog.livedoor.jp,2026:pokmon.12345678</id>
</entry>`;

    const parsed = parseAtomEntryResponse(sampleResponse, 'https://pokmon.doorblog.jp/');
    expect(parsed.postId).toBe('12345678');
    expect(parsed.postUrl).toBe('https://pokmon.doorblog.jp/archives/12345678.html');
  });

  it('checks connection and publishes article with Basic Auth header via fetch', async () => {
    const requests: { url: string; method: string; auth: string | null; contentType: string | null; body: string }[] = [];

    const mockFetch: typeof fetch = async (input, init) => {
      const headers = new Headers(init?.headers);
      requests.push({
        url: String(input),
        method: init?.method ?? 'GET',
        auth: headers.get('Authorization'),
        contentType: headers.get('Content-Type'),
        body: String(init?.body ?? ''),
      });

      if ((init?.method ?? 'GET') === 'GET') {
        return new Response(
          `<?xml version="1.0" encoding="utf-8"?><feed xmlns="http://www.w3.org/2005/Atom"><title>ポケモンカードで金儲け</title></feed>`,
          { status: 200 },
        );
      }

      return new Response(
        `<?xml version="1.0" encoding="utf-8"?>
<entry xmlns="http://www.w3.org/2005/Atom">
  <link rel="alternate" type="text/html" href="https://pokmon.doorblog.jp/archives/87654321.html" />
  <link rel="edit" href="https://livedoor.blogcms.jp/atompub/ranking000-kmxqorh8/article/87654321" />
</entry>`,
        { status: 201 },
      );
    };

    const client = new LivedoorAtomPubClient({
      livedoorId: 'my_ld_id',
      apiKey: 'my_api_key',
      blogId: 'ranking000-kmxqorh8',
      blogUrl: 'https://pokmon.doorblog.jp/',
      fetchImpl: mockFetch,
    });

    const conn = await client.checkConnection();
    expect(conn.ok).toBe(true);
    expect(conn.blogTitle).toBe('ポケモンカードで金儲け');
    expect(requests[0].url).toBe('https://livedoor.blogcms.jp/atompub/ranking000-kmxqorh8');
    expect(requests[0].auth).toBe(
      `Basic ${Buffer.from('my_ld_id:my_api_key', 'utf8').toString('base64')}`,
    );

    const pub = await client.publishArticle({
      title: 'テスト記事',
      htmlBody: '<p>テスト本文</p>',
      categoryName: '市況レポート',
      publish: true,
    });
    expect(requests[1].url).toBe('https://livedoor.blogcms.jp/atompub/ranking000-kmxqorh8/article');
    expect(requests[1].method).toBe('POST');
    expect(requests[1].contentType).toBe('application/atom+xml;type=entry');
    expect(pub.postId).toBe('87654321');
    expect(pub.postUrl).toBe('https://pokmon.doorblog.jp/archives/87654321.html');
  });

  it('throws clear error on HTTP 4xx/5xx from Livedoor AtomPub API', async () => {
    const errorFetch: typeof fetch = async () =>
      new Response('Unauthorized', { status: 401, statusText: 'Unauthorized' });

    const client = new LivedoorAtomPubClient({
      livedoorId: 'bad',
      apiKey: 'bad',
      fetchImpl: errorFetch,
    });

    await expect(
      client.publishArticle({
        title: 'テスト',
        htmlBody: '<p>test</p>',
        publish: true,
      }),
    ).rejects.toThrow(/401/);
  });

  it('uploads PNG image bytes via AtomPub image endpoint and parses livedoor.blogimg.jp URL', async () => {
    const sampleImgXml = `<?xml version="1.0" encoding="utf-8"?>
<entry xmlns="http://www.w3.org/2005/Atom">
  <title>eyecatch.png</title>
  <content type="image/png" src="https://livedoor.blogimg.jp/ranking000-kmxqorh8/imgs/a/b/ab123456.png" />
</entry>`;

    expect(parseAtomImageResponse(sampleImgXml)).toBe(
      'https://livedoor.blogimg.jp/ranking000-kmxqorh8/imgs/a/b/ab123456.png',
    );

    const mockFetch: typeof fetch = async (input, init) => {
      const headers = new Headers(init?.headers);
      expect(String(input)).toBe('https://livedoor.blogcms.jp/atompub/ranking000-kmxqorh8/image');
      expect(init?.method).toBe('POST');
      expect(headers.get('Content-Type')).toBe('image/png');
      return new Response(sampleImgXml, { status: 201 });
    };

    const client = new LivedoorAtomPubClient({
      livedoorId: 'my_ld_id',
      apiKey: 'my_api_key',
      fetchImpl: mockFetch,
    });

    const url = await client.uploadImage(Uint8Array.from([137, 80, 78, 71]), 'image/png');
    expect(url).toBe('https://livedoor.blogimg.jp/ranking000-kmxqorh8/imgs/a/b/ab123456.png');
  });

  it('deletes article via AtomPub DELETE with Basic Auth and handles 200/204, 404, and 4xx/5xx', async () => {
    const requests: { url: string; method: string; auth: string | null }[] = [];

    const okFetch: typeof fetch = async (input, init) => {
      const headers = new Headers(init?.headers);
      requests.push({
        url: String(input),
        method: init?.method ?? 'GET',
        auth: headers.get('Authorization'),
      });
      return new Response(null, { status: 204 });
    };

    const okClient = new LivedoorAtomPubClient({
      livedoorId: 'my_ld_id',
      apiKey: 'my_api_key',
      blogId: 'ranking000-kmxqorh8',
      blogUrl: 'https://pokmon.doorblog.jp/',
      fetchImpl: okFetch,
    });

    const delResult = await okClient.deleteArticle('18519211');
    expect(delResult).toEqual({
      postId: '18519211',
      deleted: true,
      alreadyGone: false,
    });
    expect(requests[0]).toEqual({
      url: 'https://livedoor.blogcms.jp/atompub/ranking000-kmxqorh8/article/18519211',
      method: 'DELETE',
      auth: `Basic ${Buffer.from('my_ld_id:my_api_key', 'utf8').toString('base64')}`,
    });

    const ok200Client = new LivedoorAtomPubClient({
      livedoorId: 'my_ld_id',
      apiKey: 'my_api_key',
      fetchImpl: async () => new Response('', { status: 200 }),
    });
    expect(await ok200Client.deleteArticle('18519211')).toEqual({
      postId: '18519211',
      deleted: true,
      alreadyGone: false,
    });

    const notFoundClient = new LivedoorAtomPubClient({
      livedoorId: 'my_ld_id',
      apiKey: 'my_api_key',
      fetchImpl: async () => new Response('Not Found', { status: 404 }),
    });
    expect(await notFoundClient.deleteArticle('18519211')).toEqual({
      postId: '18519211',
      deleted: false,
      alreadyGone: true,
    });

    const errorClient = new LivedoorAtomPubClient({
      livedoorId: 'bad',
      apiKey: 'bad',
      fetchImpl: async () =>
        new Response('Unauthorized', { status: 401, statusText: 'Unauthorized' }),
    });
    await expect(errorClient.deleteArticle('18519211')).rejects.toThrow(/401/);

    const serverErrorClient = new LivedoorAtomPubClient({
      livedoorId: 'my_ld_id',
      apiKey: 'my_api_key',
      fetchImpl: async () =>
        new Response('Server Error', { status: 500, statusText: 'Internal Server Error' }),
    });
    await expect(serverErrorClient.deleteArticle('18519211')).rejects.toThrow(/500/);
  });
});
