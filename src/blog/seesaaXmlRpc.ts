export const DEFAULT_SEESAA_RPC_URL = 'https://blog.seesaa.jp/rpc';
export const DEFAULT_SEESAA_BLOG_ID = '4681940';
export const DEFAULT_SEESAA_BLOG_SUBDOMAIN = 'syoshinsya2525';

export class XmlRpcFaultError extends Error {
  public readonly faultCode: number;
  public readonly faultString: string;

  constructor(faultCode: number, faultString: string) {
    super(`XML-RPC Fault (${faultCode}): ${faultString}`);
    this.name = 'XmlRpcFaultError';
    this.faultCode = faultCode;
    this.faultString = faultString;
  }
}

export function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export function unescapeXml(value: string): string {
  return value
    .replace(/&#x([0-9a-fA-F]+);/g, (_m, hex) =>
      String.fromCodePoint(Number.parseInt(hex, 16)),
    )
    .replace(/&#(\d+);/g, (_m, dec) =>
      String.fromCodePoint(Number.parseInt(dec, 10)),
    )
    .replace(/&apos;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&gt;/g, '>')
    .replace(/&lt;/g, '<')
    .replace(/&amp;/g, '&');
}

export function serializeXmlRpcValue(value: unknown): string {
  if (value === null || value === undefined) {
    return '<value><string></string></value>';
  }
  if (typeof value === 'string') {
    return `<value><string>${escapeXml(value)}</string></value>`;
  }
  if (typeof value === 'number') {
    if (Number.isInteger(value)) {
      return `<value><int>${value}</int></value>`;
    }
    return `<value><double>${value}</double></value>`;
  }
  if (typeof value === 'boolean') {
    return `<value><boolean>${value ? '1' : '0'}</boolean></value>`;
  }
  if (value instanceof Date) {
    return `<value><dateTime.iso8601>${escapeXml(value.toISOString())}</dateTime.iso8601></value>`;
  }
  if (Array.isArray(value)) {
    const items = value.map((item) => serializeXmlRpcValue(item)).join('');
    return `<value><array><data>${items}</data></array></value>`;
  }
  if (typeof value === 'object') {
    const members = Object.entries(value as Record<string, unknown>)
      .filter(([, val]) => val !== undefined)
      .map(
        ([key, val]) =>
          `<member><name>${escapeXml(key)}</name>${serializeXmlRpcValue(val)}</member>`,
      )
      .join('');
    return `<value><struct>${members}</struct></value>`;
  }
  return `<value><string>${escapeXml(String(value))}</string></value>`;
}

export function buildXmlRpcRequest(methodName: string, params: unknown[]): string {
  const paramsXml = params
    .map((param) => `<param>${serializeXmlRpcValue(param)}</param>`)
    .join('');

  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    `<methodCall><methodName>${escapeXml(methodName)}</methodName><params>${paramsXml}</params></methodCall>`,
  ].join('');
}

interface XmlNode {
  tag: string;
  text: string;
  children: XmlNode[];
}

function parseXmlTree(rawXml: string): XmlNode {
  const xml = rawXml
    .replace(/^\uFEFF/, '')
    .replace(/<\?[\s\S]*?\?>/g, '')
    .replace(/<!--[\s\S]*?-->/g, '')
    .trim();

  const root: XmlNode = { tag: '__root__', text: '', children: [] };
  const stack: XmlNode[] = [root];

  const tokenRegex = /<!\[CDATA\[([\s\S]*?)\]\]>|<(\/?)([A-Za-z0-9_.:-]+)([^>]*?)(\/?)>|([^<]+)/g;
  let match: RegExpExecArray | null;

  while ((match = tokenRegex.exec(xml)) !== null) {
    const [, cdata, closingSlash, tagName, _attrs, selfClosing, textChunk] = match;
    const current = stack[stack.length - 1];

    if (cdata !== undefined) {
      current.text += cdata;
      continue;
    }

    if (textChunk !== undefined) {
      current.text += unescapeXml(textChunk);
      continue;
    }

    if (!tagName) continue;

    if (closingSlash === '/') {
      if (stack.length > 1 && current.tag === tagName) {
        stack.pop();
      }
      continue;
    }

    const node: XmlNode = { tag: tagName, text: '', children: [] };
    current.children.push(node);
    if (selfClosing !== '/') {
      stack.push(node);
    }
  }

  return root.children[0] ?? root;
}

function decodeXmlRpcValueNode(valueNode: XmlNode): unknown {
  if (valueNode.children.length === 0) {
    return valueNode.text;
  }

  const typed = valueNode.children[0];
  switch (typed.tag) {
    case 'string':
    case 'dateTime.iso8601':
    case 'base64':
      return typed.text;
    case 'int':
    case 'i4':
    case 'i8':
      return Number.parseInt(typed.text.trim(), 10);
    case 'double':
      return Number.parseFloat(typed.text.trim());
    case 'boolean': {
      const t = typed.text.trim().toLowerCase();
      return t === '1' || t === 'true';
    }
    case 'nil':
      return null;
    case 'array': {
      const dataNode = typed.children.find((c) => c.tag === 'data');
      if (!dataNode) return [];
      return dataNode.children
        .filter((c) => c.tag === 'value')
        .map((v) => decodeXmlRpcValueNode(v));
    }
    case 'struct': {
      const obj: Record<string, unknown> = {};
      for (const member of typed.children) {
        if (member.tag !== 'member') continue;
        const nameNode = member.children.find((c) => c.tag === 'name');
        const valNode = member.children.find((c) => c.tag === 'value');
        if (nameNode && valNode) {
          obj[nameNode.text.trim()] = decodeXmlRpcValueNode(valNode);
        }
      }
      return obj;
    }
    default:
      return typed.text;
  }
}

export function parseXmlRpcResponse(xmlText: string): unknown {
  const root = parseXmlTree(xmlText);
  if (root.tag !== 'methodResponse') {
    throw new Error(`想定外のXML-RPCレスポンス形式です (root=${root.tag})`);
  }

  const faultNode = root.children.find((c) => c.tag === 'fault');
  if (faultNode) {
    const valNode = faultNode.children.find((c) => c.tag === 'value');
    const faultObj = (valNode ? decodeXmlRpcValueNode(valNode) : {}) as {
      faultCode?: unknown;
      faultString?: unknown;
    };
    const code = Number(faultObj.faultCode ?? -1);
    const message = String(faultObj.faultString ?? 'Unknown XML-RPC fault');
    throw new XmlRpcFaultError(Number.isFinite(code) ? code : -1, message);
  }

  const paramsNode = root.children.find((c) => c.tag === 'params');
  const firstParam = paramsNode?.children.find((c) => c.tag === 'param');
  const firstValue = firstParam?.children.find((c) => c.tag === 'value');
  if (!firstValue) {
    return null;
  }
  return decodeXmlRpcValueNode(firstValue);
}

export interface SeesaaClientConfig {
  endpoint?: string;
  blogId?: string;
  blogSubdomain?: string;
  username: string;
  password: string;
  fetchImpl?: typeof fetch;
  timeoutMs?: number;
}

export interface SeesaaBlogInfo {
  blogid: string;
  blogName: string;
  url: string;
}

export interface SeesaaCategoryInfo {
  categoryId: string;
  categoryName: string;
}

export interface PublishArticleInput {
  title: string;
  htmlBody: string;
  categoryName: string;
  keywords?: string[];
  publish: boolean;
}

export interface PublishArticleResult {
  postId: string;
  postUrl: string;
  categoryMatched: boolean;
  warnings: string[];
}

export class SeesaaXmlRpcClient {
  public readonly endpoint: string;
  public readonly blogId: string;
  public readonly blogSubdomain: string;
  private readonly username: string;
  private readonly password: string;
  private readonly fetchImpl: typeof fetch;
  private readonly timeoutMs: number;
  private resolvedBlog: { blogId: string; blogUrl: string } | null = null;

  constructor(config: SeesaaClientConfig) {
    this.endpoint = (config.endpoint ?? DEFAULT_SEESAA_RPC_URL).trim() || DEFAULT_SEESAA_RPC_URL;
    this.blogId = (config.blogId ?? DEFAULT_SEESAA_BLOG_ID).trim() || DEFAULT_SEESAA_BLOG_ID;
    this.blogSubdomain =
      (config.blogSubdomain ?? DEFAULT_SEESAA_BLOG_SUBDOMAIN).trim() || DEFAULT_SEESAA_BLOG_SUBDOMAIN;
    this.username = config.username.trim();
    this.password = config.password;
    this.fetchImpl = config.fetchImpl ?? fetch;
    this.timeoutMs = config.timeoutMs ?? 20000;

    if (!this.username || !this.password) {
      throw new Error('Seesaa XML-RPC認証情報（username / password）が未設定です。');
    }
  }

  public async callMethod(methodName: string, params: unknown[]): Promise<unknown> {
    const requestXml = buildXmlRpcRequest(methodName, params);
    const res = await this.fetchImpl(this.endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'text/xml; charset=utf-8',
        'User-Agent': 'PokecaAssetResearchBlog/1.0',
      },
      body: requestXml,
      signal: AbortSignal.timeout(this.timeoutMs),
    });

    const responseText = await res.text();
    if (!res.ok) {
      throw new Error(
        `Seesaa XML-RPC HTTPエラー (${res.status} ${res.statusText}): ${responseText.slice(0, 200)}`,
      );
    }

    return parseXmlRpcResponse(responseText);
  }

  public async getUsersBlogs(): Promise<SeesaaBlogInfo[]> {
    const raw = await this.callMethod('blogger.getUsersBlogs', [
      '',
      this.username,
      this.password,
    ]);
    if (!Array.isArray(raw)) return [];
    return raw.map((item) => {
      const obj = (item ?? {}) as Record<string, unknown>;
      return {
        blogid: String(obj.blogid ?? ''),
        blogName: String(obj.blogName ?? ''),
        url: String(obj.url ?? ''),
      };
    });
  }

  public async resolveTargetBlog(): Promise<{ blogId: string; blogUrl: string }> {
    if (this.resolvedBlog) {
      return this.resolvedBlog;
    }

    const fallbackUrl = `https://${this.blogSubdomain}.seesaa.net/`;
    try {
      const blogs = await this.getUsersBlogs();
      const matched = blogs.find(
        (b) =>
          b.blogid === this.blogId ||
          b.url.includes(this.blogSubdomain) ||
          (this.blogId.length > 0 && b.url.includes(this.blogId)),
      );

      if (matched && matched.blogid) {
        const cleanUrl = matched.url ? `${matched.url.replace(/\/+$/, '')}/` : fallbackUrl;
        this.resolvedBlog = {
          blogId: matched.blogid,
          blogUrl: cleanUrl,
        };
        return this.resolvedBlog;
      }
    } catch {
      // Fall back to configured blogId and subdomain URL if getUsersBlogs fails
    }

    return {
      blogId: this.blogId,
      blogUrl: fallbackUrl,
    };
  }

  public async getCategoryList(): Promise<SeesaaCategoryInfo[]> {
    const target = await this.resolveTargetBlog();
    const raw = await this.callMethod('mt.getCategoryList', [
      target.blogId,
      this.username,
      this.password,
    ]);
    if (!Array.isArray(raw)) return [];
    return raw.map((item) => {
      const obj = (item ?? {}) as Record<string, unknown>;
      return {
        categoryId: String(obj.categoryId ?? ''),
        categoryName: String(obj.categoryName ?? ''),
      };
    });
  }

  public async publishArticle(input: PublishArticleInput): Promise<PublishArticleResult> {
    const warnings: string[] = [];
    const target = await this.resolveTargetBlog();
    const postStruct: Record<string, unknown> = {
      title: input.title,
      description: input.htmlBody,
      mt_convert_breaks: '0',
      mt_keywords: (input.keywords ?? []).join(','),
      categories: [input.categoryName],
    };

    const rawPostId = await this.callMethod('metaWeblog.newPost', [
      target.blogId,
      this.username,
      this.password,
      postStruct,
      input.publish,
    ]);

    const postId = String(rawPostId ?? '').trim();
    if (!postId) {
      throw new Error('metaWeblog.newPost から有効な記事IDが返却されませんでした。');
    }

    let categoryMatched = false;
    try {
      const categories = await this.getCategoryList();
      const normalizedTarget = input.categoryName.trim();
      const matched = categories.find((c) => c.categoryName.trim() === normalizedTarget);
      if (matched && matched.categoryId) {
        await this.callMethod('mt.setPostCategories', [
          postId,
          this.username,
          this.password,
          [{ categoryId: matched.categoryId, isPrimary: true }],
        ]);
        categoryMatched = true;
      } else {
        warnings.push(
          `Seesaa側にカテゴリ「${input.categoryName}」が見つからないためデフォルトカテゴリで保存されました（管理画面で作成すると自動紐付けされます）。`,
        );
      }
    } catch (err) {
      warnings.push(
        `カテゴリ設定(mt.setPostCategories)に失敗しました: ${err instanceof Error ? err.message : String(err)}`,
      );
    }

    if (input.publish) {
      try {
        await this.callMethod('mt.publishPost', [postId, this.username, this.password]);
      } catch (err) {
        warnings.push(
          `公開確定(mt.publishPost)応答で警告が発生しました（newPost時点で公開済みの可能性あり）: ${err instanceof Error ? err.message : String(err)}`,
        );
      }
    }

    const baseUrl = target.blogUrl.replace(/\/+$/, '');
    return {
      postId,
      postUrl: `${baseUrl}/article/${postId}.html`,
      categoryMatched,
      warnings,
    };
  }
}
