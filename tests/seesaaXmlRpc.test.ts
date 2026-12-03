import { describe, expect, it } from 'vitest';
import {
  buildXmlRpcRequest,
  parseXmlRpcResponse,
  SeesaaXmlRpcClient,
  XmlRpcFaultError,
} from '@/blog/seesaaXmlRpc';

describe('seesaaXmlRpc', () => {
  it('serializes UTF-8 Japanese and XML special characters safely in XML-RPC requests', () => {
    const xml = buildXmlRpcRequest('metaWeblog.newPost', [
      'syoshinsya2525',
      'user@example.com',
      'p&ss<word>',
      {
        title: '【市況】ブラッキーex & ピカチュウex',
        description: '<div style="color:#000">本文 > 比較</div>',
        mt_convert_breaks: '0',
      },
      true,
    ]);

    expect(xml).toContain('<methodName>metaWeblog.newPost</methodName>');
    expect(xml).toContain('p&amp;ss&lt;word&gt;');
    expect(xml).toContain('&lt;div style=&quot;color:#000&quot;&gt;本文 &gt; 比較&lt;/div&gt;');
    expect(xml).toContain('<boolean>1</boolean>');
  });

  it('parses nested struct/array XML-RPC responses and throws XmlRpcFaultError on faults', () => {
    const categoriesXml = `<?xml version="1.0" encoding="UTF-8"?>
<methodResponse>
  <params>
    <param>
      <value>
        <array>
          <data>
            <value>
              <struct>
                <member><name>categoryId</name><value><string>101</string></value></member>
                <member><name>categoryName</name><value><string>市況レポート &amp; 分析</string></value></member>
              </struct>
            </value>
            <value>
              <struct>
                <member><name>categoryId</name><value><i4>102</i4></value></member>
                <member><name>categoryName</name><value><string>個別銘柄分析</string></value></member>
              </struct>
            </value>
          </data>
        </array>
      </value>
    </param>
  </params>
</methodResponse>`;

    const parsed = parseXmlRpcResponse(categoriesXml) as Array<{
      categoryId: string | number;
      categoryName: string;
    }>;
    expect(parsed).toHaveLength(2);
    expect(parsed[0].categoryId).toBe('101');
    expect(parsed[0].categoryName).toBe('市況レポート & 分析');
    expect(parsed[1].categoryId).toBe(102);

    const faultXml = `<?xml version="1.0" encoding="UTF-8"?>
<methodResponse>
  <fault>
    <value>
      <struct>
        <member><name>faultCode</name><value><int>401</int></value></member>
        <member><name>faultString</name><value><string>Invalid login</string></value></member>
      </struct>
    </value>
  </fault>
</methodResponse>`;

    expect(() => parseXmlRpcResponse(faultXml)).toThrow(XmlRpcFaultError);
  });

  it('resolves numeric blogId 4681940 from getUsersBlogs and executes newPost -> getCategoryList -> setPostCategories -> publishPost sequence', async () => {
    const calls: { method: string; body: string }[] = [];

    const mockFetch: typeof fetch = async (_url, init) => {
      const body = String(init?.body ?? '');
      const methodMatch = body.match(/<methodName>([^<]+)<\/methodName>/);
      const method = methodMatch ? methodMatch[1] : 'unknown';
      calls.push({ method, body });

      if (method === 'blogger.getUsersBlogs') {
        return new Response(
          `<?xml version="1.0"?><methodResponse><params><param><value><array><data><value><struct><member><name>blogid</name><value><string>4681940</string></value></member><member><name>blogName</name><value><string>初心者ブログ</string></value></member><member><name>url</name><value><string>https://syoshinsya2525.seesaa.net/</string></value></member></struct></value></data></array></value></param></params></methodResponse>`,
          { status: 200 },
        );
      }
      if (method === 'metaWeblog.newPost') {
        return new Response(
          `<?xml version="1.0"?><methodResponse><params><param><value><string>987654</string></value></param></params></methodResponse>`,
          { status: 200 },
        );
      }
      if (method === 'mt.getCategoryList') {
        return new Response(
          `<?xml version="1.0"?><methodResponse><params><param><value><array><data><value><struct><member><name>categoryId</name><value><string>55</string></value></member><member><name>categoryName</name><value><string>市況レポート</string></value></member></struct></value></data></array></value></param></params></methodResponse>`,
          { status: 200 },
        );
      }
      return new Response(
        `<?xml version="1.0"?><methodResponse><params><param><value><boolean>1</boolean></value></param></params></methodResponse>`,
        { status: 200 },
      );
    };

    const client = new SeesaaXmlRpcClient({
      blogId: 'syoshinsya2525',
      blogSubdomain: 'syoshinsya2525',
      username: 'owner@example.com',
      password: 'secret',
      fetchImpl: mockFetch,
    });

    const result = await client.publishArticle({
      title: 'テスト記事タイトル',
      htmlBody: '<p>テスト本文</p>',
      categoryName: '市況レポート',
      keywords: ['ポケカ', '相場'],
      publish: true,
    });

    expect(calls.map((c) => c.method)).toEqual([
      'blogger.getUsersBlogs',
      'metaWeblog.newPost',
      'mt.getCategoryList',
      'mt.setPostCategories',
      'mt.publishPost',
    ]);
    const newPostCall = calls.find((c) => c.method === 'metaWeblog.newPost');
    expect(newPostCall?.body).toContain('<string>4681940</string>');
    expect(result.postId).toBe('987654');
    expect(result.postUrl).toBe('https://syoshinsya2525.seesaa.net/article/987654.html');
    expect(result.categoryMatched).toBe(true);
    expect(result.warnings).toEqual([]);
  });
});
