export interface DeckRoleGroup {
  roleLabel: string;
  roleDescription: string;
  cardIds: string[];
  rationale: string;
}

export interface DeckExcludedCard {
  cardName: string;
  cardStrength: string;
  exclusionReason: string;
  swapCondition: string;
}

export interface DeckOpeningGoals {
  mandatory: string;
  conditional: string;
  ideal: string;
  lowRollCare: string;
}

export interface DeckMatchupPlan {
  categoryName: string;
  representativeDecks: string;
  favorability: '有利' | '微有利' | '五分' | '微不利' | '不利';
  preferredTurnOrder: '先攻' | '後攻' | 'どちらでも可';
  sidePlan: string;
  winCondition: string;
  loseConditionAndCare: string;
}

export interface DeckGuideBlueprint {
  slug: string;
  targetAudience: string;
  assumedMeta: string;
  conceptSummary: string;
  deckAxis: string;
  buildEvolution: string;
  balanceNote: string;
  roleGroups: DeckRoleGroup[];
  excludedCards: DeckExcludedCard[];
  turnOrderPreference: '先攻' | '後攻';
  turnOrderReason: string;
  fallbackTurnOrderPlan: string;
  idealStarters: string[];
  avoidStarters: string[];
  basicPokemonCount: number;
  hitCardGroupLabel: string;
  hitCardIds: string[];
  comboReference?: {
    labelA: string;
    copiesA: number;
    labelB: string;
    copiesB: number;
    note: string;
  };
  openingGoals: DeckOpeningGoals;
  offenseSidePlan: string;
  defenseSidePush: string;
  coreResourceManagement: string;
  losingConditionCare: string;
  handDisruptionStrategy: string;
  matchups: DeckMatchupPlan[];
}

export const DECK_GUIDE_BLUEPRINTS: Record<string, DeckGuideBlueprint> = {
  'dragapult-ex': {
    slug: 'dragapult-ex',
    targetAudience: '競技志向（シティリーグ・CL入賞狙い／コスパ重視の初競技層にも推奨）',
    assumedMeta: 'スタンダード（H・I・Jレギュレーション）高速アグロと2進化混在環境',
    conceptSummary:
      'ドロンチの縦引きで盤面を整え、カースドボムとファントムダイブのダメカン同時乗せで複数サイド一気取りを決める環境筆頭構築。',
    deckAxis: '超・炎2軸（ドラパルトex＋ヨノワールライン）',
    buildEvolution:
      '初期はネオアッパーエネルギー等で瞬間打点を追う型も試されましたが、中盤以降の再現性と非ルール盤面への圧力から、きらめく結晶＋ボムライン厚めの安定縦引き型へ収束しています。',
    balanceNote:
      'ポケモン20枚・グッズ/どうぐ20枚・サポート11枚・スタジアム2枚・エネルギー7枚。エネルギー現物を7枚に抑えつつ、ドロンチの「ていさつしれい」と大地の器・アカマツ・きらめく結晶で必要色へ到達する設計です。',
    roleGroups: [
      {
        roleLabel: '主戦術（メインアタッカー＆ボムライン）',
        roleDescription: 'ファントムダイブ＋カースドボムで試合を決める核',
        cardIds: ['dorameshiya', 'doronchi', 'dragapult-ex', 'yomawaru', 'samayouru', 'yonoir'],
        rationale:
          '進化前ドラメシヤ・ドロンチは4枚採用で1枚サイド落ち（35.15%）を許容しつつ毎ターン山札を掘り、フィニッシャーのドラパルトexは3枚（全落ち0.06%）で枠を節約。ヨノワールラインは2-1-2で複数回のボム起動と回収を見据えています。',
      },
      {
        roleLabel: '妨害・システム・ピン刺しメタ枠',
        roleDescription: '序盤の遅延と中終盤の逆転補助',
        cardIds: ['budew', 'fezandipiti-ex', 'latias-ex', 'hawlucha'],
        rationale:
          'いずれも1枚採用（サイド落ち率10.00%）のため、落ちても別ルートで代替可能な補助枠として割り切っています。スボミーは後攻1Tのむずむずかふんで時間を稼ぎ、ルチャブルはファントムダイブの確定数調整に機能します。',
      },
      {
        roleLabel: '足回り・回収・エネルギー',
        roleDescription: '展開・サーチ・手札干渉・ワザ起動の安定基盤',
        cardIds: [
          'buddy-buddy-poffin',
          'ultra-ball',
          'rare-candy',
          'night-stretcher',
          'counter-catcher',
          'sparkling-crystal',
          'rescue-board',
          'earthen-vessel',
          'iono',
          'arven',
          'boss-orders',
          'crispin',
          'jamming-tower',
          'basic-fire-energy',
          'basic-psychic-energy',
          'luminous-energy',
        ],
        rationale:
          'ポフィン4枚＋ハイパーボール4枚で序盤のたね展開を担保し、夜のタンカ3枚は倒されたボムラインや基本エネを即回収するために厚めに確保。ジャミングタワー2枚で相手のHP底上げや封印石系を無力化します。',
      },
    ],
    excludedCards: [
      {
        cardName: 'ネオアッパーエネルギー（ACE SPEC）',
        cardStrength: 'エネルギー1枚手貼りで即ファントムダイブを起動できる爆発力',
        exclusionReason:
          '特殊エネルギーゆえにペパーからサーチできず、ジャミングタワー下でも効果は残る反面、序盤の安定展開にはきらめく結晶＋アカマツの方が再現性が高いため見送りました。',
        swapCondition: '環境でグッズロックやジャミングタワーの採用率が急増し、結晶が機能しづらい場合は入れ替え候補になります。',
      },
      {
        cardName: 'アンフェアスタンプ（ACE SPEC）',
        cardStrength: 'きぜつ返しで相手の手札を2枚に絞る強烈な逆転性能',
        exclusionReason:
          'ナンジャモ4枚とカウンターキャッチャー2枚で逆転手段を確保済みであり、手貼り1回での即起動を優先してきらめく結晶を採用しています。',
        swapCondition: 'たねアグロ対面で1ターンの足止めが必須と感じる環境なら結晶との選択になります。',
      },
    ],
    turnOrderPreference: '先攻',
    turnOrderReason:
      '2進化主体であるため、先攻2ターン目にドロンチ進化＋ふしぎなアメ経由でドラパルトexを起動し、相手の進化前を先に刈り取る展開が最も勝率に直結するためです。',
    fallbackTurnOrderPlan:
      '後攻になった場合は「スボミーのむずむずかふん」を宣言して相手のグッズ展開・ふしぎなアメ進化を1ターン遅らせ、実質的な先後入れ替えを狙います。',
    idealStarters: ['ドラメシヤ', 'スボミー（後攻時）', 'ヨマワル'],
    avoidStarters: ['キチキギスex', 'ルチャブル'],
    basicPokemonCount: 10,
    hitCardGroupLabel: '1T目にドラメシヤへ触れる札（ドラメシヤ4＋ポフィン4＋ハイパーボール4）',
    hitCardIds: ['dorameshiya', 'buddy-buddy-poffin', 'ultra-ball'],
    comboReference: {
      labelA: 'ペパー / ふしぎなアメ系サーチ',
      copiesA: 6,
      labelB: 'ドラメシヤ接触札',
      copiesB: 12,
      note: '先攻2Tの即進化ルートは「2枚同時」が必要なため上振れ寄り。基本はドロンチ複数展開を優先します。',
    },
    openingGoals: {
      mandatory: '1ターン目にドラメシヤを最低2体場へ並べ、次ターン倒されてもドロンチ進化が途切れない状態を作る。',
      conditional: '後攻または相手が2進化対面なら、ヨマワルを1体添えておき中盤のカースドボム圧力を準備する。',
      ideal: 'ドラメシヤ3体＋ヨマワル展開＋手貼り1回、後攻ならスボミーでグッズロック宣言まで完了。',
      lowRollCare: '進化先やエネが引けない時は、緊急ボードやスボミーで時間を稼ぎ、ドロンチのていさつしれいから縦引き回復を待ちます。',
    },
    offenseSidePlan: '2-2-2 または 2-4（ファントムダイブ＋ボムで2面同時取りして一気に4〜6枚奪取）',
    defenseSidePush: '1-1-2-2（序盤はスボミーやヨマワルを挟み、ドラパルトexを2体倒される前にゲームを畳む）',
    coreResourceManagement:
      '基本炎・超エネルギー計6枚＋ルミナス1枚の合計7枚が最重要リソース。ワザ3回分（6エネ）＋サイド落ち1枚余裕で計算し、夜のタンカ3枚をボム再利用とエネ回収のどちらに切るか見極めます。',
    losingConditionCare:
      'HP210のキチキギスexやラティアスexは相手の2-2-2プランの標的になりやすいため、アグロ対面では手札が十分回っているなら安易にベンチへ出さない判断が重要です。',
    handDisruptionStrategy:
      'カースドボムで自らサイドを相手へ渡す性質上、相手サイド残り2〜3枚のタイミングでナンジャモ＋カウンターキャッチャーを重ねがけすると解決率が大きく下がります。',
    matchups: [
      {
        categoryName: 'vs ルール持ちたねアグロ（タケルライコex等）',
        representativeDecks: 'タケルライコex / メガガルーラex',
        favorability: '五分',
        preferredTurnOrder: '後攻',
        sidePlan: '1-2-2-2 を押し付けつつ、ボム＋ファントムダイブでシステムex2面同時取りを狙う',
        winCondition: '序盤にスボミーでグッズを止め、中盤にナンジャモ＋カースドボム＋カウンターキャッチャーで要求札を跳ね上げる。',
        loseConditionAndCare: 'キチキギスex・ラティアスexを並べて先行2-2-2で走り切られること。非ルール盤面を挟んで相手のサイド進行をずらします。',
      },
      {
        categoryName: 'vs 2進化高HP系統（リザードン・ミラー等）',
        representativeDecks: 'ドラパルトミラー / メガリザードン系',
        favorability: '微有利',
        preferredTurnOrder: '先攻',
        sidePlan: '2-2-2（ボム＋ファントムダイブで相手の進化前システムを枯らす）',
        winCondition: '先にドロンチを複数立てて山札を掘り、ヨノワール絡みの同時取りで主導権を握る。',
        loseConditionAndCare: '相手のボムによる逆転同時取り。ベンチのHP60〜70ラインは必要以上に複数並べず、進化を優先します。',
      },
      {
        categoryName: 'vs コントロール・闘高耐久（メガルカリオex・ゾロアーク等）',
        representativeDecks: 'Nのゾロアークex / メガルカリオex',
        favorability: '微不利',
        preferredTurnOrder: '先攻',
        sidePlan: 'ボム50/130＋ファントム200を合わせて高HPを一撃圏内へ押し込む',
        winCondition: 'ルチャブル＋ボムで打点ラインを330〜340まで引き上げ、メインexを1撃で突破する。',
        loseConditionAndCare: '悪弱点のドラパルト側がゾロアーク系に一撃で返される展開や、逃げ縛り。ルミナス・結晶の温存と入れ替え手段を切らさないようにします。',
      },
    ],
  },

  'raging-bolt-ogerpon': {
    slug: 'raging-bolt-ogerpon',
    targetAudience: '攻撃的ビートダウン好き・CL/シティリーグで先行逃げ切りを狙う競技層',
    assumedMeta: 'スタンダード（H・I・Jレギュレーション）',
    conceptSummary:
      'オーリム博士の気迫とみどりのまいで場へエネを集め、1ターン目から350超の青天井火力で相手のexを一撃突破する高速アグロ。',
    deckAxis: '草・雷・闘3色バレット（たねポケモン中心）',
    buildEvolution:
      '単なる直線アグロから、ヨルノズク（ほうせきさがし）＋ゼロの大空洞を搭載することで、終盤のナンジャモ後も確実にプライムキャッチャーやオーリムへ届く対応力を獲得しました。',
    balanceNote:
      'ポケモン16枚（うちたね14枚）・グッズ/どうぐ19枚・サポート9枚・スタジアム3枚・エネルギー13枚。毎ターンきょくらいごうでエネをトラッシュするため、エネルギー13枚＋夜のタンカ/エネルギー回収の継戦構成です。',
    roleGroups: [
      {
        roleLabel: '主戦術（メインアタッカー＆エネ加速）',
        roleDescription: 'きょくらいごうの打点生成と手札補充の二本柱',
        cardIds: ['raging-bolt-ex', 'ogerpon-teal-ex', 'professor-sadas-vitality'],
        rationale:
          '核となるタケルライコex・オーガポン みどりのめんex・オーリム博士の気迫はいずれも4枚採用（初手8枚到達率44.48%、2枚以上サイド落ち4.63%）。序盤から終盤まで途切れず連打するためのフル投入です。',
      },
      {
        roleLabel: '展開システム＆終盤解決ライン',
        roleDescription: '1T目爆発と終盤手札干渉ケアの両立',
        cardIds: ['hoothoot', 'noctowl', 'squawkabilly-ex', 'fezandipiti-ex', 'latias-ex', 'slither-wing'],
        rationale:
          'ホーホー・ヨルノズクを2-2で採用し全落ち（0.85%）を防ぎつつ、テラスタル（オーガポンex）条件を満たして確定2枚サーチ。チヲハウハネ1枚（サイド落ち10.00%）は非ルールアタッカー兼闘弱点対策枠です。',
      },
      {
        roleLabel: 'サーチ・入れ替え・エネルギー群',
        roleDescription: '1T目のエネ供給と呼び出しフィニッシュ',
        cardIds: [
          'nest-ball',
          'ultra-ball',
          'earthen-vessel',
          'energy-retrieval',
          'night-stretcher',
          'prime-catcher',
          'pokemon-catcher',
          'bravery-charm',
          'iono',
          'boss-orders',
          'crispin',
          'area-zero-underdepths',
          'basic-grass-energy',
          'basic-lightning-energy',
          'basic-fighting-energy',
        ],
        rationale:
          '大地の器4枚で草・雷・闘をトラッシュへ送りオーリムの受け皿を作り、プライムキャッチャー＋ボスの指令2枚＋ポケモンキャッチャー1枚でベンチ呼び出し手段を4枚体制にしています。',
      },
    ],
    excludedCards: [
      {
        cardName: 'トレッキングシューズ',
        cardStrength: '山札を圧縮しオーリム博士の気迫へ近づける無償ドロー',
        exclusionReason:
          'ゼロの大空洞＋ヨルノズク採用により「確定サーチで必要札を抜く」比重が高まり、ランダム1ドローよりエネルギー回収や勇気のおまもりに枠を譲りました。',
        swapCondition: 'ヨルノズクを不採用にしてより純粋な1T特化型へ寄せる場合に再採用候補になります。',
      },
      {
        cardName: 'ともだちてちょう',
        cardStrength: '終盤にオーリム博士の気迫やボスの指令を山札へ戻せる',
        exclusionReason:
          '試合テンポが速く5〜6ターンで決着することが多いため、オーリム4枚＋アカマツ1枚の総数で足りるケースが多く枠を圧縮しました。',
        swapCondition: 'コントロール・LO系統や超ロングゲームが増えた場合にピン刺し候補となります。',
      },
    ],
    turnOrderPreference: '後攻',
    turnOrderReason:
      '後攻1ターン目からオーリム博士の気迫＋イキリンコex「イキリテイク」＋みどりのまいを絡め、相手のたねexをワンパンしてサイド2枚を先行できるのが最大の強みだからです。',
    fallbackTurnOrderPlan:
      '先攻を取らされた場合はイキリンコexで手札を回して盤面にエネを2〜3枚溜め、先攻2ターン目に確実にサイド2枚を先制する構えを作ります。',
    idealStarters: ['タケルライコex', 'オーガポン みどりのめんex', 'ラティアスex'],
    avoidStarters: ['ホーホー（逃げ手段がない時）', 'キチキギスex'],
    basicPokemonCount: 14,
    hitCardGroupLabel: '1T目に主力たねへ触れる札（ライコ4＋オーガポン4＋ネスト4＋ハイパー3）',
    hitCardIds: ['raging-bolt-ex', 'ogerpon-teal-ex', 'nest-ball', 'ultra-ball'],
    comboReference: {
      labelA: 'オーリム博士の気迫',
      copiesA: 4,
      labelB: '大地の器',
      copiesB: 4,
      note: '4枚×4枚の同時初手率は14.54%。大地の器が引けない時はみどりのまい＋イキリテイクで後から引きに行きます。',
    },
    openingGoals: {
      mandatory: '場へタケルライコex＋オーガポンex各1体以上とホーホー1体を置き、トラッシュへ雷または闘エネを落とす。',
      conditional: '相手の盤面にHP240以下のexが見えている後攻なら、1T目からきょくらいごう210〜280点でサイド2枚を先取する。',
      ideal: 'ゼロの大空洞下でベンチ拡張しつつ、後攻1T目にオーリム＋みどりのまい×2からサイド2枚先行＋ホーホー待機。',
      lowRollCare: 'オーリムが引けないターンは、勇気のおまもり付きタケルライコex（HP290）やチヲハウハネを前に出し、1ターン耐えて次ターンのほうせきさがしへ繋ぎます。',
    },
    offenseSidePlan: '2-2-2（毎ターン相手の主力exを一撃で倒し3ターン決着を目指す）',
    defenseSidePush: '勇気のおまもり（HP290）やチヲハウハネ（非ルール）を挟み、相手のサイド2-2-2進行を1ターン狂わせる',
    coreResourceManagement:
      '総エネルギー13枚（草7・雷3・闘3）とオーリム4枚。雷・闘各3枚のうち1枚サイド落ちしても残りで2回起動できるよう、エネルギー回収2枚と夜のタンカ2枚を無闇にコストで切らないことが鉄則です。',
    losingConditionCare:
      'イキリンコex（HP160）・キチキギスex（HP210）・ラティアスex（HP210）と低HPのサイド2ポケモンが多いため、不要な2体目のシステムexを置くと相手が呼び出し2-2-2で楽に逃げ切ってしまいます。',
    handDisruptionStrategy:
      '自分からサイドを先行する性質上、終盤のナンジャモが最大の天敵です。中盤のうちにゼロの大空洞＋ヨルノズクをベンチへ準備し、手札2枚に流されても進化だけでボスの指令＋オーリムへ触れられる盤面を作っておきます。',
    matchups: [
      {
        categoryName: 'vs ルール持ちたね系統（メガガルーラ・ミラー等）',
        representativeDecks: 'タケルライコミラー / メガガルーラex',
        favorability: '五分',
        preferredTurnOrder: '後攻',
        sidePlan: '先にサイドを2枚取った側が有利になりやすい 2-2-2 レース',
        winCondition: '後攻1T目から相手のexをワンパンし、返しの勇気のおまもりやチヲハウハネで1ターンずらす。',
        loseConditionAndCare: '先攻2Tに先に2枚取られて追いつけない展開。ホーホーの設置とプライムキャッチャー温存で相手の低HPシステムを確実に刈ります。',
      },
      {
        categoryName: 'vs 2進化高HP系統（ドラパルトex・メガリザードン等）',
        representativeDecks: 'ドラパルトex / 2進化ex全般',
        favorability: '五分',
        preferredTurnOrder: '先攻',
        sidePlan: '2-2-2（相手の進化前に前を倒し、育った2進化exも350打点でワンパン）',
        winCondition: 'スボミーのグッズロックが来る前に盤面エネを広げ、終盤はヨルノズクからボスの指令を通して勝ち切る。',
        loseConditionAndCare: '終盤のナンジャモ＋カースドボム＋ファントムダイブによる2面同時取り。ベンチのHP60ホーホーや傷ついたシステムを大空洞貼り替えでトラッシュするケアが有効です。',
      },
      {
        categoryName: 'vs 非ルール・メタビート（おまつりおんど等）',
        representativeDecks: 'おまつりおんど / 非ルール主体',
        favorability: '微不利',
        preferredTurnOrder: '先攻',
        sidePlan: '1-1-1-1-1-1 の6回攻撃が必要になるため、チヲハウハネやプライムでテンポを合わせる',
        winCondition: 'チヲハウハネなど非ルール枠で1ターン稼ぎつつ、相手のシステム（バチンキー等）を優先撃破して息切れを誘う。',
        loseConditionAndCare: 'サイド1枚ずつしか取れない間に、手札干渉＋高打点でこちらが3回で2-2-2を取られる展開。序盤からイキリンコ等ベンチの負け筋を極力減らします。',
      },
    ],
  },

  'mega-lucario-ex': {
    slug: 'mega-lucario-ex',
    targetAudience: '安定感と耐久を両立したい中級者〜競技層（5千円〜1万円帯の好コスパ）',
    assumedMeta: 'スタンダード（H・I・Jレギュレーション）',
    conceptSummary:
      'HP340の高耐久メガルカリオexをソルロック＆ルナトーンとファイトゴングで安定展開し、マキシマムベルト込みの一撃で押し切る闘軸ビート。',
    deckAxis: '闘単軸（メガルカリオex＋ソルルナハリテヤマ）',
    buildEvolution:
      'メガシンカ特有の進化ハードルとエネルギー要求を、闘タイプ専用サーチ「ファイトゴング」4枚＋リーリエの決心4枚で補う構築へ洗練されました。',
    balanceNote:
      'ポケモン16枚・グッズ16枚・どうぐ3枚・サポート13枚・スタジアム2枚・エネルギー10枚。基本闘エネルギー10枚と手厚いサポート13枚により、毎ターンの手貼りと進化が止まりにくい堅実な配分です。',
    roleGroups: [
      {
        roleLabel: '主戦術（メガルカリオexライン＋打点補助）',
        roleDescription: 'HP340の圧倒的耐久で殴り合うメイン軸',
        cardIds: ['riolu', 'mega-lucario-ex', 'maximum-belt', 'vitality-band'],
        rationale:
          'リオル4枚で初動と後続を確保し、メガルカリオexは3枚採用（全落ち0.06%）。マキシマムベルト＋ちからのハチマキで高HPの2進化exまで一撃圏内に収めます。',
      },
      {
        roleLabel: 'サブエンジン＆システム（ソルルナ＆ハリテヤマ）',
        roleDescription: '闘軸ならではのドロー・呼び出し・非ルール要員',
        cardIds: ['makuhita', 'hariyama', 'solrock', 'lunatone', 'fezandipiti-ex'],
        rationale:
          'マクノシタ・ハリテヤマを2-2で組み、全落ち率0.85%に抑えつつ中盤の打点・干渉対応を担います。ソルロック＆ルナトーンの2-2ペアで毎ターン安定供給します。',
      },
      {
        roleLabel: '足回り・闘専用サーチ・エネルギー',
        roleDescription: 'ファイトゴングとタウンデパートで必要札へ直結',
        cardIds: [
          'nest-ball',
          'ultra-ball',
          'fighting-gong',
          'night-stretcher',
          'switch',
          'lillies-determination',
          'iono',
          'arven',
          'boss-orders',
          'town-store',
          'basic-fighting-energy',
        ],
        rationale:
          'ボール系8枚＋ファイトゴング4枚で合計12枚が闘ポケモン/エネに触れ、タウンデパート2枚＋ペパー3枚でマキシマムベルトの確定サーチが効く構成です。',
      },
    ],
    excludedCards: [
      {
        cardName: 'プライムキャッチャー（ACE SPEC）',
        cardStrength: 'ベンチ呼び出しと入れ替えを同時にこなす汎用最強ACE SPEC',
        exclusionReason:
          'ボスの指令3枚で呼び出し枠を確保できているため、相手のHP320〜340を確実にワンパンする打点到達を優先してマキシマムベルトを選びました。',
        swapCondition: '環境にHP280以下のたねexが増え、打点補助より呼び出し手数が重要な環境なら入れ替え候補です。',
      },
      {
        cardName: 'ポケモン回収サイクロン',
        cardStrength: 'HP340のメガルカリオexが耐えた後に手札へ戻して全回復できる',
        exclusionReason:
          '超弱点対面では一撃で落とされるケースもあるため、あらゆる対面で攻撃価値が上がるマキシマムベルトを優先しました。',
        swapCondition: '超タイプが少なく、純粋な中打点の殴り合いが続く環境では非常に強力です。',
      },
    ],
    turnOrderPreference: '先攻',
    turnOrderReason:
      '先攻2ターン目にメガルカリオexへ進化して先に攻撃し始めることで、HP340を相手がワンパンできない状況を押し付けられるためです。',
    fallbackTurnOrderPlan:
      '後攻になった場合は、リーリエの決心（8枚ドロー系）やペパーから盤面にリオル2体＋ソルロック・ルナトーンを展開し、返しの一撃でサイドレースを取り戻します。',
    idealStarters: ['リオル', 'ソルロック', 'ルナトーン'],
    avoidStarters: ['キチキギスex', 'マクノシタ'],
    basicPokemonCount: 11,
    hitCardGroupLabel: '1T目にリオルへ触れる札（リオル4＋ネスト4＋ハイパー4＋ファイトゴング4）',
    hitCardIds: ['riolu', 'nest-ball', 'ultra-ball', 'fighting-gong'],
    openingGoals: {
      mandatory: 'リオルを1〜2体置き、基本闘エネルギーを1枚手貼りする。',
      conditional: '相手が超タイプ以外ならソルロック＋ルナトーンも並べて中盤の安定ドローを確保する。',
      ideal: 'リオル2体＋ソルルナ揃い＋ファイトゴングで後続エネルギーまで確保。',
      lowRollCare: '進化が間に合わない時は、HPの高いソルロック等やハリテヤマラインを前に立ててリオルの生存を優先します。',
    },
    offenseSidePlan: '2-2-2（マキシマムベルト込みで相手のexを3体突破）',
    defenseSidePush: 'HP340の高耐久で2回攻撃を耐えさせつつ、非ルールのソルルナ・ハリテヤマを挟んでサイド進行を遅らせる',
    coreResourceManagement:
      '基本闘エネルギー10枚とマキシマムベルト1枚（サイド落ち10.00%）。タウンデパート＋ペパーでマキシマムベルトが山札にあるか確認し、サイド落ちしていた場合はちからのハチマキ2枚で打点調整します。',
    losingConditionCare:
      '超弱点（リーリエのピッピexやサーナイト系）対面ではHP340でも170ダメージで弱点一撃となるため、非ルール枠や別アタッカーでのサイド交換を徹底します。',
    handDisruptionStrategy:
      'リーリエの決心4枚＋ナンジャモ3枚とドロー・干渉の層が厚いため、相手のサイド3枚以下でナンジャモを打ちつつマキシマムベルトを貼って盤面を制圧します。',
    matchups: [
      {
        categoryName: 'vs 無色・悪・雷のたねアグロ（メガガルーラ・Nのゾロアーク等）',
        representativeDecks: 'メガガルーラex / 雷・無色系',
        favorability: '有利',
        preferredTurnOrder: '先攻',
        sidePlan: '2-2-2（闘弱点を突きつつHP340の耐久差で押し切る）',
        winCondition: '先攻2T目からメガルカリオexで相手の主力を一撃で倒し、返しの攻撃をHP340で耐える。',
        loseConditionAndCare: 'おまもり付き等でワンパンを逃す展開。マキシマムベルト＋ちからのハチマキの使い分けを意識します。',
      },
      {
        categoryName: 'vs 2進化高HP系統（ドラパルトex等）',
        representativeDecks: 'ドラパルトex / 2進化ex',
        favorability: '五分',
        preferredTurnOrder: '先攻',
        sidePlan: '2-2-2（ベルト付きで320ラインをワンパンしてボムの余裕を与えない）',
        winCondition: 'ペパーからマキシマムベルトを持ってきてドラパルトexをワンパンし続ける。',
        loseConditionAndCare: 'ベンチのリオル・マクノシタをファントムダイブ＋ボムで一掃されること。夜のタンカで進化ラインを途切れさせないようにします。',
      },
      {
        categoryName: 'vs 超タイプ・弱点対面（サーナイト・ピッピex入り）',
        representativeDecks: 'サーナイト系 / リーリエのピッピex採用デッキ',
        favorability: '不利',
        preferredTurnOrder: '先攻',
        sidePlan: '1-1-2-2（非ルールのハリテヤマ・ソルルナで先にサイドを進め、最後だけメガルカリオexを出す）',
        winCondition: '相手の超アタッカーをボスの指令3枚で先に呼び出して倒し、反撃の芽を摘む。',
        loseConditionAndCare: 'メガルカリオexが弱点でワンパンされ続けること。メガルカリオexを複数並べず、1体ずつ慎重に運用します。',
      },
    ],
  },

  'ns-zoroark-ex': {
    slug: 'ns-zoroark-ex',
    targetAudience: 'テクニカルな盤面対応と毎ターン2ドローの安定感を好む中上級者',
    assumedMeta: 'スタンダード（H・I・Jレギュレーション／ドラパルト環境）',
    conceptSummary:
      '特性「とりひき」の毎ターン2ドローとナイトジョーカーによるワザコピーで、高火力とベンチ狙撃を状況に応じて使い分ける悪軸テクニカル構築。',
    deckAxis: '悪軸コントロールビート（Nのポケモン中心）',
    buildEvolution:
      'シークレットボックス（ACE SPEC）で「Nの城＋くさりもち＋サポート＋グッズ」を1枚から揃え、Nのレシラムの超高火力とNのヒヒダルマのベンチ破壊を切り替える柔軟な型が完成しました。',
    balanceNote:
      'ポケモン18枚・グッズ17枚・どうぐ1枚・サポート12枚・スタジアム4枚・エネルギー8枚。シークレットボックスの手札コストを「とりひき」と夜のタンカ3枚でプラスに転じる設計です。',
    roleGroups: [
      {
        roleLabel: '主戦術（Nのゾロアークex＋コピー先Nポケモン）',
        roleDescription: 'とりひきのエンジン兼ナイトジョーカーの選択肢',
        cardIds: ['ns-zorua', 'ns-zoroark-ex', 'ns-reshiram', 'ns-darumaka', 'ns-darmanitan'],
        rationale:
          'ゾロア・ゾロアークexは各4枚で2面以上の「とりひき」盤面形成を安定させ（初手8枚44.48%）、コピー先のレシラム・ヒヒダルマラインは各2枚で全落ち0.85%ケアをしています。',
      },
      {
        roleLabel: '悪サポートシステム＆ダメカン調整枠',
        roleDescription: 'モモワロウexの毒ギミックとマシマシラのダメカン返し',
        cardIds: ['pecharunt-ex', 'munkidori', 'fezandipiti-ex'],
        rationale:
          'マシマシラ2枚はドラパルト等のダメカンを跳ね返す要員。モモワロウexは1枚採用（サイド落ち10.00%）のため、くさりもち火力が不要な場面ではNの城で逃げ0を代替します。',
      },
      {
        roleLabel: '展開・専用加速・ACE SPEC（シークレットボックス）',
        roleDescription: '1枚で盤面完成させるサーチとN専用サポート',
        cardIds: [
          'buddy-buddy-poffin',
          'ultra-ball',
          'night-stretcher',
          'counter-catcher',
          'ns-pp-up',
          'secret-box',
          'binding-mochi',
          'iono',
          'arven',
          'boss-orders',
          'professors-research',
          'ns-castle',
          'artazon',
          'basic-darkness-energy',
        ],
        rationale:
          'Nのポイントアップ3枚＋夜のタンカ3枚でトラッシュから即座にNポケモンへエネ供給。スタジアム4枚（Nの城2＋ボウルタウン2）で相手のゼロの大空洞やジャミングタワーを上書きし続けます。',
      },
    ],
    excludedCards: [
      {
        cardName: 'アンフェアスタンプ（ACE SPEC）',
        cardStrength: 'きぜつ後に強力な手札干渉を押し付けられる',
        exclusionReason:
          'ナンジャモ4枚と自前のとりひきによる山札掘削力があるため、序中盤にNの城・くさりもち・サポートを一気に揃えられるシークレットボックスの再現性を優先しました。',
        swapCondition: '初動が十分回る環境で、終盤の逆転力をさらに極めたい場合は採用候補になります。',
      },
      {
        cardName: 'デヴォリューション',
        cardStrength: 'ダメカンを乗せた2進化exを一気に退化させられる',
        exclusionReason:
          '悪弱点のドラパルトexに対しては単純にナイトジョーカーやNのヒヒダルマで押せるため、常時火力を底上げするくさりもちを優先しました。',
        swapCondition: '複数の2進化デッキが環境に溢れ、正面突破が苦しい場合はくさりもちの横に追加候補です。',
      },
    ],
    turnOrderPreference: '先攻',
    turnOrderReason:
      '先攻2ターン目にNのゾロアークexへ進化して「とりひき」を起動し始めれば、以降は手札干渉を受けても場から毎ターン2〜4枚ドローして主導権を握れるためです。',
    fallbackTurnOrderPlan:
      '後攻時はペパー→シークレットボックス（またはポフィン＋ボウルタウン）からゾロア2〜3体とNのダルマッカを展開し、次ターンからの複数「とりひき」体制を確立します。',
    idealStarters: ['Nのゾロア', 'Nのダルマッカ'],
    avoidStarters: ['Nのレシラム', 'モモワロウex'],
    basicPokemonCount: 12,
    hitCardGroupLabel: '1T目にNのゾロアへ触れる札（ゾロア4＋ポフィン4＋ハイパー4＋ボウルタウン2）',
    hitCardIds: ['ns-zorua', 'buddy-buddy-poffin', 'ultra-ball', 'artazon'],
    comboReference: {
      labelA: 'ペパー / ハイパーボール系（ボックス接触）',
      copiesA: 7,
      labelB: '基本悪エネルギー',
      copiesB: 8,
      note: 'Nのポイントアップ用の悪エネ落としとシークレットボックスが噛み合うと2T目から最大火力が狙えます。',
    },
    openingGoals: {
      mandatory: 'Nのゾロアを最低2体ベンチに置き、次ターンのとりひき起動を確定させる。',
      conditional: '対2進化・ベンチ育成デッキならNのダルマッカも1体添えて「ひだるまキャノン」の圧力をかける。',
      ideal: 'Nのゾロア3体＋ボウルタウン展開＋手札にNのゾロアークex確保＋トラッシュへ悪エネ1枚落とし。',
      lowRollCare: 'ゾロアークexへ進化できないターンは、ボウルタウンとポフィンでベンチだけ埋めてナンジャモで手札を入れ替えます。',
    },
    offenseSidePlan: '2-2-2 または Nのヒヒダルマコピーによる進化前2面同時取り',
    defenseSidePush: 'マシマシラでダメカンを返し続け、HP280を実質310〜340相当に見せて相手の確定数をずらす',
    coreResourceManagement:
      '基本悪エネルギー8枚とNのポイントアップ3枚。1体目のNのゾロアークexが倒された後、夜のタンカ＋Nのポイントアップで即座に2体目が動けるよう悪エネを最低2枚はトラッシュ・手札へ管理します。',
    losingConditionCare:
      'キチキギスexやモモワロウexは闘弱点や低HPで狙われやすいため、必要なターンだけ出し、Nのゾロアークexのとりひきだけで手札が足りる対面ではベンチに出さない選択をとります。',
    handDisruptionStrategy:
      '場にNのゾロアークexを2体立てておけば、相手がナンジャモを打っても「とりひき2回＝4ドロー」で即復帰できます。逆にこちらは相手のシステムをヒヒダルマ技コピーで処理しながらナンジャモを連打します。',
    matchups: [
      {
        categoryName: 'vs 超タイプ・2進化（ドラパルトex・サーナイト系）',
        representativeDecks: 'ドラパルトex / 超軸2進化',
        favorability: '有利',
        preferredTurnOrder: '先攻',
        sidePlan: '2-2-2（悪弱点・マシマシラ・ヒヒダルマ狙撃で有利に進行）',
        winCondition: 'マシマシラでファントムダイブのダメカンを返しつつ、悪弱点を突いてドラパルトexを一撃処理する。',
        loseConditionAndCare: '序盤のゾロア狩り尽くし。必ず1T目にゾロアを2体以上並べておきます。',
      },
      {
        categoryName: 'vs たねアグロ（タケルライコex・メガガルーラ等）',
        representativeDecks: 'タケルライコex / メガガルーラex',
        favorability: '五分',
        preferredTurnOrder: '先攻',
        sidePlan: 'カウンターキャッチャー＋ナンジャモで手札を絞り、Nのレシラム技コピーで高HPを返す',
        winCondition: 'シークレットボックスからくさりもち＋Nのレシラムのワザコピー条件を整え、相手の大物をワンパンしてナンジャモで止める。',
        loseConditionAndCare: '序盤にスピード負けして2-2-2で走り切られること。カウンターキャッチャー2枚を最大限活かすため、無理にサイド1枚を先取しない判断も有効です。',
      },
      {
        categoryName: 'vs 闘タイプ系統（メガルカリオex等）',
        representativeDecks: 'メガルカリオex（ソルルナ型）',
        favorability: '不利',
        preferredTurnOrder: '先攻',
        sidePlan: '弱点を突かれるため、ヒヒダルマのベンチ狙撃やカウンターキャッチャーで非闘システムを優先的に狙う',
        winCondition: '相手のシステム（ソルルナやキチキギスex）を集中して狙い、メガルカリオexへのエネ供給が止まった隙にNのレシラム技コピーで突破する。',
        loseConditionAndCare: 'Nのゾロアークexが闘弱点で140ダメージから簡単に落とされる点。むやみにゾロアークexを前へ出しすぎず、タイミングを計って反撃します。',
      },
    ],
  },

  'festival-lead-seaking': {
    slug: 'festival-lead-seaking',
    targetAudience: '5,000円未満で環境デッキを組みたい初心者〜中級者・コスパ重視層',
    assumedMeta: 'スタンダード（H・I・Jレギュレーション）',
    conceptSummary:
      'お祭り会場下でバチンキーの「どんどんだいこ」を毎ターン起動し、サイド1枚しか取られない非ルール2回攻撃でサイドレースを制する超コスパ構築。',
    deckAxis: '草・水（おまつりおんど非ルール連撃軸）',
    buildEvolution:
      '以前は打点不足が課題でしたが、アズマオウの1エネ連撃＋スグリ・まけんきハチマキの打点加算＋ベラカスのベンチバリアにより、環境Top層とも互角に渡り合える形へ進化しました。',
    balanceNote:
      'ポケモン22枚・グッズ17枚・どうぐ2枚・サポート9枚・スタジアム4枚・エネルギー6枚。むしとりセット4枚で草ポケモンと基本草エネルギーを同時に抜き、6枚のエネで十分回る効率配分です。',
    roleGroups: [
      {
        roleLabel: '主戦術（おまつりおんど連撃＋確定サーチエンジン）',
        roleDescription: '毎ターン1枚確定サーチのバチンキーと連続攻撃アタッカー',
        cardIds: ['grookey', 'thwackey', 'goldeen', 'seaking', 'applin', 'dipplin', 'festival-grounds'],
        rationale:
          'サルノリ・バチンキー・トサキント・アズマオウとお祭り会場をすべて4枚採用（初手8枚44.48%）。メインギミックの再現性を極限まで高め、草弱点も突けるカミッチュを2-2でサブ搭載しています。',
      },
      {
        roleLabel: 'ベンチバリア枠（対ドラパルト・狙撃対策）',
        roleDescription: '低HPベンチの一掃を防ぐ守護神',
        cardIds: ['rellor', 'rabsca'],
        rationale:
          'シガロコ・ベラカスを1-1で採用（各サイド落ち10.00%）。ドラパルトexやヒヒダルマ等のベンチダメカン・狙撃対策として機能し、不要な対面ではハイパーボール等のコストに回せます。',
      },
      {
        roleLabel: '草特化サーチ・リカバリー・打点補助',
        roleDescription: '非ルール同士の持久戦を支える回収とパンプ',
        cardIds: [
          'buddy-buddy-poffin',
          'ultra-ball',
          'bug-catching-set',
          'night-stretcher',
          'super-rod',
          'counter-catcher',
          'hyper-aroma',
          'vitality-band',
          'iono',
          'arven',
          'boss-orders',
          'kieran',
          'basic-grass-energy',
        ],
        rationale:
          'ハイパーアロマ（ACE SPEC）で1進化のバチンキー・アズマオウ・カミッチュを最大3枚一気にサーチ。すごいつりざお2枚＋夜のタンカ2枚で6枚しかない草エネとアタッカーを循環させます。',
      },
    ],
    excludedCards: [
      {
        cardName: 'キチキギスex',
        cardStrength: 'きぜつ後に無条件3ドローできる最強クラスの手札補充',
        exclusionReason:
          '全員非ルール（サイド1枚）で戦うこのデッキにHP210のサイド2ポケモンを入れると、相手に「2枚取りのゴール」を与えてしまううえ構築予算も跳ね上がるため不採用です。',
        swapCondition: '採用する明確な理由は薄く、非ルール貫徹によるサイド押し付けがこのデッキ最大の強みです。',
      },
      {
        cardName: 'マキシマムベルト（ACE SPEC）',
        cardStrength: 'exポケモンへの打点を+50引き上げられる',
        exclusionReason:
          '1進化が3種類入るため、バチンキーとアズマオウを同時に揃えられるハイパーアロマの方が盤面再現性に直結します。',
        swapCondition: '高HPのex相手にどうしても1パン・2パン圏内が届かない環境では検討余地があります。',
      },
    ],
    turnOrderPreference: '先攻',
    turnOrderReason:
      '1進化ポケモン（バチンキー・アズマオウ）を軸とするため、先攻2ターン目にハイパーアロマや進化で「どんどんだいこ」を起動し始める展開が最も安定するためです。',
    fallbackTurnOrderPlan:
      '後攻時はペパーやむしとりセットでベンチへサルノリ2体＋トサキント2体を確実に並べ、お祭り会場を温存しつつ次のターンに一斉進化を狙います。',
    idealStarters: ['トサキント', 'サルノリ'],
    avoidStarters: ['シガロコ'],
    basicPokemonCount: 11,
    hitCardGroupLabel: '1T目にたね展開＋草アクセス（サルノリ4＋トサキント4＋ポフィン4＋ハイパー3＋むしとり4）',
    hitCardIds: ['grookey', 'goldeen', 'buddy-buddy-poffin', 'ultra-ball', 'bug-catching-set'],
    comboReference: {
      labelA: 'お祭り会場',
      copiesA: 4,
      labelB: 'ペパー / ハイパーアロマ直結札',
      copiesB: 3,
      note: '会場4枚＋ハイパーアロマ＋ペパー2枚の上振れが揃えば先攻2Tに複数バチンキーから好きなカードを2〜3枚抜けます。',
    },
    openingGoals: {
      mandatory: 'サルノリ2体とトサキント1〜2体をベンチへ並べ、前のポケモンに草エネ1枚を手貼りする。',
      conditional: '相手がドラパルトexなどベンチ狙撃軸なら、1T目からシガロコを置いてベラカス進化に備える。',
      ideal: 'サルノリ2＋トサキント2＋お祭り会場温存＋手札にバチンキーかハイパーアロマを確保。',
      lowRollCare: 'お祭り会場が引けないターンは、アズマオウではなく1エネで殴れるカードやサルノリを壁にして、むしとりセットで山札を圧縮しながら会場を待ちます。',
    },
    offenseSidePlan: '2-2-2 または 1-1-2-2（スグリ＋ちからのハチマキ＋2回攻撃でサイド2枚ポケモンを2〜3体倒す）',
    defenseSidePush: '1-1-1-1-1-1（相手に必ず6回の攻撃＝6ターンを要求し続ける非ルール最強の押し付け）',
    coreResourceManagement:
      '基本草エネルギー6枚とお祭り会場4枚。会場を貼り替えられ続ける試合ではどんどんだいこが止まるため、相手がスタジアムを貼るまで2枚目を無駄出ししない管理が重要です。',
    losingConditionCare:
      'お祭り会場をロスト/トラッシュされた後にスタジアムを引けず止まるのが最大の負け筋。バチンキーが1体生きているうちに次の「お祭り会場」をどんどんだいこで予約確保しておきます。',
    handDisruptionStrategy:
      '場にバチンキーが2体立っていれば、お祭り会場がある限り毎ターン好きなカードを2枚サーチできるため、終盤のナンジャモ耐性が極めて高いデッキです。',
    matchups: [
      {
        categoryName: 'vs ルール持ちたねアグロ（タケルライコ・メガガルーラ等）',
        representativeDecks: 'タケルライコex / メガガルーラex',
        favorability: '微有利',
        preferredTurnOrder: '先攻',
        sidePlan: '1-1-1-1-1-1 を押し付けながら、こちらは2回攻撃×3回で2-2-2完走',
        winCondition: 'サイド1枚しか取られない有利を活かし、アズマオウ＋カミッチュ（スグリ込み）で相手のexを2〜3体倒し切る。',
        loseConditionAndCare: '会場の貼り替え連打と手札干渉の同時受け。バチンキーのサーチで常に2枚目の会場を手札か山札上に確保します。',
      },
      {
        categoryName: 'vs 2進化ベンチ破壊軸（ドラパルトex等）',
        representativeDecks: 'ドラパルトex（ボムドラパ型）',
        favorability: '五分',
        preferredTurnOrder: '先攻',
        sidePlan: 'ベラカスを早期着地させ、カースドボムで先に取られても非ルール数で押し切る',
        winCondition: 'シガロコ→ベラカス「スフィアシールド」を立ててファントムダイブのベンチダメカン6個を完封する。',
        loseConditionAndCare: 'ベラカスが立つ前にサルノリ・トサキントが2面同時に取られること。先攻2Tにハイパーアロマでベラカスとバチンキーを同時に立てるのが理想です。',
      },
      {
        categoryName: 'vs コントロール・闘/悪ビート（メガルカリオex・Nのゾロアーク等）',
        representativeDecks: 'メガルカリオex / Nのゾロアークex',
        favorability: '五分',
        preferredTurnOrder: '先攻',
        sidePlan: '高HP（HP340等）に対してはカミッチュ＋スグリ＋ちからのハチマキの2回攻撃ラインを計算して突破',
        winCondition: '相手のシステムや低HPを先に狙い、終盤にボスの指令＋スグリで高HPを2回攻撃で仕留める。',
        loseConditionAndCare: 'メガルカリオexのHP340に対して打点が10〜20足りない計算ミス。アズマオウ・カミッチュの連続攻撃の合計打点を常に逆算します。',
      },
    ],
  },

  'mega-kangaskhan-ogerpon': {
    slug: 'mega-kangaskhan-ogerpon',
    targetAudience: '汎用システムexを活かしてパワー勝負をしたい中上級者',
    assumedMeta: 'スタンダード（H・I・Jレギュレーション）',
    conceptSummary:
      'オーガポン みどりのめんex＋エネルギーつけかえでメガガルーラexを即起動し、ゼロの大空洞と豊富な汎用exの物量で押し切るパワー型ビート。',
    deckAxis: '草・無・悪（オーガポンexエネ供給＋無色メガシンカ軸）',
    buildEvolution:
      'メガガルーラexのエネルギー要求を「みどりのまい＋エネルギーつけかえ4枚」で1ターン短縮し、ミュウex・ラティアスex・キチキギスex・ガチグマexの豪華システムで息切れしない型へ進化しました。',
    balanceNote:
      'ポケモン14枚（すべてたねポケモン）・グッズ18枚・どうぐ2枚・サポート11枚・スタジアム3枚・エネルギー12枚。すべてたねポケモンのため進化事故がゼロで、初手から爆発的な展開力を発揮します。',
    roleGroups: [
      {
        roleLabel: '主戦術（メガガルーラex＋みどりのまいエンジン）',
        roleDescription: 'エネつけかえによる即時起動とゼロの大空洞展開の主軸',
        cardIds: ['mega-kangaskhan-ex', 'ogerpon-teal-ex', 'energy-switch', 'area-zero-underdepths'],
        rationale:
          'オーガポンex4枚＋エネルギーつけかえ4枚で加速ルートを最大化し、アタッカーのメガガルーラexは3枚（全落ち0.06%）で枠を整えています。',
      },
      {
        roleLabel: '豪華汎用システム＆フィニッシャー群',
        roleDescription: '逃げ0・リスタート・さかてにとる・終盤0エネフィニッシュ',
        cardIds: [
          'latias-ex',
          'fezandipiti-ex',
          'squawkabilly-ex',
          'mew-ex',
          'bloodmoon-ursaluna-ex',
          'munkidori',
        ],
        rationale:
          'ラティアスex2枚（全落ち0.85%）でたね全員の逃げを軽くし、終盤の詰め役にガチグマ アカツキex、中盤の妨害・回復にマシマシラとミュウexを1枚ずつ（サイド落ち10.00%）採用しています。',
      },
      {
        roleLabel: 'サーチ・入れ替え・ドロー・エネルギー',
        roleDescription: 'オールたねを回すボール8枚と11枚のサポート群',
        cardIds: [
          'nest-ball',
          'ultra-ball',
          'earthen-vessel',
          'night-stretcher',
          'prime-catcher',
          'bravery-charm',
          'lillies-determination',
          'iono',
          'boss-orders',
          'professors-research',
          'basic-grass-energy',
          'basic-darkness-energy',
        ],
        rationale:
          'ネストボール4＋ハイパーボール4に加え、大地の器3枚で草・悪エネルギーを柔軟にサーチ。プライムキャッチャーで終盤も裏のシステムexを確実に呼び出します。',
      },
    ],
    excludedCards: [
      {
        cardName: 'きらめく結晶（ACE SPEC）',
        cardStrength: 'メガガルーラexのワザエネルギーを1個分軽くできる',
        exclusionReason:
          'みどりのまい＋エネルギーつけかえ4枚でエネルギー総数は十分足りており、ベンチのシステムexを刈り取るプライムキャッチャーの方が勝ち筋に直結するため見送りました。',
        swapCondition: 'ジャミングタワーが少なく、さらに1T目の攻撃安定度を重視する場合は選択肢になります。',
      },
      {
        cardName: 'アカマツ',
        cardStrength: '2色の基本エネルギーを同時にサーチ＆加速できる',
        exclusionReason:
          'エネルギーつけかえ＋大地の器＋リーリエの決心/博士の研究で手札を回す方が、必要札全体の引き込み効率が高いため不採用としました。',
        swapCondition: '悪エネルギー（マシマシラ起動）をより早いターンに安定させたい場合は1〜2枚差し候補です。',
      },
    ],
    turnOrderPreference: '後攻',
    turnOrderReason:
      'すべてたねポケモンで構成されているため進化待ちが不要で、後攻1ターン目からイキリテイク＋みどりのまい＋つけかえで最速攻撃を仕掛けられるためです。',
    fallbackTurnOrderPlan:
      '先攻時はメガガルーラexへ手貼り＋みどりのまいを1〜2回済ませておけば、先攻2ターン目から満額の火力とゼロの大空洞展開で押し切れます。',
    idealStarters: ['メガガルーラex', 'オーガポン みどりのめんex', 'ラティアスex'],
    avoidStarters: ['ガチグマ アカツキex（逃げエネが重くラティアス必須）', 'キチキギスex'],
    basicPokemonCount: 14,
    hitCardGroupLabel: '1T目に主軸アタッカー/加速へ触れる札（ガルーラ3＋オーガポン4＋ネスト4＋ハイパー4）',
    hitCardIds: ['mega-kangaskhan-ex', 'ogerpon-teal-ex', 'nest-ball', 'ultra-ball'],
    comboReference: {
      labelA: 'オーガポン みどりのめんex（ボール含め12枚相当）',
      copiesA: 4,
      labelB: 'エネルギーつけかえ',
      copiesB: 4,
      note: '4枚×4枚素引きは14.54%ですが、イキリテイク＋リーリエの決心を通せば後攻1T〜2Tの達成率は大幅に上がります。',
    },
    openingGoals: {
      mandatory: 'メガガルーラex＋オーガポンex＋ラティアスexの3体を並べて逃げ0と加速基盤を整える。',
      conditional: '相手が闘軸（メガルカリオex等）なら、ミュウexや勇気のおまもりで耐久・カウンター手段を準備する。',
      ideal: 'ゼロの大空洞展開＋イキリテイクで山を掘り、後攻1T〜2Tにメガガルーラexが即攻撃態勢完了。',
      lowRollCare: 'エネルギーつけかえが引けない時は、オーガポンex自身で殴るか勇気のおまもりで耐久を上げて1ターン受けます。',
    },
    offenseSidePlan: '2-2-2（メガガルーラex＋オーガポンex＋ガチグマ アカツキexで3ターン決着）',
    defenseSidePush: '高HPメガガルーラex＋勇気のおまもり＋マシマシラ回復で相手からのワンパンを拒否する',
    coreResourceManagement:
      'エネルギーつけかえ4枚と夜のタンカ2枚。メガガルーラexを複数回起動するため、エネルギーつけかえを序盤のハイパーボールコストで切りすぎないことが大切です。',
    losingConditionCare:
      '場に低HPのシステムex（イキリンコex・ミュウex・ラティアスex）が並びやすいため、ゼロの大空洞を相手が貼り替えてきたタイミングで不要なシステムexを優先してトラッシュし、負け筋を消します。',
    handDisruptionStrategy:
      'ミュウexの「リスタート」とキチキギスexの「さかてにとる」を併設しているため、終盤にナンジャモを打たれても場から合計6枚近いドローでガチグマ アカツキex＋ボスの指令へ到達できます。',
    matchups: [
      {
        categoryName: 'vs 2進化系統（ドラパルトex・リザードン等）',
        representativeDecks: 'ドラパルトex / 2進化ex全般',
        favorability: '微有利',
        preferredTurnOrder: '後攻',
        sidePlan: '2-2-2（相手の進化前に前を倒し、育った2進化も高耐久と回復で受け切る）',
        winCondition: '序盤から高圧力で相手のたね・1進化を狩り、大空洞貼り替えやマシマシラでファントムダイブのダメカンを無力化する。',
        loseConditionAndCare: 'スボミーのグッズロックでエネルギーつけかえ・ネストボールが止まる展開。サポートのリーリエの決心・博士の研究で素引きを優先します。',
      },
      {
        categoryName: 'vs たねアグロ（タケルライコex等）',
        representativeDecks: 'タケルライコex × オーガポンex',
        favorability: '五分',
        preferredTurnOrder: '後攻',
        sidePlan: '先にサイド2枚を取り、ガチグマ アカツキexの0エネ起動で最終ターンを締める',
        winCondition: 'プライムキャッチャー・ボスの指令3枚を活かして常に相手のシステムexを倒し切る。',
        loseConditionAndCare: 'こちらのベンチのシステムexを先に2-2-2で狙われること。勇気のおまもりで確定数をずらしつつ大空洞で盤面を整理します。',
      },
      {
        categoryName: 'vs 闘タイプ系統（メガルカリオex等）',
        representativeDecks: 'メガルカリオex（ソルルナ型）',
        favorability: '不利',
        preferredTurnOrder: '先攻',
        sidePlan: '無色弱点（闘）を突かれるため、オーガポンex（草）やミュウexを主軸に回してメガガルーラexを出し惜しむ',
        winCondition: 'オーガポン みどりのめんexの「まんようしぐれ」を中心に戦い、闘弱点を突かれない盤面でサイドを先行する。',
        loseConditionAndCare: 'メガガルーラexを安易に出して闘弱点で一撃突破されること。対面を見てメインアタッカーを切り替える柔軟性が鍵です。',
      },
    ],
  },
};

export function getDeckGuideBlueprint(slug: string): DeckGuideBlueprint | undefined {
  return DECK_GUIDE_BLUEPRINTS[slug];
}
