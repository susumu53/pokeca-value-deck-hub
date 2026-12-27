export const DEFAULT_LIVEDOOR_BLOG_ID = 'ranking000-kmxqorh8';
export const DEFAULT_LIVEDOOR_BLOG_URL = 'https://pokmon.doorblog.jp/';
export const DEFAULT_LIVEDOOR_ATOMPUB_BASE = 'https://livedoor.blogcms.jp/atompub';

export function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export function wrapCdataSafe(html: string): string {
  return `<![CDATA[${html.replace(/]]>/g, ']]]]><![CDATA[>')}]]>`;
}

export interface BuildAtomEntryInput {
  title: string;
  htmlBody: string;
  categoryName?: string;
  publish: boolean;
}

export function buildAtomEntryXml(input: BuildAtomEntryInput): string {
  const draftValue = input.publish ? 'no' : 'yes';
  const categoryLine = input.categoryName?.trim()
    ? `\n  <category term="${escapeXml(input.categoryName.trim())}" />`
    : '';

  return `<?xml version="1.0" encoding="utf-8"?>
<entry xmlns="http://www.w3.org/2005/Atom"
       xmlns:app="http://www.w3.org/2007/app">
  <title>${escapeXml(input.title)}</title>
  <content type="text/html">${wrapCdataSafe(input.htmlBody)}</content>${categoryLine}
  <app:control>
    <app:draft>${draftValue}</app:draft>
  </app:control>
</entry>`;
}

export interface ParsedAtomEntry {
  postId: string;
  postUrl: string;
}

export function parseAtomEntryResponse(
  xmlText: string,
  fallbackBlogUrl: string = DEFAULT_LIVEDOOR_BLOG_URL,
): ParsedAtomEntry {
  const alternateMatch =
    xmlText.match(/<link[^>]*rel=["']alternate["'][^>]*href=["']([^"']+)["']/i) ??
    xmlText.match(/<link[^>]*href=["']([^"']+)["'][^>]*rel=["']alternate["']/i);
  const editMatch =
    xmlText.match(/<link[^>]*rel=["']edit["'][^>]*href=["']([^"']+)["']/i) ??
    xmlText.match(/<link[^>]*href=["']([^"']+)["'][^>]*rel=["']edit["']/i);
  const idMatch = xmlText.match(/<id>([^<]+)<\/id>/i);

  let postId = '';
  if (editMatch?.[1]) {
    const seg = editMatch[1].replace(/\/+$/, '').split('/').pop();
    if (seg) postId = seg;
  }
  if (!postId && alternateMatch?.[1]) {
    const archiveMatch = alternateMatch[1].match(/\/archives\/(\d+)\.html/i);
    if (archiveMatch?.[1]) postId = archiveMatch[1];
  }
  if (!postId && idMatch?.[1]) {
    const tail = idMatch[1].trim().split(/[.:/]/).pop();
    if (tail) postId = tail;
  }
  if (!postId) {
    postId = String(Date.now());
  }

  const baseUrl = fallbackBlogUrl.replace(/\/+$/, '');
  const postUrl = alternateMatch?.[1] ?? `${baseUrl}/archives/${postId}.html`;

  return {
    postId,
    postUrl,
  };
}

export function parseAtomImageResponse(xmlText: string): string {
  const srcMatch = xmlText.match(/<content[^>]*\bsrc=["']([^"']+)["']/i);
  if (srcMatch?.[1]) {
    return srcMatch[1].trim();
  }
  const urlMatch = xmlText.match(/https?:\/\/livedoor\.blogimg\.jp\/[^\s"'<>]+/i);
  if (urlMatch?.[0]) {
    return urlMatch[0].trim();
  }
  throw new Error(
    `Livedoor 画像アップロード応答から画像URLを抽出できませんでした: ${xmlText.slice(0, 200)}`,
  );
}

export interface LivedoorClientConfig {
  livedoorId: string;
  apiKey: string;
  blogId?: string;
  blogUrl?: string;
  atomPubBaseUrl?: string;
  fetchImpl?: typeof fetch;
  timeoutMs?: number;
}

export interface LivedoorConnectionStatus {
  ok: boolean;
  blogId: string;
  blogUrl: string;
  blogTitle: string | null;
  categories: string[];
}

export interface PublishLivedoorInput {
  title: string;
  htmlBody: string;
  categoryName?: string;
  publish: boolean;
}

export interface PublishLivedoorResult {
  postId: string;
  postUrl: string;
  publishMode: 'publish' | 'draft';
}

export interface DeleteLivedoorResult {
  postId: string;
  deleted: boolean;
  alreadyGone: boolean;
}

export class LivedoorAtomPubClient {
  public readonly blogId: string;
  public readonly blogUrl: string;
  public readonly atomPubBaseUrl: string;
  private readonly livedoorId: string;
  private readonly apiKey: string;
  private readonly fetchImpl: typeof fetch;
  private readonly timeoutMs: number;

  constructor(config: LivedoorClientConfig) {
    this.livedoorId = config.livedoorId.trim();
    this.apiKey = config.apiKey.trim();
    this.blogId = (config.blogId ?? DEFAULT_LIVEDOOR_BLOG_ID).trim() || DEFAULT_LIVEDOOR_BLOG_ID;
    this.blogUrl = (config.blogUrl ?? DEFAULT_LIVEDOOR_BLOG_URL).trim() || DEFAULT_LIVEDOOR_BLOG_URL;
    this.atomPubBaseUrl =
      (config.atomPubBaseUrl ?? DEFAULT_LIVEDOOR_ATOMPUB_BASE).trim().replace(/\/+$/, '') ||
      DEFAULT_LIVEDOOR_ATOMPUB_BASE;
    this.fetchImpl = config.fetchImpl ?? fetch;
    this.timeoutMs = config.timeoutMs ?? 20000;

    if (!this.livedoorId || !this.apiKey) {
      throw new Error('Livedoor AtomPub認証情報（LIVEDOOR_ID / LIVEDOOR_API_KEY）が未設定です。');
    }
  }

  private getAuthHeader(): string {
    const token = Buffer.from(`${this.livedoorId}:${this.apiKey}`, 'utf8').toString('base64');
    return `Basic ${token}`;
  }

  public getCollectionEndpoint(): string {
    return `${this.atomPubBaseUrl}/${encodeURIComponent(this.blogId)}`;
  }

  public getArticleEndpoint(): string {
    return `${this.getCollectionEndpoint()}/article`;
  }

  public getImageEndpoint(): string {
    return `${this.getCollectionEndpoint()}/image`;
  }

  public async uploadImage(
    imageBytes: Uint8Array,
    contentType: string = 'image/png',
  ): Promise<string> {
    const payload = new Uint8Array(imageBytes);
    const res = await this.fetchImpl(this.getImageEndpoint(), {
      method: 'POST',
      headers: {
        Authorization: this.getAuthHeader(),
        'Content-Type': contentType,
        'User-Agent': 'PokecaAssetResearchBlog/1.0',
      },
      body: payload,
      signal: AbortSignal.timeout(this.timeoutMs),
    });

    const responseText = await res.text();
    if (!res.ok) {
      throw new Error(
        `Livedoor AtomPub 画像アップロードエラー (${res.status} ${res.statusText}): ${responseText.slice(0, 240)}`,
      );
    }

    return parseAtomImageResponse(responseText);
  }

  public async checkConnection(): Promise<LivedoorConnectionStatus> {
    const res = await this.fetchImpl(this.getCollectionEndpoint(), {
      method: 'GET',
      headers: {
        Authorization: this.getAuthHeader(),
        'User-Agent': 'PokecaAssetResearchBlog/1.0',
      },
      signal: AbortSignal.timeout(this.timeoutMs),
    });

    const body = await res.text();
    if (!res.ok) {
      throw new Error(
        `Livedoor AtomPub 接続エラー (${res.status} ${res.statusText}): ${body.slice(0, 200)}`,
      );
    }

    const titleMatch = body.match(/<title>([^<]+)<\/title>/i);
    const categories = Array.from(
      new Set(
        Array.from(body.matchAll(/<category[^>]*term=["']([^"']+)["']/gi)).map((m) => m[1]),
      ),
    );

    return {
      ok: true,
      blogId: this.blogId,
      blogUrl: this.blogUrl,
      blogTitle: titleMatch ? titleMatch[1].trim() : null,
      categories,
    };
  }

  public async publishArticle(input: PublishLivedoorInput): Promise<PublishLivedoorResult> {
    const xml = buildAtomEntryXml({
      title: input.title,
      htmlBody: input.htmlBody,
      categoryName: input.categoryName,
      publish: input.publish,
    });

    const res = await this.fetchImpl(this.getArticleEndpoint(), {
      method: 'POST',
      headers: {
        Authorization: this.getAuthHeader(),
        'Content-Type': 'application/atom+xml;type=entry',
        'User-Agent': 'PokecaAssetResearchBlog/1.0',
      },
      body: xml,
      signal: AbortSignal.timeout(this.timeoutMs),
    });

    const responseText = await res.text();
    if (!res.ok) {
      throw new Error(
        `Livedoor AtomPub 投稿エラー (${res.status} ${res.statusText}): ${responseText.slice(0, 240)}`,
      );
    }

    const parsed = parseAtomEntryResponse(responseText, this.blogUrl);
    return {
      postId: parsed.postId,
      postUrl: parsed.postUrl,
      publishMode: input.publish ? 'publish' : 'draft',
    };
  }

  public async updateArticle(
    postId: string,
    input: PublishLivedoorInput,
  ): Promise<PublishLivedoorResult> {
    const xml = buildAtomEntryXml({
      title: input.title,
      htmlBody: input.htmlBody,
      categoryName: input.categoryName,
      publish: input.publish,
    });

    const res = await this.fetchImpl(
      `${this.getArticleEndpoint()}/${encodeURIComponent(postId)}`,
      {
        method: 'PUT',
        headers: {
          Authorization: this.getAuthHeader(),
          'Content-Type': 'application/atom+xml;type=entry',
          'User-Agent': 'PokecaAssetResearchBlog/1.0',
        },
        body: xml,
        signal: AbortSignal.timeout(this.timeoutMs),
      },
    );

    const responseText = await res.text();
    if (!res.ok) {
      throw new Error(
        `Livedoor AtomPub 更新エラー (${res.status} ${res.statusText}): ${responseText.slice(0, 240)}`,
      );
    }

    const parsed = responseText.trim()
      ? parseAtomEntryResponse(responseText, this.blogUrl)
      : {
          postId,
          postUrl: `${this.blogUrl.replace(/\/+$/, '')}/archives/${postId}.html`,
        };

    return {
      postId: parsed.postId,
      postUrl: parsed.postUrl,
      publishMode: input.publish ? 'publish' : 'draft',
    };
  }

  public async deleteArticle(postId: string): Promise<DeleteLivedoorResult> {
    const res = await this.fetchImpl(
      `${this.getArticleEndpoint()}/${encodeURIComponent(postId)}`,
      {
        method: 'DELETE',
        headers: {
          Authorization: this.getAuthHeader(),
          'User-Agent': 'PokecaAssetResearchBlog/1.0',
        },
        signal: AbortSignal.timeout(this.timeoutMs),
      },
    );

    if (res.status === 404 || res.status === 410) {
      return {
        postId,
        deleted: false,
        alreadyGone: true,
      };
    }

    if (!res.ok) {
      const responseText = await res.text();
      throw new Error(
        `Livedoor AtomPub 削除エラー (${res.status} ${res.statusText}): ${responseText.slice(0, 240)}`,
      );
    }

    return {
      postId,
      deleted: true,
      alreadyGone: false,
    };
  }
}
