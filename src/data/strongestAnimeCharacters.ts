import fs from 'node:fs';
import path from 'node:path';

export interface StrongestAbility {
  name: string;
  description: string;
}

export interface StrongestAxisScore {
  score: number; // integer 0..20
  comment: string;
}

export interface StrongestPowerEvaluation {
  scale: StrongestAxisScore; // 破壊・影響規模（Scale / AP）
  hax: StrongestAxisScore; // 異能・法則干渉（Hax / Concept）
  defense: StrongestAxisScore; // 防御・耐性・生存力（Defense）
  combatIq: StrongestAxisScore; // 速度・戦闘技術・対応力（Combat IQ）
  consistency: StrongestAxisScore; // 実績の再現性・普遍性（Consistency）
  judgeVerdict: string; // 総合査定コメント
  deductionPoint: string; // 厳格査定での減点ポイント・課題
}

export interface StrongestCharacterProfile {
  id: string;
  name: string;
  reading: string;
  workTitle: string;
  workSearchKeyword: string;
  archetype: string;
  dimensionLevel: 1 | 2 | 3 | 4 | 5;
  dimensionLabel: string;
  axisEvaluations: {
    jpGeneralVote: string;
    globalGeneralVote: string;
    jpStrictDebate: string;
    globalStrictTier: string;
  };
  signatureAbilities: StrongestAbility[];
  animeVsOriginalGap: {
    animeStatus: string;
    originalPeak: string;
    gapSummary: string;
  };
  weaknessesAndLimits: string[];
  matchupNotes: {
    favorable: string;
    even: string;
    unfavorable: string;
  };
  latest2025To2026Topic: string;
  overviewSummary: string;
  powerEvaluation: StrongestPowerEvaluation;
}

export const STRONGEST_EVALUATION_CRITERIA = [
  {
    key: 'scale',
    label: '破壊・影響規模',
    shortLabel: '規模',
    enLabel: 'Scale / AP',
    description: '都市・惑星・銀河・単一宇宙・多元宇宙・高次元（Cosmology）まで確認された最大スケール',
    color: '#e11d48',
  },
  {
    key: 'hax',
    label: '異能・法則干渉',
    shortLabel: '異能',
    enLabel: 'Hax / Concept',
    description: '空間防御・因果リセット・即死原理・理滅・物語改変など単純パワーを覆す特殊能力',
    color: '#7c3aed',
  },
  {
    key: 'defense',
    label: '防御・耐性・生存力',
    shortLabel: '防御',
    enLabel: 'Defense',
    description: '多重耐性・根源再生・原理防御・不死性など格上や初見殺しを耐え抜くタフネス',
    color: '#0d9488',
  },
  {
    key: 'combatIq',
    label: '速度・戦闘技術・対応力',
    shortLabel: '技術',
    enLabel: 'Combat IQ',
    description: '反応速度（時間無視含む）・純粋な戦闘技量・解析力や戦闘中の成長力',
    color: '#0284c7',
  },
  {
    key: 'consistency',
    label: '実績の再現性・普遍性',
    shortLabel: '普遍性',
    enLabel: 'Consistency',
    description: 'TVアニメ単体実績・ギャグ補正や翻訳解釈に左右されない評価の揺るぎなさ',
    color: '#d97706',
  },
] as const;

export interface StrongestRankingTheme {
  id: string;
  titlePrefix: string;
  seoSubtitle: string;
  heroTitle: string;
  heroSubtitle: string;
  leadAngle: string;
  focusMode:
    | 'four-axis'
    | 'five-dimensions'
    | 'hax'
    | 'cosmic-power'
    | 'anime-vs-original'
    | 'jp-vs-global-gap';
  featuredCharacterIds: string[];
  editorialPoints: Array<{ heading: string; body: string }>;
}

export interface StrongestMatchupCard {
  id: string;
  leftId: string;
  rightId: string;
  matchTitle: string;
  tagline: string;
  keyBattlePoint: string;
  verdictsByRule: {
    jpPopularVote: string;
    tvAnimeOnly: string;
    jpStrictDebate: string;
    globalVsbwTier: string;
  };
  decisiveFactors: string[];
  conclusionSummary: string;
}

export interface FourAxisRow {
  rank: string;
  jpPopular: string;
  globalRanker: string;
  howStuffWorks: string;
}

export interface VsbwTierRow {
  tierLabel: string;
  definition: string;
  examples: string;
}

export interface StrengthDimensionRow {
  level: 1 | 2 | 3 | 4 | 5;
  label: string;
  description: string;
  representative: string;
}

export const DEFAULT_STRONGEST_CHARACTERS_PATH = path.join(
  process.cwd(),
  'data',
  'strongest-anime-characters.json',
);

export const FOUR_AXIS_CONCLUSIONS = [
  {
    axis: '日本：一般ファン投票（みんなのランキング）',
    updated: '2026年12月時点（24,423人・92,790票）',
    summary:
      '1位リムル＝テンペスト（86.6点・8,801人評価）、2位サイタマ、3位全王、4位孫悟空が定着。',
  },
  {
    axis: '海外：大規模ファン投票（Ranker）',
    updated: '2025年10月更新（14.6万人超参加）',
    summary:
      '1位サイタマ、2位全王、3位孫悟空。トップ6のうち5名を『ドラゴンボール』勢が占める構成。',
  },
  {
    axis: '日本：厳格な考察（全ジャンル主人公最強議論スレ）',
    updated: '統一ルール・最大戦力査定',
    summary:
      '「全能神上位の壁」上に高遠夜霧・鹿目まどか・大十字九郎 with 旧神デモンベイン等。「全能神の壁上」でリムル・アノス・暁美ほむら・孫悟空らが競合。',
  },
  {
    axis: '海外：厳格な考察（VS Battles Wiki・メタ超越基準）',
    updated: '2024年改訂後Tiering System',
    summary:
      'Tier 0（全19項目）が頂点。High 1-A / 1-Aに紗伊阿九斗（考察上フェザリーヌやロード・オブ・ナイトメア等）。リムル（ラノベ）1-C、アノスLow 1-C。',
  },
] as const;

export const FOUR_AXIS_POPULAR_TABLE: readonly FourAxisRow[] = [
  { rank: '1位', jpPopular: 'リムル＝テンペスト（転スラ）', globalRanker: 'サイタマ（ワンパンマン）', howStuffWorks: '孫悟空（ドラゴンボール）' },
  { rank: '2位', jpPopular: 'サイタマ（ワンパンマン）', globalRanker: '全王（ドラゴンボール超）', howStuffWorks: 'サイタマ（ワンパンマン）' },
  { rank: '3位', jpPopular: '全王（ドラゴンボール超）', globalRanker: '孫悟空（ドラゴンボール）', howStuffWorks: 'アンチスパイラル（グレンラガン）' },
  { rank: '4位', jpPopular: '孫悟空（ドラゴンボール）', globalRanker: 'ビルス（ドラゴンボール超）', howStuffWorks: 'セーラームーン（美少女戦士セーラームーン）' },
  { rank: '5位', jpPopular: '五条悟（呪術廻戦）※', globalRanker: 'ゴジータ（ドラゴンボール）', howStuffWorks: 'ケンシロウ（北斗の拳）' },
  { rank: '6位', jpPopular: '斉木楠雄（斉木楠雄のΨ難）※', globalRanker: 'ベジータ（ドラゴンボール）', howStuffWorks: '影山茂夫／モブ（モブサイコ100）' },
  { rank: '7位', jpPopular: '殺せんせー（暗殺教室）', globalRanker: '7〜10位圏内（FAQ記載）：リムル', howStuffWorks: 'リムル＝テンペスト（転スラ）' },
  { rank: '8位', jpPopular: '両面宿儺（呪術廻戦）', globalRanker: 'うちはマダラ／五条悟／アーカード', howStuffWorks: '（圏外・非公開枠含む）' },
  { rank: '9位', jpPopular: 'ドラえもん（ドラえもん）', globalRanker: 'ブロリー／うちはイタチ', howStuffWorks: '殺せんせー（暗殺教室）' },
  { rank: '10位', jpPopular: '継国縁壱（鬼滅の刃）', globalRanker: '（※詳細得票数も非公開）', howStuffWorks: '緋村剣心（るろうに剣心）' },
];

export const VSBW_TIER_TABLE: readonly VsbwTierRow[] = [
  {
    tierLabel: 'Tier 0（Boundless：無限界）',
    definition: 'あらゆる階層構造・差異・変化を超越した唯一絶対の存在（原則1作品1存在）',
    examples: '全創作物で19項目（Swirl of the Root、Self-Reference ENGINE、Kim Dokja 等）',
  },
  {
    tierLabel: 'High 1-A / 1-A（Outerverse：外宇宙級）',
    definition: '物質・時空の枠組み自体を超越し、下位世界を「書かれた物語（R>F）」のように操る存在',
    examples: '紗伊阿九斗（VSBW掲載）、考察上のフェザリーヌ、ロード・オブ・ナイトメア 等',
  },
  {
    tierLabel: 'Tier 1-C 〜 1-B（高次元多元宇宙〜超宇宙級）',
    definition: '5次元以上の高次元構造や多層的な多元宇宙（銀水聖海など）に影響を及ぼす存在',
    examples: 'リムル（ラノベ版 1-C）、アノス（Low 1-C／解釈幅あり）、アルティメットまどか、アンチスパイラル',
  },
  {
    tierLabel: 'Tier 2（多元宇宙級）〜 Tier 3/4（銀河〜複数太陽系級）',
    definition: '複数宇宙・時空の消去から、銀河・星団・太陽系規模の物理破壊までの領域',
    examples: '全王・孫悟空（主にTier 2）、サイタマ（ガロウ戦計算からTier 4-A〜3-B）',
  },
];

export const FIVE_STRENGTH_DIMENSIONS: readonly StrengthDimensionRow[] = [
  {
    level: 5,
    label: 'Lv5：メタ超越・物語操作',
    description: '物質や時空の外側から物語・運命そのものを執筆・改変する最上層。',
    representative: 'フェザリーヌ／紗伊阿九斗／ロード・オブ・ナイトメア',
  },
  {
    level: 4,
    label: 'Lv4：高次元・概念・終焉原理',
    description: '多元宇宙の法則・因果・不死・概念そのものを消去・昇華・操作する領域。',
    representative: '高遠夜霧／鹿目まどか（円環の理）／リムル（原作終盤）／アノス',
  },
  {
    level: 3,
    label: 'Lv3：多元宇宙・時間軸破壊',
    description: '複数の宇宙・時間軸・高次元空間を丸ごと消去・破壊できる神格スケール。',
    representative: '全王／孫悟空（超）／アンチスパイラル',
  },
  {
    level: 2,
    label: 'Lv2：純粋物理・宇宙規模破壊',
    description: '惑星〜複数太陽系〜銀河規模の圧倒的な物理パワー・速度・成長力を持つ層。',
    representative: 'サイタマ／ビルス／ブロリー',
  },
  {
    level: 1,
    label: 'Lv1：壊れ異能（Hax）・規格外技術',
    description: '破壊規模は宇宙級でなくとも、不可侵の防御・因果リセット・極限技術で格上にも迫る層。',
    representative: '五条悟／ジョルノ（GER）／両面宿儺／継国縁壱',
  },
];

export const THREE_DEBATE_RULES = [
  {
    title: '① ギャグ補正・パロディ設定の扱い',
    body: '厳格な強さ議論では「不条理演出」を採用せず、作中の現実として確認された破壊規模・設定のみを査定します。サイタマもガロウ戦の複数太陽系〜複数銀河級で査定されることが多く、多元宇宙消去勢と差が生まれます。',
  },
  {
    title: '② 「全能」のパラドックスと世界観規模（Cosmology）',
    body: '辞書的な全能のぶつかり合いは論理的に矛盾するため、「より広い世界観（単一宇宙＜無限の並行宇宙＜高次元階層）で全能・法則改変を発揮した方が強い」というCosmology基準が採用されます。',
  },
  {
    title: '③ 「TVアニメ版」と「原作最終盤」の戦力格差',
    body: 'リムル、アノス、高遠夜霧、フェザリーヌなどは、TVアニメ範囲とライトノベル・原作ゲーム最終盤で戦力スケールが大きく異なります。比較時は基準媒体を揃えるのが鉄則です。',
  },
] as const;

export const RECENT_2025_2026_TRENDS = [
  {
    heading: '『転スラ』原作完結＆TVアニメ第4期（分割全5クール）',
    body: '原作小説が2025年11月29日発売の第23巻（累計5,600万部）で完結しリムルの最終戦力が確定。2026年4月から第4期も分割全5クール体制で始まり、国内投票首位独走の大きな追い風になっています。',
  },
  {
    heading: '『劇場版 魔法少女まどか☆マギカ〈ワルプルギスの廻天〉』公開（2026年8月）',
    body: '『叛逆の物語』の正統続編が2026年8月28日に公開され、宇宙法則そのものであるアルティメットまどかと悪魔ほむらをめぐる最強論争が再び白熱しています。',
  },
  {
    heading: '王道バトル・ダークファンタジーの大型続編ラッシュ',
    body: '『ワンパンマン』第3期（第2クールは2027年1月9日開始予定）、『呪術廻戦』第3期「死滅回游 前編」（2026年1月開始）、『BLEACH 千年血戦篇-禍進譚-』（2026年10月完結）など続編が相次ぎ、さらに『俺だけレベルアップな件』の水篠旬も海外考察で存在感を高めています。',
  },
  {
    heading: '『ドラゴンボール』世界観拡張（超魔人ライムス）',
    body: '『ドラゴンボールDAIMA』（2024年10月〜2025年2月）で大魔界の外側に多元宇宙を創造した「超魔人ライムス」が登場。2026年10月15日からの『ドラゴンボール超 ビルス』配信も含め、全王との序列考察が続いています。',
  },
] as const;

export const STRONGEST_READING_CHECKPOINTS = [
  '評価軸は「人気・無敵感」か「宇宙論スケール（Cosmology）」か？',
  '対象範囲は「TVアニメ最新話時点のみ」か「原作最終盤込み」か？',
  '「ギャグ補正（サイタマ・アラレちゃん・ドラえもん等）」と「メタ能力」をルール上どう扱うか？',
] as const;

export const STRONGEST_RANKING_THEMES: readonly StrongestRankingTheme[] = [
  {
    id: 'four-axis-2026-master',
    titlePrefix: '最強のアニメキャラランキングTOP10',
    seoSubtitle: '日米ファン投票×厳格な強さ議論4軸徹底比較【2026年最新】',
    heroTitle: '最強のアニメキャラランキング完全調査',
    heroSubtitle: 'みんなのランキング・Ranker・日本最強議論スレ・海外VSBWの4軸で「本当の最強」を比較',
    leadAngle:
      '「アニメ史上最強のキャラは誰か？」という問いに唯一の答えはありません。日本と海外の一般ファン投票、そして統一ルールに基づく専門的な強さ議論の4つの評価軸を並べ、2026年最新の勢力図を1本で徹底解剖します。',
    focusMode: 'four-axis',
    featuredCharacterIds: [
      'rimuru-tempest',
      'saitama',
      'zeno',
      'son-goku',
      'anos-voldigoad',
      'yogiri-takatou',
      'ultimate-madoka',
      'featherine',
      'gojo-satoru',
      'giorno-giovanna',
    ],
    editorialPoints: [
      {
        heading: '「人気投票1位」と「専門議論1位」が全く違う理由',
        body: '一般投票ではリムル・サイタマ・全王・悟空・五条悟など「無敵感と知名度」が重視される一方、厳格な宇宙論（Cosmology）考察ではメタ超越や多次元概念存在が頂点を占めます。',
      },
      {
        heading: 'リムル＝テンペストが「両立型」として頭一つ抜ける構図',
        body: '国内投票1位（86.6点）を堅持しつつ、日本スレ「全能神の壁上」・VSBW（ラノベ版）Tier 1-Cに入るため、どの土俵でもトップ層に顔を出す稀有な存在です。',
      },
    ],
  },
  {
    id: 'five-dimensions-and-rules',
    titlePrefix: 'なぜ最強議論は噛み合わない？',
    seoSubtitle: '「強さの5次元」とギャグ補正・全能・媒体差3大ルール徹底解説',
    heroTitle: 'アニメ強さ議論「5つの階層」完全ガイド',
    heroSubtitle: 'サイタマ vs 悟空、五条悟の無下限突破が噛み合わない構造的な理由を解き明かす',
    leadAngle:
      '「一撃で倒すサイタマ」と「宇宙を消す全王」、「攻撃が届かない五条悟」はそもそも戦っている次元が違います。強さを測る5つの階層と、専門議論の3大ルールを整理しました。',
    focusMode: 'five-dimensions',
    featuredCharacterIds: [
      'featherine',
      'yogiri-takatou',
      'ultimate-madoka',
      'zeno',
      'son-goku',
      'saitama',
      'gojo-satoru',
      'giorno-giovanna',
    ],
    editorialPoints: [
      {
        heading: '結論の前に「どのルールで比べるか」を決めるだけで議論が噛み合う',
        body: '①人気・無敵感か宇宙論か、②TVアニメのみか原作最終盤込みか、③ギャグ補正を認めるか。この3点を先に揃えるだけで、平行線の論争は驚くほど整理されます。',
      },
    ],
  },
  {
    id: 'hax-and-concept-ranking',
    titlePrefix: '異能・概念・ルール破壊系「最強アニメキャラ」ランキングTOP8',
    seoSubtitle: '破壊力だけでは勝てない“壊れ異能（Hax）”徹底比較',
    heroTitle: '異能・概念・ルール破壊系 最強TOP8',
    heroSubtitle: '不可侵・因果リセット・即死原理・理滅剣…前提ごとひっくり返す能力者たち',
    leadAngle:
      '単純なパンチ力や気功波の規模では勝てないのがアニメ最強論の面白さ。相手の攻撃を「0」に戻す・空間ごと切る・概念そのものを終わらせる異能＆概念系の代表8名を徹底比較します。',
    focusMode: 'hax',
    featuredCharacterIds: [
      'featherine',
      'yogiri-takatou',
      'rimuru-tempest',
      'anos-voldigoad',
      'ultimate-madoka',
      'akemi-homura',
      'gojo-satoru',
      'giorno-giovanna',
    ],
    editorialPoints: [
      {
        heading: '「Hax（特殊能力）」と「AP（純粋破壊力）」は別物',
        body: '五条悟やジョルノ（GER）は破壊規模こそ宇宙級ではないものの、防御・因果干渉の極みで純粋パワー系に相性勝ちします。一方、上位の概念破壊やメタ超越に対しては明確な上限もあります。',
      },
    ],
  },
  {
    id: 'pure-power-cosmic-ranking',
    titlePrefix: '純粋パワー＆宇宙破壊スケール「最強アニメキャラ」ランキングTOP8',
    seoSubtitle: '物理・銀河投擲・多元宇宙消去まで描写規模で比較',
    heroTitle: '純粋パワー＆宇宙規模 最強TOP8',
    heroSubtitle: '小細工なしで銀河・宇宙・時間軸を吹き飛ばす圧倒的スケール勢を集結',
    leadAngle:
      '概念やメタ抜きで「純粋なパワー・規模・無敵感」で選ぶなら誰が頂点か？ サイタマ、孫悟空、全王、アンチスパイラル、そして新世代の水篠旬までを最新動向付きで比較します。',
    focusMode: 'cosmic-power',
    featuredCharacterIds: [
      'zeno',
      'son-goku',
      'anti-spiral',
      'saitama',
      'sung-jinwoo',
      'rimuru-tempest',
      'ryomen-sukuna',
      'tsugikuni-yoriichi',
    ],
    editorialPoints: [
      {
        heading: '「一撃の無敵感」と「実際の破壊描写」を分けて見る',
        body: 'サイタマは海外Ranker投票1位ですが、描写ベースの厳格議論では多元宇宙規模の孫悟空や全王、10〜11次元支配のアンチスパイラルが上位に評価されるのが主流です。',
      },
    ],
  },
  {
    id: 'anime-vs-original-inflation',
    titlePrefix: 'アニメ版と原作最終盤で強さが別次元！戦力インフレ最強キャラTOP8',
    seoSubtitle: 'アニメ派が驚く原作の最終到達スケール徹底比較',
    heroTitle: 'アニメ vs 原作「戦力インフレ」TOP8',
    heroSubtitle: 'TVアニメの印象から最終巻で多次元神格へ跳ね上がるキャラクターたち',
    leadAngle:
      '「リムルやアノスって、アニメで見るよりそんなに強いの？」——その疑問の正体は媒体間の進行差です。TVアニメ範囲と原作最終盤で評価が一変する8キャラを比較します。',
    focusMode: 'anime-vs-original',
    featuredCharacterIds: [
      'rimuru-tempest',
      'anos-voldigoad',
      'yogiri-takatou',
      'featherine',
      'akemi-homura',
      'sung-jinwoo',
      'ryomen-sukuna',
      'saitama',
    ],
    editorialPoints: [
      {
        heading: '2025〜2026年の完結＆続編ラッシュでインフレ勢力図が更新中',
        body: '『転スラ』原作完結（2025年11月）＆アニメ第4期、『まどマギ〈ワルプルギスの廻天〉』（2026年8月）、『ワンパンマン』第3期などにより、アニメ派が原作スケールに追いつくタイミングが重なっています。',
      },
    ],
  },
  {
    id: 'jp-vs-global-evaluation-gap',
    titlePrefix: '日本と海外で評価が真逆！？最強アニメキャラ「評価ギャップ」徹底解剖',
    seoSubtitle: 'リムル1位vsサイタマ1位・高遠夜霧VSBW格下げ騒動まで比較',
    heroTitle: '日米で真逆！？最強キャラ評価ギャップ',
    heroSubtitle: 'みんなのランキング vs Ranker vs 日本スレ vs 海外VSBWの対照的な序列',
    leadAngle:
      '日本ではリムルが不動の1位なのに、海外Rankerではサイタマ1位・DB勢が上位独占。さらに専門考察でも高遠夜霧の評価が日米で劇的に割れました。その背景と作品受容の違いを深掘りします。',
    focusMode: 'jp-vs-global-gap',
    featuredCharacterIds: [
      'rimuru-tempest',
      'saitama',
      'yogiri-takatou',
      'son-goku',
      'zeno',
      'anti-spiral',
      'saiki-kusuo',
      'tsugikuni-yoriichi',
    ],
    editorialPoints: [
      {
        heading: '日本の「総合力・耐性重視」 vs 海外の「DB基盤＆厳密な宇宙論証明」',
        body: '日本投票では多重耐性・汎用性・組織力を含むリムルや、最新劇場版 hits（『鬼滅の刃』無限城編）が直結。海外では長年のDB人気に加え、VSBWでは翻訳解釈（比喩か幾何学次元か）が順位を左右します。',
      },
    ],
  },
];

function clampPowerScore(raw: unknown, fallback = 15): number {
  const num = Number(raw);
  if (!Number.isFinite(num)) return fallback;
  return Math.max(0, Math.min(20, Math.round(num)));
}

function normalizePowerAxis(raw: unknown, defaultComment: string): StrongestAxisScore {
  if (raw && typeof raw === 'object') {
    const obj = raw as Record<string, unknown>;
    return {
      score: clampPowerScore(obj.score, 15),
      comment:
        typeof obj.comment === 'string' && obj.comment.trim()
          ? obj.comment.trim()
          : defaultComment,
    };
  }
  return { score: 15, comment: defaultComment };
}

export function createDefaultPowerEvaluation(
  workTitle: string,
  dimensionLevel: 1 | 2 | 3 | 4 | 5 = 3,
): StrongestPowerEvaluation {
  const baseScale = dimensionLevel >= 5 ? 19 : dimensionLevel === 4 ? 17 : dimensionLevel === 3 ? 17 : dimensionLevel === 2 ? 14 : 11;
  return {
    scale: { score: baseScale, comment: `『${workTitle}』の階層設定（Lv${dimensionLevel}）を基準に査定。` },
    hax: { score: 15, comment: '作中で発揮される固有能力・法則干渉の決定力を評価。' },
    defense: { score: 15, comment: '通常の攻撃や同階層以下の技に対する生存・耐性性能。' },
    combatIq: { score: 15, comment: '実戦での状況対応力・速度・技術面を総合的に反映。' },
    consistency: { score: 15, comment: '媒体差や解釈割れを加味した再現性スコア。' },
    judgeVerdict: `『${workTitle}』を代表する有力候補。今後の描写や評価基準の整理で順位が変動するポテンシャルを備えています。`,
    deductionPoint: '採用する評価ルール（TVアニメ版限定・原作最終盤・ギャグ補正有無）によって点数が上下する余地があります。',
  };
}

function normalizePowerEvaluation(
  raw: unknown,
  workTitle: string,
  dimensionLevel: 1 | 2 | 3 | 4 | 5,
): StrongestPowerEvaluation {
  const def = createDefaultPowerEvaluation(workTitle, dimensionLevel);
  if (!raw || typeof raw !== 'object') return def;
  const obj = raw as Record<string, unknown>;
  return {
    scale: normalizePowerAxis(obj.scale, def.scale.comment),
    hax: normalizePowerAxis(obj.hax, def.hax.comment),
    defense: normalizePowerAxis(obj.defense, def.defense.comment),
    combatIq: normalizePowerAxis(obj.combatIq, def.combatIq.comment),
    consistency: normalizePowerAxis(obj.consistency, def.consistency.comment),
    judgeVerdict:
      typeof obj.judgeVerdict === 'string' && obj.judgeVerdict.trim()
        ? obj.judgeVerdict.trim()
        : def.judgeVerdict,
    deductionPoint:
      typeof obj.deductionPoint === 'string' && obj.deductionPoint.trim()
        ? obj.deductionPoint.trim()
        : def.deductionPoint,
  };
}

export function calculateStrongestTotalScore(ev: StrongestPowerEvaluation): number {
  return (
    clampPowerScore(ev.scale.score, 0) +
    clampPowerScore(ev.hax.score, 0) +
    clampPowerScore(ev.defense.score, 0) +
    clampPowerScore(ev.combatIq.score, 0) +
    clampPowerScore(ev.consistency.score, 0)
  );
}

export function resolveStrongestScoreRank(totalScore: number): {
  rank: 'S+' | 'S' | 'A+' | 'A' | 'B+' | 'B';
  label: string;
  color: string;
} {
  if (totalScore >= 93) {
    return { rank: 'S+', label: '全軸トップ・絶対王者級', color: '#7c3aed' };
  }
  if (totalScore >= 88) {
    return { rank: 'S', label: '神格・概念最上位級', color: '#4f46e5' };
  }
  if (totalScore >= 82) {
    return { rank: 'A+', label: '宇宙・異能トップ層', color: '#0284c7' };
  }
  if (totalScore >= 75) {
    return { rank: 'A', label: '規格外特化・実力上位級', color: '#0d9488' };
  }
  if (totalScore >= 65) {
    return { rank: 'B+', label: '技巧極致・作品内絶対級', color: '#d97706' };
  }
  return { rank: 'B', label: '注目候補枠', color: '#64748b' };
}

function isValidStrongestCharacterBase(
  raw: unknown,
): raw is Omit<StrongestCharacterProfile, 'powerEvaluation'> & {
  powerEvaluation?: unknown;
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

function isValidMatchupCard(raw: unknown): raw is StrongestMatchupCard {
  if (!raw || typeof raw !== 'object') return false;
  const obj = raw as Record<string, unknown>;
  return (
    typeof obj.id === 'string' &&
    obj.id.trim().length > 0 &&
    typeof obj.leftId === 'string' &&
    typeof obj.rightId === 'string'
  );
}

export function loadStrongestCharacterRegistry(
  filePath: string = DEFAULT_STRONGEST_CHARACTERS_PATH,
): { characters: StrongestCharacterProfile[]; matchups: StrongestMatchupCard[] } {
  if (!fs.existsSync(filePath)) {
    return { characters: [], matchups: [] };
  }
  const raw = JSON.parse(fs.readFileSync(filePath, 'utf8')) as {
    characters?: unknown[];
    matchups?: unknown[];
  };
  const characters = Array.isArray(raw.characters)
    ? raw.characters.filter(isValidStrongestCharacterBase).map((c) => ({
        ...c,
        powerEvaluation: normalizePowerEvaluation(
          c.powerEvaluation,
          c.workTitle,
          ([1, 2, 3, 4, 5].includes(c.dimensionLevel) ? c.dimensionLevel : 3) as 1 | 2 | 3 | 4 | 5,
        ),
      }))
    : [];
  const matchups = Array.isArray(raw.matchups)
    ? raw.matchups.filter(isValidMatchupCard)
    : [];
  return { characters, matchups };
}

export function addStrongestCharacterToFile(
  character: StrongestCharacterProfile,
  filePath: string = DEFAULT_STRONGEST_CHARACTERS_PATH,
): { totalCount: number; filePath: string } {
  const id = character.id.trim();
  if (!id || !/^[a-z0-9-]+$/i.test(id)) {
    throw new Error(`キャラIDは半角英数字とハイフンのみ指定してください: ${character.id}`);
  }
  const registry = loadStrongestCharacterRegistry(filePath);
  if (registry.characters.some((c) => c.id.toLowerCase() === id.toLowerCase())) {
    throw new Error(`同じIDの最強キャラがすでに登録されています: ${id}`);
  }
  const nextCharacters = [...registry.characters, { ...character, id }];
  const dir = path.dirname(filePath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  fs.writeFileSync(
    filePath,
    `${JSON.stringify({ characters: nextCharacters, matchups: registry.matchups }, null, 2)}\n`,
    'utf8',
  );
  return { totalCount: nextCharacters.length, filePath };
}

const initialStrongestRegistry = loadStrongestCharacterRegistry();

export const STRONGEST_ANIME_CHARACTERS: readonly StrongestCharacterProfile[] =
  initialStrongestRegistry.characters;

export const STRONGEST_DREAM_MATCHUPS: readonly StrongestMatchupCard[] =
  initialStrongestRegistry.matchups;

export function getStrongestCharacterById(
  id: string,
  characters?: readonly StrongestCharacterProfile[],
): StrongestCharacterProfile | undefined {
  const pool = characters ?? loadStrongestCharacterRegistry().characters;
  return pool.find((c) => c.id === id);
}
