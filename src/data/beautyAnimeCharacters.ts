import fs from 'node:fs';
import path from 'node:path';

export interface BeautyAxisScore {
  score: number; // integer 0..20
  comment: string;
}

export interface BeautyPageantEvaluation {
  intellect: BeautyAxisScore; // 知性（論理・専門知・スピーチ/言語化力）
  sensibility: BeautyAxisScore; // 感性（審美眼・表現力・装い/多様性受容）
  humanity: BeautyAxisScore; // 人間性（思いやり・誠実さ・社会/周囲への貢献）
  innerBeauty: BeautyAxisScore; // 内面（逆境での精神的強さ・気品・人間的深み）
  confidence: BeautyAxisScore; // 自信（立ち居振る舞い・オーラ・ステージプレゼンス）
  judgeVerdict: string; // 審査員総評（現実の国際大会に立ったら）
  improvementPoint: string; // 現実審査での課題・伸びしろ（減点要因の正直な分析）
}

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
  pageantEvaluation: BeautyPageantEvaluation;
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

export const BEAUTY_PAGEANT_CRITERIA = [
  {
    key: 'intellect',
    label: '知性',
    enLabel: 'Intellect',
    description: '論理的思考・専門知・自分の意見を言語化して伝えるスピーチ力',
    color: '#0284c7',
  },
  {
    key: 'sensibility',
    label: '感性',
    enLabel: 'Sensibility',
    description: '審美眼・表現力・ファッションや異文化・多様性を柔軟に受け入れる力',
    color: '#ec4899',
  },
  {
    key: 'humanity',
    label: '人間性',
    enLabel: 'Humanity',
    description: '思いやり・誠実さ・周囲や社会へ良い影響を与えようとする姿勢',
    color: '#0d9488',
  },
  {
    key: 'innerBeauty',
    label: '内面',
    enLabel: 'Inner Beauty',
    description: '逆境での精神的な強さ（レジリエンス）・気品・人間としての深み',
    color: '#6366f1',
  },
  {
    key: 'confidence',
    label: '自信',
    enLabel: 'Confidence',
    description: '堂々とした立ち居振る舞い・自分らしさへの誇り・ステージ上の存在感',
    color: '#d97706',
  },
] as const;

export const DEFAULT_BEAUTY_CHARACTERS_PATH = path.join(
  process.cwd(),
  'data',
  'beauty-anime-characters.json',
);

export const BEAUTY_RANKING_THEMES: readonly BeautyRankingTheme[] = [
  {
    id: 'beauty-all-time-icons',
    titlePrefix: '美人アニメキャラおすすめ厳選10選',
    seoSubtitle: '知性・感性・人間性・内面・自信で評価する人気ヒロイン',
    heroTitle: '美人アニメキャラ おすすめ厳選10選',
    heroSubtitle: 'ミス・ユニバース・ジャパンの5大審査基準を参考に各20点・計100点満点で独自採点',
    leadAngle:
      '外見の整い方だけでなく、現実の国際ミスコン（ミス・ユニバース・ジャパン）で重視される「知性・感性・人間性・内面・自信」の5軸で、アニメ界を代表する美人キャラ10名を100点満点で徹底採点します。',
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
    seoSubtitle: '知性・内面・立ち居振る舞いで高得点を叩き出す名ヒロイン',
    heroTitle: 'クールビューティー＆気品美人 厳選6選',
    heroSubtitle: '静かな佇まいと揺るぎない信念をミス・ユニバース基準100点満点で評価',
    leadAngle:
      '派手さではなく、凛とした空気感・言語化力・落ち着いた気品で審査員を惹きつけるクールビューティー系キャラクター6名を、5軸スコアとリアルな伸びしろ付きで比較します。',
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
    seoSubtitle: '普段の美貌と素顔・強さ・課題まで5軸100点満点で採点',
    heroTitle: 'ギャップが尊い美人アニメキャラ 厳選6選',
    heroSubtitle: '高得点ポイントと人間らしい減点ポイントの両面を徹底分析',
    leadAngle:
      '完璧に見えて少し抜けている、あるいは可愛らしいのに芯が誰より強い――そんな「ギャップの魅力」を、現実の審査基準（知性・感性・人間性・内面・自信）の凹凸として可視化します。',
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
    seoSubtitle: '装いの審美眼（感性）と内面の気品を100点満点で検証',
    heroTitle: '幻想世界＆和装が映える美人キャラ 厳選6選',
    heroSubtitle: 'ドレス・羽織・中華衣装の映えと人間的深みをリアル採点',
    leadAngle:
      '美しい衣装や美術作画を「感性・自信」だけで評価するのではなく、その装いにふさわしい知性・人間性・内面の強さが伴っているかまで掘り下げます。',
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

function clampAxisScore(raw: unknown, fallback = 15): number {
  const num = Number(raw);
  if (!Number.isFinite(num)) return fallback;
  return Math.max(0, Math.min(20, Math.round(num)));
}

function normalizeAxis(raw: unknown, defaultComment: string): BeautyAxisScore {
  if (raw && typeof raw === 'object') {
    const obj = raw as Record<string, unknown>;
    return {
      score: clampAxisScore(obj.score, 15),
      comment:
        typeof obj.comment === 'string' && obj.comment.trim()
          ? obj.comment.trim()
          : defaultComment,
    };
  }
  return { score: 15, comment: defaultComment };
}

export function createDefaultPageantEvaluation(
  workTitle: string,
  beautyType = '王道ヒロイン美人',
): BeautyPageantEvaluation {
  return {
    intellect: { score: 15, comment: `『${workTitle}』の物語を的確に支える判断力・理解力を備えています。` },
    sensibility: { score: 16, comment: `${beautyType}らしい印象的な表現力と装いの存在感があります。` },
    humanity: { score: 16, comment: '周囲との関係性の中で誠実さや思いやりを感じさせる人物像です。' },
    innerBeauty: { score: 16, comment: '困難な場面でも自分らしさを保つ芯の強さが見受けられます。' },
    confidence: { score: 15, comment: '画面に映える堂々とした佇まいと独特のオーラを持っています。' },
    judgeVerdict: `『${workTitle}』の世界観を体現する魅力的な候補。今後の活躍次第でさらに総合評価が伸びるタイプです。`,
    improvementPoint: '現実の国際大会基準では、社会課題に対する自身の意見の言語化や自己演出の磨き込みが伸びしろになります。',
  };
}

function normalizePageantEvaluation(
  raw: unknown,
  workTitle: string,
  beautyType: string,
): BeautyPageantEvaluation {
  const def = createDefaultPageantEvaluation(workTitle, beautyType);
  if (!raw || typeof raw !== 'object') return def;
  const obj = raw as Record<string, unknown>;
  return {
    intellect: normalizeAxis(obj.intellect, def.intellect.comment),
    sensibility: normalizeAxis(obj.sensibility, def.sensibility.comment),
    humanity: normalizeAxis(obj.humanity, def.humanity.comment),
    innerBeauty: normalizeAxis(obj.innerBeauty, def.innerBeauty.comment),
    confidence: normalizeAxis(obj.confidence, def.confidence.comment),
    judgeVerdict:
      typeof obj.judgeVerdict === 'string' && obj.judgeVerdict.trim()
        ? obj.judgeVerdict.trim()
        : def.judgeVerdict,
    improvementPoint:
      typeof obj.improvementPoint === 'string' && obj.improvementPoint.trim()
        ? obj.improvementPoint.trim()
        : def.improvementPoint,
  };
}

export function calculateBeautyTotalScore(ev: BeautyPageantEvaluation): number {
  return (
    clampAxisScore(ev.intellect.score, 0) +
    clampAxisScore(ev.sensibility.score, 0) +
    clampAxisScore(ev.humanity.score, 0) +
    clampAxisScore(ev.innerBeauty.score, 0) +
    clampAxisScore(ev.confidence.score, 0)
  );
}

export function resolveBeautyScoreRank(totalScore: number): {
  rank: 'S+' | 'S' | 'A+' | 'A' | 'B';
  label: string;
  color: string;
} {
  if (totalScore >= 93) {
    return { rank: 'S+', label: '世界大会ファイナリスト級', color: '#7c3aed' };
  }
  if (totalScore >= 88) {
    return { rank: 'S', label: '日本代表トップクラス', color: '#db2777' };
  }
  if (totalScore >= 82) {
    return { rank: 'A+', label: 'ファイナル有力候補', color: '#0284c7' };
  }
  if (totalScore >= 75) {
    return { rank: 'A', label: '個性派セミファイナリスト', color: '#0d9488' };
  }
  return { rank: 'B', label: '原石・今後の伸びしろ枠', color: '#64748b' };
}

function isValidBeautyCharacterBase(
  raw: unknown,
): raw is Omit<BeautyCharacterProfile, 'pageantEvaluation'> & {
  pageantEvaluation?: unknown;
} {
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
    ? raw.characters.filter(isValidBeautyCharacterBase).map((c) => ({
        ...c,
        pageantEvaluation: normalizePageantEvaluation(
          c.pageantEvaluation,
          c.workTitle,
          c.beautyType || '王道ヒロイン美人',
        ),
      }))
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
