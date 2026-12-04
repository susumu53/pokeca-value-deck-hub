/**
 * Shared pure HTML parser & card matcher for BOOKOFF official TCG high-value buyback list
 * (https://www.bookoff.co.jp/selllist/tcg/index.html).
 * Kept in .mjs so both TypeScript modules and Node .mjs sync scripts share one implementation.
 */

const ENTITY_MAP = {
  '&amp;': '&',
  '&lt;': '<',
  '&gt;': '>',
  '&quot;': '"',
  '&#39;': "'",
  '&apos;': "'",
  '&nbsp;': ' ',
};

export function decodeHtmlText(raw) {
  return String(raw ?? '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&(amp|lt|gt|quot|apos|nbsp|#39);/gi, (m) => ENTITY_MAP[m.toLowerCase()] ?? m)
    .replace(/&#(\d+);/g, (_, num) => String.fromCharCode(Number(num)))
    .replace(/\s+/g, ' ')
    .trim();
}

export function normalizeCardNumber(raw) {
  const m = String(raw ?? '')
    .normalize('NFKC')
    .trim()
    .match(/(\d+)\s*\/\s*(\d+)/);
  if (!m) return null;
  return `${Number(m[1])}/${Number(m[2])}`;
}

export function parseBookoffCode(rawCode) {
  const cleaned = decodeHtmlText(rawCode).normalize('NFKC');
  const bracketMatch = cleaned.match(/^\[([^\]]+)\]\s*(.*)$/);
  if (!bracketMatch) {
    return {
      cardNumber: normalizeCardNumber(cleaned),
      setCode: null,
      setName: cleaned || null,
    };
  }

  const cardNumber = bracketMatch[1].trim() || null;
  const rest = bracketMatch[2].trim();
  const restMatch = rest.match(/^([A-Za-z0-9-]+)(?:\s+(.*))?$/);
  if (!restMatch) {
    return {
      cardNumber,
      setCode: null,
      setName: rest || null,
    };
  }

  return {
    cardNumber,
    setCode: restMatch[1] || null,
    setName: restMatch[2]?.trim() || null,
  };
}

function parseYenPrice(rawPrice) {
  const digits = String(rawPrice ?? '')
    .normalize('NFKC')
    .replace(/[^\d]/g, '');
  if (!digits) return 0;
  const n = Number(digits);
  return Number.isFinite(n) && n > 0 ? n : 0;
}

export function parseBookoffTcgHtml(html) {
  const source = String(html ?? '');

  // Update date e.g. 2026年12月02日
  const dateMatch = source.match(/(\d{4})年(\d{1,2})月(\d{1,2})日/);
  const updatedDate = dateMatch
    ? `${dateMatch[1]}-${dateMatch[2].padStart(2, '0')}-${dateMatch[3].padStart(2, '0')}`
    : null;

  // Pagination links (/selllist/tcg/index_18.html)
  const pageMatches = [...source.matchAll(/\/selllist\/tcg\/index_(\d+)\.html/g)].map((m) =>
    Number(m[1]),
  );
  const maxPage = pageMatches.length > 0 ? Math.max(1, ...pageMatches) : 1;

  // Isolate the paginated main list (#section-genre -> ul.bo-purchase-list)
  // so we never double-count the top .bo-pickup-lists carousel repeated on every page.
  const secStart = source.indexOf('id="section-genre"');
  const listSearchFrom = secStart >= 0 ? secStart : 0;
  const ulStart = source.indexOf('<ul class="bo-purchase-list">', listSearchFrom);
  const ulEnd = ulStart >= 0 ? source.indexOf('</ul>', ulStart) : -1;
  const listHtml =
    ulStart >= 0 && ulEnd > ulStart ? source.slice(ulStart, ulEnd) : '';

  const items = [];
  if (!listHtml) {
    return { updatedDate, maxPage, items };
  }

  const liMatches = listHtml.matchAll(/<li class="bo-purchase-list__item">([\s\S]*?)<\/li>/g);
  for (const liMatch of liMatches) {
    const block = liMatch[1];
    const genre = decodeHtmlText(
      block.match(/<p class="bo-purchase-list__genre"[^>]*>([\s\S]*?)<\/p>/i)?.[1] ?? '',
    );
    if (!genre.includes('ポケモンカード')) {
      continue;
    }

    const title = decodeHtmlText(
      block.match(/<p class="bo-purchase-list__title"[^>]*>([\s\S]*?)<\/p>/i)?.[1] ?? '',
    );
    if (!title) {
      continue;
    }

    const rawRarity = decodeHtmlText(
      block.match(/<p class="bo-purchase-list__info02"[^>]*>\s*<span>([\s\S]*?)<\/span>/i)?.[1] ??
        '',
    );
    const rarity = rawRarity && rawRarity !== '-' ? rawRarity.normalize('NFKC') : null;

    const codeBlock =
      block.match(/<p class="bo-purchase-list__code"[^>]*>([\s\S]*?)<\/p>/i)?.[1] ?? '';
    const codeSpans = [...codeBlock.matchAll(/<span[^>]*>([\s\S]*?)<\/span>/gi)].map((s) =>
      decodeHtmlText(s[1]),
    );
    const rawCode =
      codeSpans.length >= 2
        ? codeSpans[codeSpans.length - 1]
        : decodeHtmlText(codeBlock).replace(/^カードナンバー\s*[:：]\s*/, '');

    const priceBlock =
      block.match(/<p class="bo-purchase-list__purchase-price"[^>]*>([\s\S]*?)<\/p>/i)?.[1] ?? '';
    const buybackPrice = parseYenPrice(priceBlock.replace(/<span[^>]*>[\s\S]*?<\/span>/gi, ''));
    if (buybackPrice <= 0) {
      continue;
    }

    const parsedCode = parseBookoffCode(rawCode);
    items.push({
      title: title.normalize('NFKC'),
      rarity,
      cardNumber: parsedCode.cardNumber,
      setCode: parsedCode.setCode,
      setName: parsedCode.setName,
      rawCode,
      buybackPrice,
    });
  }

  return { updatedDate, maxPage, items };
}

function normalizeNameForMatch(name) {
  return String(name ?? '')
    .normalize('NFKC')
    .replace(/\[[^\]]*\]/g, '')
    .replace(/【[^】]*】/g, '')
    .replace(/[\s・\-_'’]/g, '')
    .toLowerCase();
}

function isMasterBallText(text) {
  const n = String(text ?? '').normalize('NFKC');
  return n.includes('マスターボール') || n.includes('マスボ');
}

export function matchBookoffItemForCard(card, items, logicalName = '') {
  if (!card || !Array.isArray(items) || items.length === 0) {
    return null;
  }

  const targetNum = normalizeCardNumber(card.cardNumber);
  if (!targetNum) {
    return null;
  }

  const targetSet = String(card.setCode ?? '').normalize('NFKC').trim().toLowerCase();
  const targetName = normalizeNameForMatch(logicalName);
  const isCardMasterBall = card.rarity === 'MASTER_BALL';
  const targetRarity = String(card.rarity ?? '').normalize('NFKC').trim().toLowerCase();

  const matches = [];
  for (const item of items) {
    const itemNum = normalizeCardNumber(item.cardNumber);
    if (!itemNum || itemNum !== targetNum) {
      continue;
    }

    const itemIsMasterBall = isMasterBallText(item.title) || isMasterBallText(item.rarity ?? '');
    if (isCardMasterBall !== itemIsMasterBall) {
      continue;
    }

    const itemSet = String(item.setCode ?? '').normalize('NFKC').trim().toLowerCase();
    const setMatched = Boolean(targetSet && itemSet && itemSet === targetSet);

    const itemName = normalizeNameForMatch(item.title);
    const nameMatched = Boolean(
      targetName &&
        itemName &&
        (itemName === targetName ||
          itemName.includes(targetName) ||
          targetName.includes(itemName)),
    );

    if (targetName) {
      if (!nameMatched) continue;
    } else if (!setMatched) {
      continue;
    }

    const itemRarity = String(item.rarity ?? '').normalize('NFKC').trim().toLowerCase();
    const rarityExact =
      Boolean(targetRarity && itemRarity && itemRarity === targetRarity) ||
      (isCardMasterBall && itemIsMasterBall);

    matches.push({ item, rarityExact, setMatched });
  }

  if (matches.length === 0) {
    return null;
  }

  matches.sort((a, b) => {
    if (a.rarityExact !== b.rarityExact) return a.rarityExact ? -1 : 1;
    if (a.setMatched !== b.setMatched) return a.setMatched ? -1 : 1;
    return b.item.buybackPrice - a.item.buybackPrice;
  });

  return matches[0].item;
}
