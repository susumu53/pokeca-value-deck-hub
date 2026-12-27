import fs from 'node:fs';
import path from 'node:path';

export interface BeautyCharacterProfile {
  id: string;
  name: string;
  reading: string;
  workTitle: string;
  workSearchKeyword: string;
  beautyType: string;
  charmTags: string[];
  visualHighlights: string;
  personalityAndGap: string;
  memorableAppeal: string;
  recommendedFor: string;
  overviewSummary: string;
}

export interface BeautyRankingTheme {
  id: string;
  titlePrefix: string;
  seoSubtitle: string;
  heroTitle: string;
  heroSubtitle: string;
  leadAngle: string;
  featuredCharacterIds: string[];
}

export const DEFAULT_BEAUTY_CHARACTERS_PATH = path.join(
  process.cwd(),
  'data',
  'beauty-anime-characters.json',
);

export const BEAUTY_RANKING_THEMES: readonly BeautyRankingTheme[] = [
  {
    id: 'beauty-all-time-icons',
    titlePrefix: '美人アニメキャラおすすめ厳選10選',
    seoSubtitle: 'ビジュアル・気品・ギャップで魅了する人気ヒロイン特集',
    heroTitle: '美人アニメキャラ おすすめ厳選10選',
    heroSubtitle: '作画美・気品・性格のギャップまで多角的にピックアップ（独自編集特集）',
    leadAngle:
      '「美しい」と感じる魅力は造形美だけではありません。和装の気品、幻想世界の透明感、普段の佇まいと素顔のギャップまで、思わず目を奪われる美人アニメキャラ10名を厳選して紹介します。',
    featuredCharacterIds: [
      'maomao',
      'yor-forger',
      'frieren',
      'boa-hancock',
      'kocho-shinobu',
      'asuna-yuuki',
      'kitagawa-marin',
      'hoshino-ai',
      'sakurajima-mai',
      'violet-evergarden',
    ],
  },
  {
    id: 'beauty-cool-and-elegant',
    titlePrefix: 'クールビューティー＆気品あふれる美人アニメキャラ厳選6選',
    seoSubtitle: '落ち着いた大人っぽさと芯の強さが光る名ヒロイン',
    heroTitle: 'クールビューティー＆気品美人 厳選6選',
    heroSubtitle: '静かな佇まいと揺るぎない信念で画面を惹きつけるキャラクター特集',
    leadAngle:
      '派手さではなく、凛とした空気感・知性・落ち着いた色気で魅了するクールビューティー系キャラクターを厳選。普段の冷静さからふと見せる素顔の美しさに注目です。',
    featuredCharacterIds: [
      'sakurajima-mai',
      'maomao',
      'fern-frieren',
      'frieren',
      'kocho-shinobu',
      'violet-evergarden',
    ],
  },
  {
    id: 'beauty-gap-charm',
    titlePrefix: 'ギャップが尊い美人アニメキャラ厳選6選',
    seoSubtitle: '普段の美貌と素顔・戦闘・オタク気質の落差に惹かれる',
    heroTitle: 'ギャップが尊い美人アニメキャラ 厳選6選',
    heroSubtitle: '完璧に見える美貌の裏に隠れた可愛らしさ・強さを徹底紹介',
    leadAngle:
      '思わず心をつかまれるのは、抜群のビジュアルと内面の「いい意味での裏切り」が重なる瞬間。天然・一途・情熱家など、魅力あふれるギャップ系美人6名を集めました。',
    featuredCharacterIds: [
      'yor-forger',
      'kitagawa-marin',
      'boa-hancock',
      'rem-rezero',
      'maomao',
      'hoshino-ai',
    ],
  },
  {
    id: 'beauty-fantasy-and-wa',
    titlePrefix: '幻想世界＆和装が映える美人アニメキャラ厳選6選',
    seoSubtitle: '圧倒的作画美と衣装デザインの魅力を堪能',
    heroTitle: '幻想世界＆和装が映える美人キャラ 厳選6選',
    heroSubtitle: 'ドレス・羽織・中華衣装など画面に飾りたいほどの造形美を厳選',
    leadAngle:
      '美しい光と色彩、細部まで作り込まれた衣装デザインによって「一枚の絵」のように輝くファンタジー＆和装系美人キャラクター6名をピックアップしました。',
    featuredCharacterIds: [
      'violet-evergarden',
      'frieren',
      'kocho-shinobu',
      'maomao',
      'fern-frieren',
      'asuna-yuuki',
    ],
  },
];

function isValidBeautyCharacter(raw: unknown): raw is BeautyCharacterProfile {
  if (!raw || typeof raw !== 'object') return false;
  const obj = raw as Record<string, unknown>;
  return (
    typeof obj.id === 'string' &&
    obj.id.trim().length > 0 &&
    typeof obj.name === 'string' &&
    obj.name.trim().length > 0 &&
    typeof obj.workTitle === 'string' &&
    obj.workTitle.trim().length > 0
  );
}

export function loadBeautyCharacterRegistry(
  filePath: string = DEFAULT_BEAUTY_CHARACTERS_PATH,
): { characters: BeautyCharacterProfile[] } {
  if (!fs.existsSync(filePath)) {
    return { characters: [] };
  }
  const raw = JSON.parse(fs.readFileSync(filePath, 'utf8')) as {
    characters?: unknown[];
  };
  const characters = Array.isArray(raw.characters)
    ? raw.characters.filter(isValidBeautyCharacter)
    : [];
  return { characters };
}

export function addBeautyCharacterToFile(
  character: BeautyCharacterProfile,
  filePath: string = DEFAULT_BEAUTY_CHARACTERS_PATH,
): { totalCount: number; filePath: string } {
  const id = character.id.trim();
  if (!id || !/^[a-z0-9-]+$/i.test(id)) {
    throw new Error(`キャラIDは半角英数字とハイフンのみ指定してください: ${character.id}`);
  }
  const registry = loadBeautyCharacterRegistry(filePath);
  if (registry.characters.some((c) => c.id.toLowerCase() === id.toLowerCase())) {
    throw new Error(`同じIDの美人キャラがすでに登録されています: ${id}`);
  }
  const nextCharacters = [...registry.characters, { ...character, id }];
  const dir = path.dirname(filePath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  fs.writeFileSync(
    filePath,
    `${JSON.stringify({ characters: nextCharacters }, null, 2)}\n`,
    'utf8',
  );
  return { totalCount: nextCharacters.length, filePath };
}

export function getBeautyCharacterById(
  id: string,
  characters?: readonly BeautyCharacterProfile[],
): BeautyCharacterProfile | undefined {
  const pool = characters ?? loadBeautyCharacterRegistry().characters;
  return pool.find((c) => c.id === id);
}

export const BEAUTY_ANIME_CHARACTERS: readonly BeautyCharacterProfile[] =
  loadBeautyCharacterRegistry().characters;
