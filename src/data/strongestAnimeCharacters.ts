export interface StrongestAbility {
  name: string;
  description: string;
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
}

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

export const STRONGEST_ANIME_CHARACTERS: readonly StrongestCharacterProfile[] = [
  {
    id: 'rimuru-tempest',
    name: 'リムル＝テンペスト',
    reading: 'りむる てんぺすと',
    workTitle: '転生したらスライムだった件',
    workSearchKeyword: '転生したらスライムだった件',
    archetype: '万能進化・概念操作',
    dimensionLevel: 4,
    dimensionLabel: 'Lv4：高次元・概念・終焉原理',
    axisEvaluations: {
      jpGeneralVote: '1位（86.6点・8,801人評価／2026年12月）',
      globalGeneralVote: 'Ranker 7〜10位圏内／HowStuffWorks 7位',
      jpStrictDebate: '全能神の壁上（9位同率・三次多元宇宙規模）',
      globalStrictTier: 'VSBW Tier 1-C（ライトノベル版）',
    },
    signatureAbilities: [
      {
        name: '捕食・解析と多重耐性',
        description: '敵の攻撃やスキルを吸収・解析し、圧倒的な耐性を積み上げていく攻防一体の汎用性。',
      },
      {
        name: '『虚空之神（アザトース）』＆虚無崩壊',
        description: '原作終盤で到達する規格外のエネルギーと存在消滅能力により、単純な物理防御を許さない。',
      },
      {
        name: '神智核（シエル）によるサポート',
        description: '戦闘・解析・最適化を支える強力な補佐に加え、配下・国家規模の組織力も評価対象となる。',
      },
    ],
    animeVsOriginalGap: {
      animeStatus: 'TVアニメ第4期（2026年4月開始）時点でも圧倒的だが、原作最終戦力には未到達。',
      originalPeak: '2025年11月完結の第23巻時点で、三次多元宇宙規模・時間無視の速度・原理防御の領域に到達。',
      gapSummary: 'アニメ派の印象以上に、原作終盤では国内外の厳格考察で最上位帯に入る「両立型最強」。',
    },
    weaknessesAndLimits: [
      'TVアニメ視聴範囲だけでは原作最終盤の概念・時空間スケールは描写されきっていない。',
      '全ジャンル主人公最強議論スレ上では、同じ原理防御を持つアノスや高遠夜霧と引き分けになりやすい。',
    ],
    matchupNotes: {
      favorable: '耐性・概念干渉を持たない純粋なパワー・物理主体キャラ',
      even: 'アノス・ヴォルディゴード／高遠夜霧（議論スレ上、原理防御同士）',
      unfavorable: '物語そのものを外側から書き換えるメタ超越上位勢',
    },
    latest2025To2026Topic: '原作小説が2025年11月29日発売の第23巻で完結し、2026年4月からTVアニメ第4期（分割全5クール）が放送開始。',
    overviewSummary:
      '国内の一般投票で不動の1位を誇りつつ、国内外の厳格な考察でも上位に入る稀有な「人気×考察の両立型」。単発の破壊力だけでなく多重耐性・解析力・シエルの補佐・組織力という総合力が最大の強みです。',
  },
  {
    id: 'saitama',
    name: 'サイタマ',
    reading: 'さいたま',
    workTitle: 'ワンパンマン',
    workSearchKeyword: 'ワンパンマン',
    archetype: '純粋物理・限界突破',
    dimensionLevel: 2,
    dimensionLabel: 'Lv2：純粋物理・宇宙規模破壊',
    axisEvaluations: {
      jpGeneralVote: '2位（2026年7月・リアルタイム集計とも定着）',
      globalGeneralVote: 'Ranker 1位（14.6万人超参加）／HowStuffWorks 2位',
      jpStrictDebate: '上位概念神層には届かず（描写規模ベース）',
      globalStrictTier: 'VSBW Tier 4-A〜3-B（複数太陽系〜複数銀河級）',
    },
    signatureAbilities: [
      {
        name: '一撃粉砕の純粋物理ステータス',
        description: '作中のあらゆる強敵を圧倒的な打撃・耐久力・速度で打ち砕く規格外のフィジカル。',
      },
      {
        name: '指数関数的な戦闘中成長',
        description: '強敵との戦いの中で強さが際限なく跳ね上がる成長曲線がガロウ戦で描写された。',
      },
      {
        name: 'パロディ前提の無敵感',
        description: '「どんな敵も一撃で倒すヒーロー」というコンセプトが国内外ファン投票で絶大な支持を集める。',
      },
    ],
    animeVsOriginalGap: {
      animeStatus: 'TVアニメ第3期第1クール（2025年10〜12月）放送済み。第2クールは2027年1月9日開始予定。',
      originalPeak: '原作・村田版での宇宙空間ガロウ戦により、複数太陽系〜複数銀河級の描写が確立。',
      gapSummary: 'ギャグ補正込みのファン人気と、描写実績ベースの厳格査定で最もギャップが大きい代表格。',
    },
    weaknessesAndLimits: [
      '厳格な強さ議論では「ギャグ・パロディ設定の不条理描写」は無条件には採用されない。',
      '概念操作・現実改変・宇宙消去などに対する明確な耐性描写が乏しく、規模面で多元宇宙神格に不利。',
    ],
    matchupNotes: {
      favorable: '物理耐久・通常戦闘力の土俵で戦う近接・バトル系キャラ全般',
      even: '同じ純粋物理・超高速系で耐性条件を限定したバトル',
      unfavorable: '多元宇宙消去や概念即死・物語改変を行使できる神格／メタ存在',
    },
    latest2025To2026Topic: '2025年10月〜12月にTVアニメ第3期第1クールが放送され、第2クールが2027年1月9日開始予定で再注目が継続。',
    overviewSummary:
      '海外Ranker投票で1位、国内みんなのランキングで2位に輝く「最も分かりやすい最強の象徴」。一方、厳格な強さ議論ではギャグ補正を外した描写スケール（Tier 4-A〜3-B）で査定されるため評価が大きく分かれます。',
  },
  {
    id: 'zeno',
    name: '全王',
    reading: 'ぜんおう',
    workTitle: 'ドラゴンボール超',
    workSearchKeyword: 'ドラゴンボール超',
    archetype: '宇宙・時間軸消去',
    dimensionLevel: 3,
    dimensionLabel: 'Lv3：多元宇宙・時間軸破壊',
    axisEvaluations: {
      jpGeneralVote: '3位（2026年7月・リアルタイム集計）',
      globalGeneralVote: 'Ranker 2位（19,087票／得票数順ではない集計）',
      jpStrictDebate: '多元宇宙消去の代表格（高次元・メタ勢と比較対象）',
      globalStrictTier: '海外考察で主にTier 2（一部Low 1-C〜1-A論争）',
    },
    signatureAbilities: [
      {
        name: '複数宇宙・時間軸の即時消去',
        description: '戦闘行為を介さず、気分ひとつで複数の宇宙や時間軸そのものを一瞬で消し去る絶対性。',
      },
      {
        name: '神々さえ平伏する序列頂点',
        description: '破壊神ビルスや界王神すら逆らえない『ドラゴンボール超』宇宙の最高権力者。',
      },
      {
        name: '防御・無効化の常識外性',
        description: '力の大会で敗れた宇宙を即座に消滅させるなど、作中では対処不能なルールそのもの。',
      },
    ],
    animeVsOriginalGap: {
      animeStatus: 'TVアニメ版『ドラゴンボール超』の力の大会・未来トランクス編で消去規模が明確に描写済み。',
      originalPeak: '宇宙消去の明確さゆえに日米ともにトップ3の常連。',
      gapSummary: '『ドラゴンボールDAIMA』の「超魔人ライムス」登場により、シリーズ内の序列関係が改めて議論対象に。',
    },
    weaknessesAndLimits: [
      'ゴクウブラックの異変に気づかなかった描写から「全知・遍在ではない」と海外議論で指摘される。',
      '未来トランクス世界に別の全王が存在するため「全時間軸で唯一絶対」ではない点や、純粋な戦闘技術未描写が弱点。',
    ],
    matchupNotes: {
      favorable: '宇宙消去に耐えられない単一宇宙・物理戦闘主体キャラ',
      even: '同じ多元宇宙消去クラスの神格（先手・設定範囲が焦点）',
      unfavorable: '高次元の法則神や全時間軸遍在・メタ超越存在',
    },
    latest2025To2026Topic: '『ドラゴンボールDAIMA』の超魔人ライムス登場と2026年10月15日からの『ドラゴンボール超 ビルス』配信で序列考察が活性化。',
    overviewSummary:
      '「戦わずして宇宙も時間軸も消す」分かりやすい絶対性で日米ともトップ3常連。一方、全知性や時間軸の唯一性に関する作中描写が指摘され、厳格議論ではより上位の法則神・メタ超越勢と比較されます。',
  },
  {
    id: 'son-goku',
    name: '孫悟空',
    reading: 'そん ごくう',
    workTitle: 'ドラゴンボール超',
    workSearchKeyword: 'ドラゴンボール超',
    archetype: '戦闘力・適応進化',
    dimensionLevel: 3,
    dimensionLabel: 'Lv3：多元宇宙・時間軸破壊',
    axisEvaluations: {
      jpGeneralVote: '4位（2026年7月・リアルタイム集計）',
      globalGeneralVote: 'Ranker 3位（65,664票）／HowStuffWorks 1位',
      jpStrictDebate: '全能神の壁上（17位同率／全能越え認定）',
      globalStrictTier: '海外考察で主にTier 2（一部Low 1-C論争）',
    },
    signatureAbilities: [
      {
        name: '身勝手の極意＆適応進化',
        description: '無意識での極限回避・攻撃に加え、強敵との死闘で限界を何度も突破し続ける戦闘才能。',
      },
      {
        name: '宇宙破壊級の気功と瞬間移動',
        description: 'DB大全集「無限の銀河が存在する宇宙」設定と連動した大規模破壊力・超空間移動。',
      },
      {
        name: '神龍の全能耐性（国内議論スレ基準）',
        description: '時間無視の悟空と会話・介入できる神龍の願いを上回る強さから「全能越え」と査定される。',
      },
    ],
    animeVsOriginalGap: {
      animeStatus: 'TVアニメ『ドラゴンボール超』の描写と設定書で既に宇宙・多元宇宙級のスケールが確立。',
      originalPeak: '『DAIMA』の新たな超サイヤ人4などシリーズ全体で進化が継続。',
      gapSummary: '海外では不動の王者（HowStuffWorks 1位）であり、日本の厳格スレでも予想以上に超高ランクに位置付けられる。',
    },
    weaknessesAndLimits: [
      '純粋なパワー・スピード主体であるため、多重耐性や常時即死などの概念系能力との相性が課題。',
      '国内外で「全能耐性」の定義が異なるため、コミュニティ間で評価順位が変動しやすい。',
    ],
    matchupNotes: {
      favorable: 'サイタマ等の純粋物理・宇宙未満〜銀河規模のバトルキャラ',
      even: '高火力・超高速系の神格やドラゴンボール同門上位',
      unfavorable: '常時即死・概念操作・メタ超越などパワー以外の理（ことわり）で干渉する存在',
    },
    latest2025To2026Topic: '『ドラゴンボールDAIMA』（2024〜2025年）に続き、2026年10月15日から『ドラゴンボール超 ビルス』の配信が開始。',
    overviewSummary:
      '王道バトルアニメの絶対的アイコン。一般ファン投票ではサイタマの後塵を拝する場面もあるが、厳格な描写スケール比較ではサイタマを大きく上回り、国内スレでも「全能神の壁上」に位置する怪物です。',
  },
  {
    id: 'anos-voldigoad',
    name: 'アノス・ヴォルディゴード',
    reading: 'あのす ゔぉるでぃごーど',
    workTitle: '魔王学院の不適合者',
    workSearchKeyword: '魔王学院の不適合者',
    archetype: '理滅・根源破壊',
    dimensionLevel: 4,
    dimensionLabel: 'Lv4：高次元・概念・終焉原理',
    axisEvaluations: {
      jpGeneralVote: '2021年主人公最強アンケート5位（97票）',
      globalGeneralVote: '海外パワースケーリング動画・考察で定番の上位候補',
      jpStrictDebate: '全能神の壁上（9位同率・リムルと同格評価）',
      globalStrictTier: 'VSBW Tier Low 1-C（他Wikiでは1-B〜High 1-A論争）',
    },
    signatureAbilities: [
      {
        name: '理滅剣ヴェヌズドノア',
        description: '道理・法則・運命・概念そのものを斬り伏せ、絶対的優位を覆す規格外の魔剣。',
      },
      {
        name: '根源破壊と極限の再生力',
        description: '「殺したくらいでは死なない」と象徴される通り、根源の破壊からすら蘇る異常な生存力。',
      },
      {
        name: '銀水聖海の多層構造スケール',
        description: '原作で描かれる多層世界「銀水聖海」の規模が、高次元・多元宇宙級評価の根拠になる。',
      },
    ],
    animeVsOriginalGap: {
      animeStatus: 'TVアニメ範囲でも理不尽な強さだが、多層世界「銀水聖海」の全貌は原作領域。',
      originalPeak: '原作ラノベの進行に伴い、理・運命・根源そのものをねじ伏せる最上位帯へ到達。',
      gapSummary: 'アニメ勢から見た「俺TUEEE魔王」から、考察界隈では「理滅・概念破壊の双璧」へと評価が一変する。',
    },
    weaknessesAndLimits: [
      '「銀水聖海」の次元解釈がコミュニティごとにLow 1-Cから1-B／1-Aまで大きく割れる。',
      '同じ原理防御・概念干渉を持つ上位存在（リムル・高遠夜霧等）とは決定打の比較が難航しやすい。',
    ],
    matchupNotes: {
      favorable: '物理耐久・通常魔法・単一宇宙の法則に依存する相手',
      even: 'リムル＝テンペスト／高遠夜霧（議論スレ上の原理防御組）',
      unfavorable: '次元解釈で大きく上回るメタ超越・物語操作存在',
    },
    latest2025To2026Topic: 'リムルと並ぶ「ラノベ発・概念破壊系の双璧」として2025〜2026年も国内外の比較論争の主軸に定着。',
    overviewSummary:
      'リムル＝テンペストと国内最強スレで9位同率に並ぶ暴虐の魔王。道理や運命すら無視する理滅剣ヴェヌズドノアと根源再生で、物理・魔法の前提そのものを破壊する最強候補です。',
  },
  {
    id: 'yogiri-takatou',
    name: '高遠夜霧',
    reading: 'たかとう よぎり',
    workTitle: '即死チートが最強すぎて、異世界のやつらがまるで相手にならないんですが。',
    workSearchKeyword: '即死チート',
    archetype: '概念即死・終焉原理',
    dimensionLevel: 4,
    dimensionLabel: 'Lv4：高次元・概念・終焉原理',
    axisEvaluations: {
      jpGeneralVote: 'アニメ化後に考察勢を中心に認知が急上昇',
      globalGeneralVote: 'Reddit等で2025年の格下げ論争により大注目',
      jpStrictDebate: '全能神上位の壁より上（10位・四次多元宇宙規模）',
      globalStrictTier: '2025年VSBW改訂でAP 4-A〜3-A / 2-B相当へ格下げ議論',
    },
    signatureAbilities: [
      {
        name: '常時即死×3＆不可逆の終焉',
        description: 'あらゆる存在・不死性・概念・法則すら終わらせる、回避不能の即死原理を行使する。',
      },
      {
        name: '本体「AΩ（アルファオメガ）」の遍在',
        description: '四次多元宇宙を含む入れ子構造の世界観全体と時間軸に遍在し、時間無視の速度で機能する。',
      },
      {
        name: '即死原理防御の自動展開',
        description: '殺意や攻撃意図を感知した瞬間、自動的に相手を終わらせる鉄壁のカウンター構造。',
      },
    ],
    animeVsOriginalGap: {
      animeStatus: 'TVアニメ範囲では「異世界を一方的に即死で突破する高校生」としての描写が中心。',
      originalPeak: '原作終盤で本体AΩの正体と四次多元宇宙規模の世界構造が明かされ、日本スレ最上層に到達。',
      gapSummary: '解釈・翻訳ルールの差によって日本（最上位10位）と海外VSBW（2025年格下げ）で評価が劇的に逆転した象徴例。',
    },
    weaknessesAndLimits: [
      '海外VSBWでは2025年、①「高次元」の比喩解釈、②「無限」の厳密性否定、③AP（破壊力）とHax（特殊効果）の分離により大幅格下げ議論が発生。',
      '日本スレ上でも、完全即死耐性と原理突破を併せ持つ相手には敗北する相性記録がある。',
    ],
    matchupNotes: {
      favorable: '即死・終焉原理への耐性を持たないあらゆる通常・神格キャラ',
      even: 'リムル＝テンペスト／アノス・ヴォルディゴード（原理防御同士）',
      unfavorable: '完全即死耐性＋原理突破持ち、およびメタ超越存在',
    },
    latest2025To2026Topic: '2025年の海外VSBW格下げ騒動により「採用ルールで順位が真逆になる代表格」として日米で繰り返し取り上げられている。',
    overviewSummary:
      '日本の「全ジャンル主人公最強議論スレ」で10位（全能神上位の壁より上）に位置する終焉の体現者。一方で海外VSBWでは解釈変更により評価が急落し、最強議論のルール差を象徴する存在となりました。',
  },
  {
    id: 'ultimate-madoka',
    name: '鹿目まどか（アルティメットまどか）',
    reading: 'かなめ まどか',
    workTitle: '魔法少女まどか☆マギカ',
    workSearchKeyword: '魔法少女まどか☆マギカ',
    archetype: '宇宙法則・概念化',
    dimensionLevel: 4,
    dimensionLabel: 'Lv4：高次元・概念・終焉原理',
    axisEvaluations: {
      jpGeneralVote: '定番の高次元概念ヒロインとして不動の知名度',
      globalGeneralVote: '海外考察でも「概念化ヒロイン」の代表格',
      jpStrictDebate: '全能神上位の壁より上（11位）',
      globalStrictTier: '海外考察でTier 1-C〜1-A論争（高次元概念存在）',
    },
    signatureAbilities: [
      {
        name: '「円環の理」への概念昇華',
        description: '過去・現在・未来・すべての並行宇宙の因果を書き換え、宇宙の法則そのものへと昇華。',
      },
      {
        name: '全並行宇宙規模の救済・干渉',
        description: '単一の時間軸ではなく、無限の並行世界の魔法少女の運命に同時介入できるスケール。',
      },
      {
        name: '物理的個体の超越',
        description: '肉体を持つ存在から法則化したため、通常の物理攻撃や時間攻撃が意味を成さない。',
      },
    ],
    animeVsOriginalGap: {
      animeStatus: 'TVアニメ最終話時点で既に「円環の理」へ昇華し、宇宙規模の概念存在が描写完了。',
      originalPeak: '劇場版『叛逆の物語』で悪魔ほむらによる分割支配という重要エピソードが追加。',
      gapSummary: '2026年8月28日公開の続編映画〈ワルプルギスの廻天〉により、最新の設定解釈が改めて注目されている。',
    },
    weaknessesAndLimits: [
      '劇場版『叛逆の物語』で悪魔ほむらにより人間としての記憶を引き裂かれ、一部支配された経緯がある。',
      '海外パワースケーリングでは宇宙論の範囲解釈により1-C〜1-Aの間で議論が割れる。',
    ],
    matchupNotes: {
      favorable: '物理攻撃主体や単一宇宙・時間軸に縛られるキャラクター',
      even: '暁美ほむら（悪魔ほむら）／同格の多元宇宙概念存在',
      unfavorable: '物語構造の外側から執筆・改変できるメタ超越上位勢',
    },
    latest2025To2026Topic: '正統続編『劇場版 魔法少女まどか☆マギカ〈ワルプルギスの廻天〉』が2026年8月28日に公開され、最強論争が再燃。',
    overviewSummary:
      'TVアニメ単体で「概念そのもの」へ到達した伝説的ヒロイン。日本の厳格スレで11位（全能神上位の壁より上）に君臨し、2026年の新作劇場版公開によって再び最強論の中心に返り咲きました。',
  },
  {
    id: 'featherine',
    name: 'フェザリーヌ・アウグストゥス・アウローラ',
    reading: 'ふぇざりーぬ あうぐすとぅす あうろーら',
    workTitle: 'うみねこのなく頃に',
    workSearchKeyword: 'うみねこのなく頃に',
    archetype: 'メタ超越・物語執筆',
    dimensionLevel: 5,
    dimensionLabel: 'Lv5：メタ超越・物語操作',
    axisEvaluations: {
      jpGeneralVote: 'アニメ未登場のため一般人気投票では中核外',
      globalGeneralVote: '海外最強議論ファンダムでは「ラスボス級」の代名詞',
      jpStrictDebate: '全媒体・メタ超越考察で常に最上層候補',
      globalStrictTier: '海外考察・国内全媒体考察で最上位級（Outerverse帯）',
    },
    signatureAbilities: [
      {
        name: '物語（戯曲）の執筆・改変',
        description: '下位世界の運命・設定・存在を「書かれた戯曲」として自由に執筆・上書きするメタ権能。',
      },
      {
        name: '高次元階層（R>F）の超越',
        description: '下位宇宙の無限や全能すらフィクション扱いできる、現実＞虚構（R>F）の圧倒的階層差。',
      },
      {
        name: '観測者・記録者としての絶対性',
        description: '勝敗そのものを「物語の展開」として俯瞰する立ち位置により、通常バトルの土俵を超越する。',
      },
    ],
    animeVsOriginalGap: {
      animeStatus: 'TVアニメ版には未登場（原作・CS版等に登場）。',
      originalPeak: '原作ノベルのメタ世界設定により、海外パワースケーリング最高峰の象徴として扱われる。',
      gapSummary: '「一般投票には出てこないが、専門議論では真っ先に名前が挙がる」典型的なメタ超越枠。',
    },
    weaknessesAndLimits: [
      'TVアニメ版未登場のため「アニメキャラ限定」ルールでは対象外となる。',
      '頭部に浮かぶ三日月型の記憶補助装置が自我維持の要になっている点が唯一の弱点として挙げられる。',
    ],
    matchupNotes: {
      favorable: '下位世界（物理・多元宇宙・概念）に留まる全キャラクター',
      even: '紗伊阿九斗／ロード・オブ・ナイトメア等のメタ超越上位勢',
      unfavorable: 'VSBWのTier 0（唯一絶対・一切の差異を超越）に分類される存在',
    },
    latest2025To2026Topic: '2024年のVSBW Tier改訂以降も、R>F（現実＞虚構）超越を語る上で欠かせないベンチマークとして引用され続けている。',
    overviewSummary:
      '「物語の外側から脚本を書き換える」メタ超越存在の象徴。TVアニメ未登場ながら、国内外の厳格な全媒体・パワースケーリング議論では必ず頂点付近に名を連ねる観劇の魔女です。',
  },
  {
    id: 'gojo-satoru',
    name: '五条悟',
    reading: 'ごじょう さとる',
    workTitle: '呪術廻戦',
    workSearchKeyword: '呪術廻戦',
    archetype: '空間防御・異能特化',
    dimensionLevel: 1,
    dimensionLabel: 'Lv1：壊れ異能（Hax）・規格外技術',
    axisEvaluations: {
      jpGeneralVote: '5〜6位（2026年7月5位・リアルタイム6位）',
      globalGeneralVote: 'Ranker 7〜10位圏内（FAQ記載）',
      jpStrictDebate: '破壊規模は非宇宙級だが異能（Hax）相性が話題',
      globalStrictTier: '空間防御特化Hax型（次元超越系には突破される）',
    },
    signatureAbilities: [
      {
        name: '無下限呪術（不可侵の無限障壁）',
        description: '対象との間に無限の距離を作り出し、あらゆる物理攻撃・通常技を「到達させない」絶対防御。',
      },
      {
        name: '領域展開「無量空処」',
        description: '膨大な情報を強制注入して相手の行動・思考を停止させる必中の決戦兵器。',
      },
      {
        name: '現代最強の呪術師としての総合力',
        description: '圧倒的カリスマと戦闘センス、六眼による精密呪力制御がファン投票で高い支持を獲得。',
      },
    ],
    animeVsOriginalGap: {
      animeStatus: '2026年1月8日よりTVアニメ第3期「死滅回游 前編」がスタートし再び話題沸騰。',
      originalPeak: '原作で「世界を断つ斬撃」による無下限突破が描かれ、空間切断系という明確な弱点が判明。',
      gapSummary: '物理・エネルギー系には鉄壁の相性勝ちを起こす一方、空間切断や概念操作には突破される典型的なHax型。',
    },
    weaknessesAndLimits: [
      '純粋な破壊力では惑星破壊級に遠く及ばない。',
      '空間そのものを断つ攻撃（世界を断つ斬撃）や領域の押し合い、次元超越・因果改変系には突破される。',
    ],
    matchupNotes: {
      favorable: '空間突破・概念干渉を持たない純粋な物理・近接パワー系',
      even: '両面宿儺／同格の防御・因果特化異能（ジョルノ等）',
      unfavorable: '空間切断・因果リセット・宇宙消去クラスの上位神格',
    },
    latest2025To2026Topic: '2026年1月8日からTVアニメ第3期「死滅回游 前編」が放送開始され、日米のファン投票で上位を堅持。',
    overviewSummary:
      '「攻撃が届かない」という分かりやすい壊れ異能（Hax）とカリスマ性で日米トップ10に定着する現代最強の呪術師。物理系に対する極端な相性の良さが、最強論争をいつも盛り上げる起爆剤です。',
  },
  {
    id: 'giorno-giovanna',
    name: 'ジョルノ・ジョバァーナ',
    reading: 'じょるの じょばぁーな',
    workTitle: 'ジョジョの奇妙な冒険 第5部',
    workSearchKeyword: 'ジョジョの奇妙な冒険 黄金の風',
    archetype: '因果リセット・防御特化',
    dimensionLevel: 1,
    dimensionLabel: 'Lv1：壊れ異能（Hax）・規格外技術',
    axisEvaluations: {
      jpGeneralVote: '「異能最強」系企画で常連の代表格',
      globalGeneralVote: '海外ファンダムで「GERが最強」論争の定番',
      jpStrictDebate: '破壊規模は非宇宙級・防御特化Hax枠',
      globalStrictTier: '因果リセットHax型（多元宇宙神格とは別土俵）',
    },
    signatureAbilities: [
      {
        name: 'ゴールド・エクスペリエンス・レクイエム（GER）',
        description: '相手の行動や攻撃しようとする意思そのものを「0」に還す自動発動の因果リセット。',
      },
      {
        name: '死の無限ループ',
        description: 'GERに倒された相手は「死という真実に到達できない」永遠のループへ閉じ込められる。',
      },
      {
        name: '本体を超える自律防御',
        description: '時間を吹き飛ばす能力の中でさえ自律行動できる反応性により、通常の奇襲が通じない。',
      },
    ],
    animeVsOriginalGap: {
      animeStatus: 'TVアニメ第5部『黄金の風』でGERの全貌が映像化済み。',
      originalPeak: '原作・アニメの差が小さく、純粋な「防御・無力化能力」の強さが分かりやすい。',
      gapSummary: '攻撃規模で格上の相手にも「引き分け以上」に持ち込みやすい点が海外考察でも好まれる。',
    },
    weaknessesAndLimits: [
      '物理破壊規模自体は宇宙級ではなく、あくまで防御・因果干渉特化型の異能（Hax）。',
      '因果律や物語構造そのものを外側から書き換える多元宇宙神格・メタ超越存在とは土俵が異なる。',
    ],
    matchupNotes: {
      favorable: '因果操作への耐性がない純粋パワー・近接・時間操作系',
      even: '五条悟等の防御特化Hax同士（決め手欠如で膠着しやすい）',
      unfavorable: '因果律そのものを書き換える高次元神格・メタ超越存在',
    },
    latest2025To2026Topic: '五条悟と並ぶ「壊れ異能（Hax）の二大巨頭」として、物理最強キャラ（サイタマ・悟空）への対抗論で定番引用される。',
    overviewSummary:
      '「攻撃した事実を0に戻す」ゴールド・エクスペリエンス・レクイエムによって、破壊規模を無視した相性勝負を成立させるジョジョ第5部主人公。最強議論における「Hax（異能）部門」の金字塔です。',
  },
  {
    id: 'akemi-homura',
    name: '暁美ほむら',
    reading: 'あけみ ほむら',
    workTitle: '魔法少女まどか☆マギカ',
    workSearchKeyword: '魔法少女まどか☆マギカ',
    archetype: '時間操作・宇宙法則改変',
    dimensionLevel: 4,
    dimensionLabel: 'Lv4：高次元・概念・終焉原理',
    axisEvaluations: {
      jpGeneralVote: 'まどかと並ぶシリーズ象徴キャラとして高人気',
      globalGeneralVote: '悪魔ほむら形態が海外考察で継続的に議論対象',
      jpStrictDebate: '全能神の壁上（11位同率）',
      globalStrictTier: '多元宇宙〜高次元概念改変帯で議論対象',
    },
    signatureAbilities: [
      {
        name: '時間停止＆ループによる戦術蓄積',
        description: '通常の魔法少女時代から、膨大な時間ループ経験と重火器を駆使した緻密な戦闘能力を発揮。',
      },
      {
        name: '悪魔ほむらによる「円環の理」の引き裂き',
        description: '劇場版『叛逆の物語』で神格化したまどかから人間としての記憶を切り離し、宇宙を再構築。',
      },
      {
        name: '世界全体の記憶・認知改変',
        description: '自身の望む秩序で世界を書き換える圧倒的な法則干渉力を持つ。',
      },
    ],
    animeVsOriginalGap: {
      animeStatus: 'TVアニメ版は時間停止・重火器メイン。',
      originalPeak: '劇場版『叛逆の物語』の悪魔ほむら覚醒で評価が一気に「全能神の壁上」へ急伸。',
      gapSummary: '2026年8月28日公開の〈ワルプルギスの廻天〉により、さらなる能力拡張への注目が集まっている。',
    },
    weaknessesAndLimits: [
      '悪魔ほむらの権能・世界改変の持続性や上限は劇場版続編の展開次第で解釈幅がある。',
      'まどかへの執着という人間的な動機が行動原理に直結している点も考察上よく指摘される。',
    ],
    matchupNotes: {
      favorable: '時間停止・認知改変耐性のない通常・近接バトルキャラ',
      even: 'アルティメットまどか（『叛逆の物語』での干渉実績あり）',
      unfavorable: '物語の外側に立つメタ超越存在や常時原理防御上位組',
    },
    latest2025To2026Topic: '2026年8月28日公開の劇場版『魔法少女まどか☆マギカ〈ワルプルギスの廻天〉』で最大の注目人物。',
    overviewSummary:
      'TV版の「時間停止の戦術家」から劇場版で「宇宙法則を引き裂く悪魔」へ昇華した異色の存在。日本の厳格スレでもリムル・アノスと同じ「全能神の壁上（11位同率）」にランクインしています。',
  },
  {
    id: 'anti-spiral',
    name: 'アンチスパイラル',
    reading: 'あんちすぱいらる',
    workTitle: '天元突破グレンラガン',
    workSearchKeyword: '天元突破グレンラガン',
    archetype: '高次元支配・銀河投擲',
    dimensionLevel: 3,
    dimensionLabel: 'Lv3：多元宇宙・時間軸破壊',
    axisEvaluations: {
      jpGeneralVote: 'ロボット・SFアニメ界の「規模インフレ」象徴',
      globalGeneralVote: 'HowStuffWorks 3位（2025年9月選出）',
      jpStrictDebate: '高次元多元宇宙・巨大スケールの代表格',
      globalStrictTier: '海外考察で10〜11次元に基づく高次元多元宇宙級（1-C帯）',
    },
    signatureAbilities: [
      {
        name: '10〜11次元の狭間を支配する宇宙規模',
        description: '銀河を手裏剣のように投げ合う、TVアニメ史上屈指の圧倒的な視覚的・設定的スケール。',
      },
      {
        name: '確率変動＆多元宇宙迷宮',
        description: '敵の攻撃確率を操作し、無限の可能性宇宙へ閉じ込める複合的な支配能力。',
      },
      {
        name: '対等な次元での絶望付与戦術',
        description: '自らの圧倒的優位を見せつけて進化を止めようとする高次元生命体の総意。',
      },
    ],
    animeVsOriginalGap: {
      animeStatus: 'TVアニメ最終決戦・劇場版『螺巌篇』の時点で視覚的にも設定的にも最大スケールが描写済み。',
      originalPeak: '原作媒体の差がなく、誰が見ても分かる「高次元宇宙規模の化け物」。',
      gapSummary: '海外メディア（HowStuffWorks）で3位に選ばれるなど、グローバルなスケール評価が極めて高い。',
    },
    weaknessesAndLimits: [
      '「相手に絶望を与えるため、あえて同じ土俵で戦う」精神性・プライドが敗因になった。',
      'メタ超越・物語操作レベルの概念存在（R>F）には届かない。',
    ],
    matchupNotes: {
      favorable: '物理・銀河〜宇宙未満のキャラクター全般（視覚的スケールでも圧倒）',
      even: '多元宇宙〜高次元構造を扱う神格クラス',
      unfavorable: '物語の外側から書き換えるメタ超越・終焉原理上位組',
    },
    latest2025To2026Topic: '2025年9月のHowStuffWorks選出で悟空・サイタマに次ぐ3位に入り、海外での根強い高評価を改めて証明。',
    overviewSummary:
      '「10〜11次元の支配者」としてアニメ最強論に高次元スケールの基準を持ち込んだ伝説的ボス。銀河サイズを遥かに超える視覚的インパクトで、特に海外ランキングで高く支持されています。',
  },
  {
    id: 'saiki-kusuo',
    name: '斉木楠雄',
    reading: 'さいき くすお',
    workTitle: '斉木楠雄のΨ難',
    workSearchKeyword: '斉木楠雄のΨ難',
    archetype: '万能超能力・ギャグ現実改変',
    dimensionLevel: 2,
    dimensionLabel: 'Lv2：純粋物理・宇宙規模破壊',
    axisEvaluations: {
      jpGeneralVote: '5〜6位（リアルタイム5位・2021年主人公最強2位）',
      globalGeneralVote: '万能超能力系として海外コミュニティでも人気',
      jpStrictDebate: 'ギャグ補正・世界設定改変の扱いで評価が分かれる',
      globalStrictTier: '地球〜世界規模の万能超能力（Hax多様性重視）',
    },
    signatureAbilities: [
      {
        name: 'あらゆる超能力を網羅する万能性',
        description: 'テレパシー・瞬間移動・時間巻き戻し・記憶改変など、できないことがないほどの能力の広さ。',
      },
      {
        name: '世界中の常識・物理法則への大規模干渉',
        description: '「アニメの髪色がカラフルなのは普通」というレベルで世界の前提を書き換えた実績。',
      },
      {
        name: '制御装置によるリミッター状態',
        description: '普段は頭部の制御装置で力を抑えており、外れた際の危険度が最強感を引き立てている。',
      },
    ],
    animeVsOriginalGap: {
      animeStatus: 'TVアニメシリーズで主要能力とギャグ世界改変が幅広く描写済み。',
      originalPeak: '原作完結まで「日常を壊さないために力を抑える最強主人公」という立ち位置が一貫。',
      gapSummary: '国内一般投票では五条悟と5位を争う不動の人気だが、厳格議論ではギャグ補正の線引きが焦点になる。',
    },
    weaknessesAndLimits: [
      '厳格な強さ議論ではギャグ・パロディ設定の扱いによって世界改変実績の査定が変動する。',
      '宇宙・多元宇宙を瞬時に消去する神格やメタ超越存在には規模面で及ばない。',
    ],
    matchupNotes: {
      favorable: '精神干渉・時間巻き戻しへの耐性を持たない通常戦闘キャラ',
      even: 'ギャグ・超能力ルールを許容した場合のドラえもん等',
      unfavorable: 'ギャグ補正なしの厳格ルール下での多元宇宙・概念神格',
    },
    latest2025To2026Topic: '2026年時点のみんなのランキングで五条悟と5位・6位を競り合い、国内一般人気の根強さを維持。',
    overviewSummary:
      '「万能超能力×制御装置」のロマンで国内投票トップ5〜6位をキープする超能力コメディ主人公。一般投票の強さと、厳格議論でのギャグ補正ルールの難しさを象徴する1人です。',
  },
  {
    id: 'ryomen-sukuna',
    name: '両面宿儺',
    reading: 'りょうめん すくな',
    workTitle: '呪術廻戦',
    workSearchKeyword: '呪術廻戦',
    archetype: '空間切断・呪術の極致',
    dimensionLevel: 1,
    dimensionLabel: 'Lv1：壊れ異能（Hax）・規格外技術',
    axisEvaluations: {
      jpGeneralVote: '8位（2026年7月みんなのランキング）',
      globalGeneralVote: '海外でも五条悟と並ぶ最人気ヴィラン',
      jpStrictDebate: '破壊規模は非宇宙級だが「空間切断」の突破力が注目',
      globalStrictTier: '空間切断（防御無視）を持つ技巧Hax型',
    },
    signatureAbilities: [
      {
        name: '世界を断つ斬撃（空間切断）',
        description: '対象だけでなく「存在する空間そのもの」を切断し、五条悟の無下限呪術すら突破した切り札。',
      },
      {
        name: '閉じない領域展開「伏魔御廚子」',
        description: '退路を与える縛りで範囲と威力を極大化する、呪術史上屈指の領域技術。',
      },
      {
        name: '千年の経験と異常な応用力',
        description: '他者の術式や戦況から瞬時に応用解を導き出す「呪いの王」の戦闘知能。',
      },
    ],
    animeVsOriginalGap: {
      animeStatus: 'TVアニメ第3期「死滅回游 前編」（2026年1月開始）でさらに注目度が上昇中。',
      originalPeak: '原作終盤で「空間そのものを断つ斬撃」に到達し、不可侵防御メタとして名高い。',
      gapSummary: '破壊規模ではなく「相手の防御法則をどうやって突破するか」を語る上で欠かせない代表格。',
    },
    weaknessesAndLimits: [
      '純粋な破壊規模では惑星・銀河・宇宙規模のキャラクターには大きく及ばない。',
      '超再生・根源再生・概念即死や多元宇宙レベルの攻撃には耐性面で不利。',
    ],
    matchupNotes: {
      favorable: '空間そのものの切断に弱い防御特化・不可侵系キャラ',
      even: '五条悟（作中でも極限の頂上決戦を展開）',
      unfavorable: '惑星破壊以上・根源再生・概念即死・多元宇宙規模の存在',
    },
    latest2025To2026Topic: '2026年1月の『呪術廻戦』第3期放送開始が追い風となり、みんなのランキングTOP10（8位）に定着。',
    overviewSummary:
      '国内投票8位に食い込む「呪いの王」。単なる火力ではなく「空間そのものを切る」という防御無視のブレイクスルーで、五条悟の無下限呪術を攻略した象徴的キャラクターです。',
  },
  {
    id: 'tsugikuni-yoriichi',
    name: '継国縁壱',
    reading: 'つぎくに よりいち',
    workTitle: '鬼滅の刃',
    workSearchKeyword: '鬼滅の刃',
    archetype: '極限剣技・天賦の才',
    dimensionLevel: 1,
    dimensionLabel: 'Lv1：壊れ異能（Hax）・規格外技術',
    axisEvaluations: {
      jpGeneralVote: '10位（2026年7月みんなのランキング新規ランクイン）',
      globalGeneralVote: '劇場版のヒットを背景に海外でも知名度抜群',
      jpStrictDebate: '人間・剣技の頂点だが超次元スケールは対象外',
      globalStrictTier: '純粋技巧・超人剣士枠（作品内無敵の象徴）',
    },
    signatureAbilities: [
      {
        name: '始まりの呼吸「日の呼吸」',
        description: 'すべての呼吸法の源流となる完璧な型と、鬼舞辻無惨をトラウマに陥れた圧倒的斬撃。',
      },
      {
        name: '透き通る世界＆常中・赫刀',
        description: '生来備わった極限の観察眼・身体制御により、作中の誰にも到達できない領域へ達している。',
      },
      {
        name: '作品内における「一度も敗れない絶対者」',
        description: '老衰で寿命が尽きる瞬間まで誰にも越えられなかった伝説的強さが票を集める。',
      },
    ],
    animeVsOriginalGap: {
      animeStatus: '劇場版『鬼滅の刃』無限城編 第一章（2025年7月18日公開、国内興収402億円超）の大ヒットが人気を後押し。',
      originalPeak: '原作回想で語られる無惨戦・黒死牟戦での圧倒的描写が評価の根拠。',
      gapSummary: '超能力や宇宙破壊ではないにもかかわらず、2026年投票でTOP10入りした「公開作の勢い×作中絶対感」の象徴。',
    },
    weaknessesAndLimits: [
      '現実寄りの身体能力・剣技ベースであり、魔法・エネルギー破壊・異次元能力を持つ作品とは土俵が異なる。',
      '寿命という人間的な限界を持つ。',
    ],
    matchupNotes: {
      favorable: '近接剣技・人間〜超人スケールの剣士・武闘家同士',
      even: '同じ技巧特化型の伝説級剣士（緋村剣心等とは別作品比較）',
      unfavorable: '惑星破壊・空間障壁・概念即死・超自然能力を持つ上位存在',
    },
    latest2025To2026Topic: '劇場版『鬼滅の刃』無限城編 第一章（2025年7月公開・国内興収402億円超）のメガヒットを受け2026年TOP10入り。',
    overviewSummary:
      '宇宙破壊も魔法もない中で「作品内での絶対的無敵感」と劇場版の歴史的ヒットにより2026年TOP10（10位）へ駆け上がった伝説の剣士。一般投票のトレンド反映力を示す象徴的存在です。',
  },
  {
    id: 'sung-jinwoo',
    name: '水篠旬（ソン・ジヌ）',
    reading: 'みずしの しゅん',
    workTitle: '俺だけレベルアップな件',
    workSearchKeyword: '俺だけレベルアップな件',
    archetype: '影の君主・無限成長軍勢',
    dimensionLevel: 2,
    dimensionLabel: 'Lv2：純粋物理・宇宙規模破壊',
    axisEvaluations: {
      jpGeneralVote: 'アニメ化を経て若手バトル最強候補として認知拡大',
      globalGeneralVote: '2025〜2026年の海外動画・SNSで存在感が急上昇',
      jpStrictDebate: '単独戦闘＋影の軍勢という物量×成長型で評価対象',
      globalStrictTier: '海外パワースケーリングコミュニティで注目急伸中',
    },
    signatureAbilities: [
      {
        name: '影の君主の力と「起きろ（影の抽出）」',
        description: '倒した強敵を影の兵士として蘇生・統率し、単独戦を超えた軍勢規模の戦力を構築。',
      },
      {
        name: '上限なきレベルアップ成長',
        description: '戦うたびにステータス・スキル・装備が強化され続けるRPG型成長構造。',
      },
      {
        name: '死の権能と圧倒的スピード',
        description: '高い機動性と短剣戦闘・暗殺スキルに、死を司る君主の領域が重なる二面性。',
      },
    ],
    animeVsOriginalGap: {
      animeStatus: 'TVアニメシリーズで急成長と影の軍勢の魅力が一気にグローバルへ拡散。',
      originalPeak: '原作終盤で「影の君主」としての本質に到達し、海外考察での評価レンジが大きく上昇。',
      gapSummary: '2025〜2026年の海外SNS・パワースケーリング動画で最も勢いを伸ばしている新世代最強候補の1人。',
    },
    weaknessesAndLimits: [
      '多元宇宙規模の概念操作やメタ超越（R>F）を操る古参最上位勢とはまだ階層差が議論される。',
      'TVアニメのみと原作完結時点の差が大きい。',
    ],
    matchupNotes: {
      favorable: '通常バトル・物量戦や長期成長が活きる中〜大規模バトル',
      even: '高火力スピード系や軍勢系・魔王系主人公同士',
      unfavorable: '多元宇宙消去・即死原理・物語改変クラスの上位神格',
    },
    latest2025To2026Topic: '2025〜2026年にかけて海外パワースケーリング動画やSNSで一気に存在感を高めた新世代の注目株。',
    overviewSummary:
      '「ただ一人のハンター」から「影の君主」へ駆け上がる爽快感と圧倒的スタイリッシュさで、2025〜2026年の海外最強考察でも急速に台頭している新世代の注目候補です。',
  },
];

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

export const STRONGEST_DREAM_MATCHUPS: readonly StrongestMatchupCard[] = [
  {
    id: 'rimuru-vs-anos',
    leftId: 'rimuru-tempest',
    rightId: 'anos-voldigoad',
    matchTitle: 'リムル＝テンペスト vs アノス・ヴォルディゴード',
    tagline: 'ラノベ発・理滅＆概念破壊系の頂上決戦！総合進化か暴虐の理滅剣か',
    keyBattlePoint: 'リムルの『虚空之神』・多重耐性と、アノスの理滅剣ヴェヌズドノア・根源再生のどちらが上回るか。',
    verdictsByRule: {
      jpPopularVote: 'リムル優勢（国内投票1位86.6点と圧倒的な支持基盤）',
      tvAnimeOnly: '僅差・見応え抜群（いずれもアニメ範囲で無双級の万能型）',
      jpStrictDebate: '引き分け（全ジャンル主人公最強議論スレで9位同率・原理防御同士）',
      globalVsbwTier: 'リムル微優勢（VSBW公式カテゴリ上：ラノベ版1-C vs Low 1-C／解釈幅あり）',
    },
    decisiveFactors: [
      'アノスの「銀水聖海」をどの次元スケールで解釈するか（Low 1-C〜1-B／1-Aで評価が割れる）。',
      'リムルがシエルの解析と多重耐性で理滅剣の法則破壊をどこまで捌けるか。',
      'どちらも攻撃と防御が概念・根源レベルに達しており、決着が極めてつきにくい。',
    ],
    conclusionSummary:
      '日本の厳格スレで同率9位に並ぶ永遠の好敵手。ルールを「一般投票」にすればリムルが抜け、「厳格な原理防御比較」にすれば引き分け、VSBW基準では世界観解釈が勝敗を分けます。',
  },
  {
    id: 'saitama-vs-goku',
    leftId: 'saitama',
    rightId: 'son-goku',
    matchTitle: 'サイタマ vs 孫悟空',
    tagline: '国内外で最も盛り上がる永遠のライバル！一撃無敵感か多元宇宙描写か',
    keyBattlePoint: 'サイタマの「ギャグ・パロディ設定」を許容するか、現時点の描写規模のみで比較するか。',
    verdictsByRule: {
      jpPopularVote: 'サイタマ優勢（日本2位 vs 4位、海外Rankerでも1位 vs 3位）',
      tvAnimeOnly: '孫悟空優勢（TV版時点で宇宙破壊級の攻防実績が豊富）',
      jpStrictDebate: '孫悟空圧勝（全能神の壁上・17位同率 vs 描写規模4-A〜3-B）',
      globalVsbwTier: '孫悟空優勢（主にTier 2 vs サイタマのガロウ戦査定Tier 4-A〜3-B）',
    },
    decisiveFactors: [
      'ギャグ補正を外す厳格ルールでは、宇宙空間ガロウ戦の規模とDBの無限銀河設定で明確な差が出る。',
      'サイタマの指数関数的な成長曲線が、悟空の身勝手の極意＆宇宙級一撃の前に間に合うか。',
      'ファン投票では「一度も苦戦せず倒す無敵感」を持つサイタマが悟空を上回る傾向が強い。',
    ],
    conclusionSummary:
      '「一般投票ならサイタマ、厳格な強さ議論なら孫悟空」という二層構造を最も分かりやすく体現する一戦。2027年1月開始の『ワンパンマン』第3期第2クールで描写がさらに伸びるかも注目です。',
  },
  {
    id: 'yogiri-vs-rimuru',
    leftId: 'yogiri-takatou',
    rightId: 'rimuru-tempest',
    matchTitle: '高遠夜霧 vs リムル＝テンペスト',
    tagline: '終焉の即死原理 vs 万能進化＆虚空之神！日米で評価が割れる大注目カード',
    keyBattlePoint: '高遠夜霧の「常時即死×3＆即死原理防御」を、リムルの多重耐性と虚空之神が突破できるか。',
    verdictsByRule: {
      jpPopularVote: 'リムル圧勝（国内投票不動の1位・認知度と総合力）',
      tvAnimeOnly: '好勝負（夜霧の即死は一撃必殺だが、アニメ総合規模と耐性面も焦点）',
      jpStrictDebate: '引き分け（個別考察ページ上で「原理防御同士で引き分け」と記録）',
      globalVsbwTier: 'リムル優勢（2025年のVSBW格下げ騒動で夜霧AP評価が4-A〜3-A / 2-Bへ）',
    },
    decisiveFactors: [
      '日本の厳格スレでは夜霧が「全能神上位の壁上（10位）」、リムルが「全能神の壁上（9位同率）」と僅かな壁差がある。',
      'しかし個別相性では同じ原理防御を持つため引き分け判定となっている点が奥深い。',
      '海外VSBWでは日本語の「高次元」「無限」の解釈変更により夜霧評価が大きく揺れている。',
    ],
    conclusionSummary:
      '「順位表の壁差」と「実際の能力相性（原理防御同士）」が一致しない面白さを味わえるカード。考察ルール次第で引き分け〜リムル優勢と結論が変化します。',
  },
  {
    id: 'madoka-vs-homura',
    leftId: 'ultimate-madoka',
    rightId: 'akemi-homura',
    matchTitle: 'アルティメットまどか vs 暁美ほむら（悪魔ほむら）',
    tagline: '円環の理 vs 引き裂く悪魔！2026年劇場版『ワルプルギスの廻天』で再燃する因縁対決',
    keyBattlePoint: '宇宙法則へ昇華したまどかと、『叛逆の物語』でその一部を支配したほむらの因果戦。',
    verdictsByRule: {
      jpPopularVote: '互角の伝説的ペア（2026年8月の新作劇場版公開でともに再沸騰）',
      tvAnimeOnly: 'アルティメットまどか圧勝（TV版時点は概念神 vs 時間停止魔法少女）',
      jpStrictDebate: 'アルティメットまどか微優勢（全能神上位の壁上11位 vs 全能神の壁上11位同率）',
      globalVsbwTier: '解釈待ち・僅差（『ワルプルギスの廻天』での描写・設定更新が注目）',
    },
    decisiveFactors: [
      'TV版のみなら宇宙法則そのもののまどかが格上だが、劇場版で悪魔ほむらが記憶を切り離した実績が重い。',
      'まどかの本質（円環の理）すべてを消し去ったわけではなく「一部支配」だった点も重要。',
      '2026年8月28日公開の正統続編が両者の最終序列を動かす最大イベントとなっている。',
    ],
    conclusionSummary:
      '単なる力比べではなく「祈りの法則」と「愛ゆえの反逆」がぶつかる最強論屈指のドラマチック対決。TV版限定か劇場版込みかで評価が大きく動きます。',
  },
  {
    id: 'gojo-vs-giorno',
    leftId: 'gojo-satoru',
    rightId: 'giorno-giovanna',
    matchTitle: '五条悟 vs ジョルノ・ジョバァーナ（GER）',
    tagline: '壊れ異能（Hax）界の二大巨頭！「届かない無限」vs「0に還す因果」',
    keyBattlePoint: '五条の「無下限呪術＋無量空処」と、ジョルノの「GER（行動・意思の0帰結）」のどちらが通るか。',
    verdictsByRule: {
      jpPopularVote: '五条悟優勢（みんなのランキング5〜6位・呪術廻戦3期で話題性絶大）',
      tvAnimeOnly: '膠着・GER微優勢（攻撃意思ごと0に戻す自動防御の厄介さ）',
      jpStrictDebate: '引き分け濃厚（互いに決定打が相手の絶対防御に阻まれやすい）',
      globalVsbwTier: 'GER防衛優位（非宇宙級Hax同士だが因果リセットの汎用性が高い）',
    },
    decisiveFactors: [
      '五条の「無量空処」を放つ意思や発動自体がGERに「0」へ戻されるかが最大の分岐点。',
      '一方、GER側の通常攻撃で五条の無下限呪術を突破できるかも議論が割れやすい。',
      'どちらも純粋破壊規模は惑星未満だが、物理パワー系への圧倒的相性勝ちが共通点。',
    ],
    conclusionSummary:
      'まさに「矛と盾」を超える「無効化 vs 無限距離」の異能頭脳戦。攻撃意思ごとリセットするGERの仕組み上、五条側は領域を成立させられるかが全てになります。',
  },
  {
    id: 'zeno-vs-madoka',
    leftId: 'zeno',
    rightId: 'ultimate-madoka',
    matchTitle: '全王 vs アルティメットまどか',
    tagline: '複数宇宙消去の絶対神 vs 全並行宇宙の因果法則「円環の理」',
    keyBattlePoint: '「宇宙・時間軸の物理的消去」が、肉体を超えた「宇宙法則（概念）そのもの」に届くか。',
    verdictsByRule: {
      jpPopularVote: '全王優勢（国内3位・海外Ranker 2位の圧倒的知名度）',
      tvAnimeOnly: '僅差・土俵違い（DBの視覚的消去と円環の理の概念化）',
      jpStrictDebate: 'アルティメットまどか優勢（全能神上位の壁上・概念存在としての遍在性）',
      globalVsbwTier: '論争白熱（全王Tier 2 vs まどかTier 1-C〜1-A論争）',
    },
    decisiveFactors: [
      '全王は未来トランクス世界に別個体が存在するため「全時間軸で唯一絶対」ではないと指摘される。',
      'まどかは過去・現在・未来・全並行宇宙の因果へ昇華しており、単一時間軸消去だけでは届きにくい。',
      'ただし「アニメで宇宙を消した視覚的インパクト」では全王が一般ファンに圧倒的支持を持つ。',
    ],
    conclusionSummary:
      '「王道の宇宙消去」か「魔法少女の概念昇華」か。厳格なCosmology比較では遍在する概念存在まどかが一歩リードしやすいものの、一般投票では全王が強く支持されます。',
  },
  {
    id: 'gojo-vs-saitama',
    leftId: 'gojo-satoru',
    rightId: 'saitama',
    matchTitle: '五条悟 vs サイタマ',
    tagline: '絶対に当たらない無限障壁 vs 絶対に一撃で倒すパンチ！最強議論の入門カード',
    keyBattlePoint: '圧倒的破壊力のサイタマが、無下限呪術（無限の距離）と無量空処をどう突破するか。',
    verdictsByRule: {
      jpPopularVote: 'サイタマ優勢（国内2位 vs 5〜6位、海外Ranker 1位 vs 7〜10位）',
      tvAnimeOnly: '膠着またはサイタマ優勢（ギャグ・不条理を認めるかで激変）',
      jpStrictDebate: '引き分け〜サイタマ規模優勢（空間突破描写の有無が最大の論点）',
      globalVsbwTier: '規模差はサイタマ圧倒（4-A〜3-B）だが無下限突破の条件が議論対象',
    },
    decisiveFactors: [
      '純粋破壊力では比にならない差があるが、空間を物理で割れるか・亜空間へ干渉できるかが焦点。',
      '無量空処の情報過多がサイタマにどこまで効くかもファン同士で解釈が割れる。',
      '「破壊規模」と「防御ギミック」の相性問題が最も分かりやすく学べる組み合わせ。',
    ],
    conclusionSummary:
      '単純な強さ順位ではサイタマが上でも、無下限呪術を「物理で越えられるか」で必ず白熱する名カード。まさに最強議論の醍醐味が凝縮されています。',
  },
  {
    id: 'jinwoo-vs-goku',
    leftId: 'sung-jinwoo',
    rightId: 'son-goku',
    matchTitle: '水篠旬（ソン・ジヌ） vs 孫悟空',
    tagline: '2025〜2026年海外で急浮上した新世代の影の君主 vs 不動の王道王者！',
    keyBattlePoint: '上限なきレベルアップ＆影の軍勢が、多元宇宙・無限銀河規模の悟空にどこまで迫れるか。',
    verdictsByRule: {
      jpPopularVote: '孫悟空優勢（世代を超えた圧倒的知名度と人気基盤）',
      tvAnimeOnly: '孫悟空圧勝（アニメ版時点での破壊規模差が大きい）',
      jpStrictDebate: '孫悟空優勢（全能神の壁上・17位同率の実績）',
      globalVsbwTier: '孫悟空優勢（海外SNSでは旬の伸び幅にも熱い視線）',
    },
    decisiveFactors: [
      '水篠旬は「影の君主」の死の権能と軍勢による戦術幅が大きな魅力。',
      'しかし単発火力・速度・全能耐性の規模では依然として悟空の壁が厚い。',
      '2025〜2026年の海外パワースケーリング動画では「次世代の成長株」として比較が急増中。',
    ],
    conclusionSummary:
      '現時点の総合・厳格議論では孫悟空がリードするものの、新世代ダークファンタジーの勢いを象徴する水篠旬が海外ファンダムで急速に話題を集めている注目の世代交代対決です。',
  },
  {
    id: 'anos-vs-yogiri',
    leftId: 'anos-voldigoad',
    rightId: 'yogiri-takatou',
    matchTitle: 'アノス・ヴォルディゴード vs 高遠夜霧',
    tagline: '「殺したくらいでは死なない」根源再生 vs「あらゆる不死すら終わらせる」終焉原理',
    keyBattlePoint: 'アノスの理滅剣＆根源再生を、夜霧の不可逆即死原理が完全に終わらせられるか。',
    verdictsByRule: {
      jpPopularVote: 'アノス優勢（アニメ化実績と魔王キャラ人気で先行）',
      tvAnimeOnly: '夜霧の即死vsアノスの復活（ルール設定の解釈で大きく変動）',
      jpStrictDebate: '引き分け（国内スレ個別考察上で原理防御同士・引き分け記録）',
      globalVsbwTier: 'アノス優勢（Low 1-C vs 2025年格下げ議論後の夜霧AP）',
    },
    decisiveFactors: [
      '「殺されても根源から蘇る」アノスと、「不死・蘇生概念ごと殺す」夜霧はまさに究極の盾と矛。',
      '日本の厳格スレでは互いの原理防御により引き分けとされているのが非常に象徴的。',
      '世界観（銀水聖海 vs 四次多元宇宙入れ子構造）の解釈差が勝敗見解を二分する。',
    ],
    conclusionSummary:
      '「言葉のインフレ」の極致と言えるラノベ頂上決戦。日本スレ基準では引き分け、海外VSBW基準ではアノス優勢と、評価軸によって見方が分かれる好カードです。',
  },
  {
    id: 'featherine-vs-madoka',
    leftId: 'featherine',
    rightId: 'ultimate-madoka',
    matchTitle: 'フェザリーヌ vs アルティメットまどか',
    tagline: '「物語を書く魔女」vs「宇宙の法則そのもの」——次元超越の最終境界線',
    keyBattlePoint: '高次元概念（円環の理）と、それすら「戯曲」として俯瞰するメタ超越（R>F）の階層差。',
    verdictsByRule: {
      jpPopularVote: 'アルティメットまどか圧勝（TVアニメ知名度と2026年映画の勢い）',
      tvAnimeOnly: '比較不可・まどか勝利（フェザリーヌはTVアニメ未登場）',
      jpStrictDebate: 'フェザリーヌ優勢（全媒体・メタ超越枠が概念層より上位）',
      globalVsbwTier: 'フェザリーヌ優勢（R>Fメタ超越 vs 1-C〜1-A論争帯）',
    },
    decisiveFactors: [
      '「アニメキャラ限定」か「原作ノベル・全媒体込み」かで土俵自体が変わる代表例。',
      'R>F（現実＞虚構）の階層差は、下位世界での全能や法則化をそのままフィクション扱いしてしまう。',
      'フェザリーヌの記憶補助装置という弱点を突く条件戦なら議論の余地も生まれる。',
    ],
    conclusionSummary:
      '宇宙法則にまで昇華したまどかの上をいく「物語の執筆者」という別次元の概念を理解できる頂上カード。最強議論の天井を知るための1戦です。',
  },
  {
    id: 'sukuna-vs-yoriichi',
    leftId: 'ryomen-sukuna',
    rightId: 'tsugikuni-yoriichi',
    matchTitle: '両面宿儺 vs 継国縁壱',
    tagline: '2026年国内TOP10対決！「呪いの王」の空間切断 vs 「日の呼吸」極限剣技',
    keyBattlePoint: '超自然の領域・空間切断と、一切の超常なしに鬼の頂点を追い詰めた天賦の剣技。',
    verdictsByRule: {
      jpPopularVote: '両面宿儺微優勢（みんなのランキング8位 vs 10位）',
      tvAnimeOnly: '両面宿儺優勢（伏魔御廚子・反転術式など能力幅が圧倒的）',
      jpStrictDebate: '両面宿儺優勢（空間切断・広域破壊・再生力のスケール差）',
      globalVsbwTier: '両面宿儺優勢（超自然能力込み）／純粋剣技限定なら縁壱',
    },
    decisiveFactors: [
      '2025〜2026年の『呪術廻戦』第3期と『鬼滅の刃』無限城編メガヒットが並んだ旬のTOP10対決。',
      '能力・再生・広域領域をすべて解禁すると宿儺が大きく有利。',
      '「純粋な近接技・身体制御・初撃のキレ」で比較すると縁壱の完成度も際立つ。',
    ],
    conclusionSummary:
      '宇宙破壊や概念操作ばかりではない、国内一般投票TOP10ならではの熱い和風バトル対決。総合ルールなら宿儺、純粋剣技ロマンなら縁壱が光ります。',
  },
  {
    id: 'rimuru-vs-zeno',
    leftId: 'rimuru-tempest',
    rightId: 'zeno',
    matchTitle: 'リムル＝テンペスト vs 全王',
    tagline: '国内投票1位 vs 3位！「万能・多重耐性の極致」vs「気分ひとつの宇宙消去」',
    keyBattlePoint: '全王の「複数宇宙・時間軸消去」を、原作終盤のリムルが耐性・時空間スケールで上回れるか。',
    verdictsByRule: {
      jpPopularVote: 'リムル優勢（国内投票1位 86.6点 vs 3位）',
      tvAnimeOnly: '全王優勢（TV版リムルはまだ原作最終戦力に未到達）',
      jpStrictDebate: 'リムル優勢（全能神の壁上・三次多元宇宙＆原理防御）',
      globalVsbwTier: 'リムル優勢（ラノベ版1-C vs 主にTier 2評価の全王）',
    },
    decisiveFactors: [
      'TVアニメ視聴範囲に限定すれば、戦わずに宇宙ごと消去できる全王の絶対性が勝る。',
      '原作最終盤（2025年11月完結）まで解禁すると、リムルの多重耐性・虚空之神・時間無視が上回る評価が主流。',
      '海外Ranker投票では全王2位・リムル7〜10位と日米で逆転している点も面白い。',
    ],
    conclusionSummary:
      '「TVアニメ範囲なら全王、原作完結時点ならリムル」という媒体差と、「日本投票はリムル、海外Rankerは全王」という地域差の両方を1試合で体感できる注目カードです。',
  },
];

export function getStrongestCharacterById(id: string): StrongestCharacterProfile | undefined {
  return STRONGEST_ANIME_CHARACTERS.find((c) => c.id === id);
}
