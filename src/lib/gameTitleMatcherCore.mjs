const BUILTIN_GAME_DICTIONARY = [
  {
    canonicalTitle: 'モンスターハンターワイルズ',
    steamAppId: 2246340,
    high: ['モンスターハンターワイルズ', 'モンハンワイルズ', 'monster hunter wilds'],
    medium: ['モンハン', 'mhwilds'],
  },
  {
    canonicalTitle: 'ストリートファイター6',
    steamAppId: 1364780,
    high: ['ストリートファイター6', 'street fighter 6'],
    medium: ['スト6', 'sf6'],
  },
  {
    canonicalTitle: 'Minecraft',
    high: ['minecraft', 'マインクラフト'],
    medium: ['マイクラ'],
  },
  {
    canonicalTitle: 'VALORANT',
    high: ['valorant', 'ヴァロラント'],
    medium: ['ヴァロ', 'valo'],
  },
  {
    canonicalTitle: 'Apex Legends',
    steamAppId: 1172470,
    high: ['apex legends', 'エーペックスレジェンズ'],
    medium: ['apex', 'エーペックス', 'えぺ'],
  },
  {
    canonicalTitle: 'ELDEN RING',
    steamAppId: 1245620,
    high: ['elden ring', 'エルデンリング'],
    medium: ['ナイトレイン'],
  },
  {
    canonicalTitle: 'ポケットモンスター',
    high: ['ポケットモンスター', 'ポケモンsv', 'ポケモンレジェンズ', 'ポケポケ', 'ポケモンカード'],
    medium: ['ポケモン'],
  },
  {
    canonicalTitle: '原神',
    high: ['原神', 'genshin impact'],
    medium: [],
  },
  {
    canonicalTitle: 'ゼンレスゾーンゼロ',
    high: ['ゼンレスゾーンゼロ', 'zenless zone zero'],
    medium: ['ゼンゼロ'],
  },
  {
    canonicalTitle: '崩壊：スターレイル',
    high: ['崩壊：スターレイル', '崩壊スターレイル', 'honkai: star rail'],
    medium: ['スタレ'],
  },
  {
    canonicalTitle: '鳴潮',
    high: ['鳴潮', 'wuthering waves'],
    medium: [],
  },
  {
    canonicalTitle: 'スプラトゥーン3',
    high: ['スプラトゥーン3', 'splatoon 3'],
    medium: ['スプラ3', 'スプラ'],
  },
  {
    canonicalTitle: 'マリオカート',
    high: ['マリオカート', 'mario kart'],
    medium: ['マリカ'],
  },
  {
    canonicalTitle: '大乱闘スマッシュブラザーズ SPECIAL',
    high: ['スマブラsp', '大乱闘スマッシュブラザーズ'],
    medium: ['スマブラ'],
  },
  {
    canonicalTitle: 'ドラゴンクエスト',
    high: ['ドラゴンクエスト', 'dragon quest'],
    medium: ['ドラクエ'],
  },
  {
    canonicalTitle: 'ファイナルファンタジーXIV',
    steamAppId: 39210,
    high: ['ファイナルファンタジー14', 'ファイナルファンタジーxiv', 'ff14', 'ffxiv'],
    medium: [],
  },
  {
    canonicalTitle: 'League of Legends',
    high: ['league of legends', 'リーグ・オブ・レジェンド'],
    medium: ['lol'],
  },
  {
    canonicalTitle: 'Escape from Tarkov',
    high: ['escape from tarkov', 'タルコフ'],
    medium: ['eft'],
  },
  {
    canonicalTitle: 'Grand Theft Auto V',
    steamAppId: 271590,
    high: [
      'grand theft auto',
      'gta5',
      'gta online',
      'グラセフ',
      'ストグラ',
      'vcr story',
      'vcrstory',
      'vcr gta',
      'vcrgta',
    ],
    medium: ['gta'],
  },
  {
    canonicalTitle: 'Palworld / パルワールド',
    steamAppId: 1623730,
    high: ['palworld', 'パルワールド'],
    medium: [],
  },
  {
    canonicalTitle: 'Dead by Daylight',
    steamAppId: 381210,
    high: ['dead by daylight', 'デッドバイデイライト'],
    medium: ['dbd'],
  },
  {
    canonicalTitle: 'ACE COMBAT 8',
    high: ['ace combat 8', 'エースコンバット8'],
    medium: ['エースコンバット'],
  },
  {
    canonicalTitle: 'Cyberpunk 2077',
    steamAppId: 1091500,
    high: ['cyberpunk 2077', 'サイバーパンク2077'],
    medium: [],
  },
  {
    canonicalTitle: '龍が如く',
    high: ['龍が如く', 'like a dragon'],
    medium: [],
  },
  {
    canonicalTitle: 'ペルソナ',
    high: ['ペルソナ5', 'ペルソナ4', 'ペルソナ3', 'メタファー'],
    medium: ['ペルソナ'],
  },
  {
    canonicalTitle: 'ホラー・インディー特集',
    high: ['phasmophobia', 'lethal company', 'r.e.p.o.', 'repo', 'チラズアート', '8番出口'],
    medium: ['ホラゲ'],
  },
  {
    canonicalTitle: 'ゼルダの伝説',
    high: ['ゼルダの伝説', 'ティアキン', 'ブレワイ'],
    medium: ['ゼルダ'],
  },
  {
    canonicalTitle: 'あつまれ どうぶつの森',
    high: ['あつまれ どうぶつの森', 'あつ森'],
    medium: [],
  },
  {
    canonicalTitle: 'スーパーマリオ',
    high: ['スーパーマリオ', 'マリオパーティ', 'マリオメーカー'],
    medium: [],
  },
  {
    canonicalTitle: 'アーマード・コアVI',
    steamAppId: 1888160,
    high: ['アーマード・コア', 'armored core'],
    medium: ['ac6'],
  },
  {
    canonicalTitle: 'ARK',
    high: ['ark: survival', 'ark survival'],
    medium: [],
  },
  {
    canonicalTitle: 'Rust',
    steamAppId: 252490,
    high: ['rust'],
    medium: [],
  },
  {
    canonicalTitle: '7 Days to Die',
    steamAppId: 251570,
    high: ['7 days to die', '7dtd'],
    medium: [],
  },
  {
    canonicalTitle: '雀魂',
    high: ['雀魂', 'じゃんたま', 'mahjong soul'],
    medium: [],
  },
  {
    canonicalTitle: 'ブルーアーカイブ',
    high: ['ブルーアーカイブ', 'blue archive'],
    medium: ['ブルアカ'],
  },
  {
    canonicalTitle: 'ウマ娘',
    high: ['ウマ娘'],
    medium: [],
  },
  {
    canonicalTitle: '勝利の女神：NIKKE',
    high: ['勝利の女神', 'nikke'],
    medium: [],
  },
  {
    canonicalTitle: 'Counter-Strike 2',
    steamAppId: 730,
    high: ['counter-strike', 'cs2'],
    medium: [],
  },
  {
    canonicalTitle: 'Fortnite',
    high: ['fortnite', 'フォートナイト'],
    medium: [],
  },
  {
    canonicalTitle: 'Overwatch 2',
    steamAppId: 2357570,
    high: ['overwatch', 'オーバーウォッチ'],
    medium: ['ow2'],
  },
  {
    canonicalTitle: 'Path of Exile 2',
    steamAppId: 2694490,
    high: ['path of exile 2', 'poe2'],
    medium: [],
  },
  {
    canonicalTitle: 'Marvel Rivals',
    steamAppId: 2767030,
    high: ['marvel rivals', 'マーベルライバルズ'],
    medium: [],
  },
  {
    canonicalTitle: 'PUBG: BATTLEGROUNDS',
    steamAppId: 578080,
    high: ['pubg'],
    medium: [],
  },
  {
    canonicalTitle: 'Shadowverse',
    high: ['shadowverse', 'シャドウバース'],
    medium: ['シャドバ'],
  },
  {
    canonicalTitle: '桃太郎電鉄',
    high: ['桃太郎電鉄', '桃鉄'],
    medium: [],
  },
  {
    canonicalTitle: '学園アイドルマスター',
    high: ['学園アイドルマスター', '学マス'],
    medium: [],
  },
  {
    canonicalTitle: 'TCG Card Shop Simulator',
    steamAppId: 3070070,
    high: ['tcg card shop simulator'],
    medium: [],
  },
  {
    canonicalTitle: 'Supermarket Simulator',
    steamAppId: 2670630,
    high: ['supermarket simulator'],
    medium: [],
  },
  {
    canonicalTitle: 'Buckshot Roulette',
    steamAppId: 2835570,
    high: ['buckshot roulette'],
    medium: [],
  },
];

function normalizeForMatch(text) {
  return String(text || '')
    .normalize('NFKC')
    .toLowerCase()
    .trim();
}

function matchesKeywordSafely(haystack, keyword) {
  const kw = normalizeForMatch(keyword);
  if (!kw || kw.length < 2) return false;
  if (/^[a-z0-9.: -]+$/.test(kw) && kw.length <= 4) {
    const escaped = kw.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const re = new RegExp(`(?:^|[^a-z0-9])${escaped}(?:$|[^a-z0-9])`, 'i');
    return re.test(haystack);
  }
  return haystack.includes(kw);
}

export function matchGameTitleFromText(text, extraTitles = []) {
  const haystack = normalizeForMatch(text);
  if (!haystack) return null;

  // Prefer dynamic live Steam titles (>= 4 chars) first
  const sortedExtra = [...extraTitles]
    .filter((item) => item && typeof item.name === 'string' && normalizeForMatch(item.name).length >= 4)
    .sort((a, b) => b.name.length - a.name.length);

  for (const extra of sortedExtra) {
    const normName = normalizeForMatch(extra.name);
    if (matchesKeywordSafely(haystack, normName)) {
      return {
        canonicalTitle: extra.name.trim(),
        matchedKeyword: extra.name.trim(),
        ...(extra.appId ? { steamAppId: Number(extra.appId) } : {}),
        confidence: 'high',
      };
    }
  }

  for (const entry of BUILTIN_GAME_DICTIONARY) {
    for (const kw of entry.high) {
      if (matchesKeywordSafely(haystack, kw)) {
        return {
          canonicalTitle: entry.canonicalTitle,
          matchedKeyword: kw,
          ...(entry.steamAppId ? { steamAppId: entry.steamAppId } : {}),
          confidence: 'high',
        };
      }
    }
  }

  for (const entry of BUILTIN_GAME_DICTIONARY) {
    for (const kw of entry.medium) {
      if (matchesKeywordSafely(haystack, kw)) {
        return {
          canonicalTitle: entry.canonicalTitle,
          matchedKeyword: kw,
          ...(entry.steamAppId ? { steamAppId: entry.steamAppId } : {}),
          confidence: 'medium',
        };
      }
    }
  }

  return null;
}
