export interface HistoricalTimelinePoint {
  period: string;
  event: string;
  priceContext: string;
}

export interface FiveFactorScores {
  ipPower: number;
  supplyScarcity: number;
  artValue: number;
  globalDemand: number;
  gradingDifficulty: number;
}

export interface HistoricalAssetCaseStudy {
  id: string;
  title: string;
  eraLabel: string;
  categoryTheme: string;
  summary: string;
  historicalRangeNote: string;
  fiveFactorScores: FiveFactorScores;
  timeline: HistoricalTimelinePoint[];
  financialLesson: string;
  riskLesson: string;
  relatedPhysicalCardIds: string[];
}

export const HISTORICAL_ASSET_CASE_STUDIES: HistoricalAssetCaseStudy[] = [
  {
    id: 'umbreon-vmax-alt-history',
    title: 'ブイズ系スペシャルアートが「青いチップ資産」へ昇格した構造',
    eraLabel: '2021年〜2026年（SA〜SAR世代）',
    categoryTheme: 'コレクター・海外グローバル需要',
    summary:
      'イーブイ進化系（特にブラッキー）のスペシャルアート枠は、単なる国内プレイ需要を超えて、海外コレクター需要と鑑定文化（PSA10 / ARS10+）の定着によって長期的な資産クラスを形成してきました。',
    historicalRangeNote:
      '歴史的傾向として、封入率の低いSA/SAR最上位枠は発売初期のご祝儀相場の後に調整局面を挟みつつ、絶版接近・海外再評価期に高値を更新するパターンが見られます（※個別銘柄や時期により大きく異なります）。',
    fiveFactorScores: {
      ipPower: 5,
      supplyScarcity: 5,
      artValue: 5,
      globalDemand: 5,
      gradingDifficulty: 4,
    },
    timeline: [
      {
        period: '初動期（発売〜3ヶ月）',
        event: 'パック開封集中による初期供給増加とコレクター先行買いの衝突',
        priceContext: '初動高値からボックス再販時に一時的な押し目を形成しやすい局面',
      },
      {
        period: '流通成熟期（半年〜1年半）',
        event: 'PSA10 / ARS鑑定提出分の市場還流と美品素体の枯渇',
        priceContext: '未鑑定(Raw)とPSA10/ARS10+の間で2倍以上の品質プレミアムが定着',
      },
      {
        period: '絶版・再評価期（2年以降）',
        event: 'パック生産終了後の新規供給停止と海外マーケット（Cardmarket/TCGplayer）との価格連動',
        priceContext: '流動性を維持したまま底値が切り上がるブルーチップ型の値動き',
      },
    ],
    financialLesson:
      '「複数言語圏で人気の高いIP」「イラスト評価が確立された上位レアリティ」「再版終了後の供給制約」の3条件が揃うと、レギュレーション落ちの影響を受けにくい長期保有型アセットになりやすい構造があります。',
    riskLesson:
      'ハイクラスパックでの別イラスト再録や、過熱期における高値掴み時のドローダウン（最大下落率）には注意が必要です。スプレッド率と実売在庫の厚みを併せて確認することが不可欠です。',
    relatedPhysicalCardIds: ['sv8a-217-umbreon-sar', 'sv2a-094-gengar-masterball'],
  },
  {
    id: 'lillie-supporter-history',
    title: '女性サポートSR・SAR市場の形成と「人物IPプレミアム」の変遷',
    eraLabel: '2017年〜2026年（SM〜SV・MEGA期）',
    categoryTheme: 'サポートSR/SAR・イベント/キャラクター人気',
    summary:
      'ポケモンカード市場を語るうえで欠かせないのが「トレーナー（サポート）SR/SAR」の価格形成史です。とりわけリーリエやナンジャモに代表される人気キャラクター枠は、競技性能とは独立したコレクター需要で市場を牽引してきました。',
    historicalRangeNote:
      '過去世代（サン＆ムーン期）の限定プロモや初期SRは、コレクターバブル期に急騰したのち調整・選別を経て、現在は状態・鑑定グレード重視の選別市場へ移行しています。',
    fiveFactorScores: {
      ipPower: 5,
      supplyScarcity: 4,
      artValue: 5,
      globalDemand: 4,
      gradingDifficulty: 4,
    },
    timeline: [
      {
        period: '黎明期（サン＆ムーン期）',
        event: '「がんばリーリエ」「エクバリーリエ」等、キャラクター性の強いサポートSRが注目を集める',
        priceContext: '競技環境での採用とイラスト人気の両輪から高価格帯へ移行',
      },
      {
        period: '過熱・選別期（2022〜2024年）',
        event: 'ナンジャモSAR等の登場と投機資金の流入、その後の反動調整',
        priceContext: '乱高下を経て「初期傷の有無」や「PSA10/ARS10+取得率」による二極化が進行',
      },
      {
        period: '現行定着期（2025〜2026年）',
        event: 'リーリエのピッピex SARやリーリエの決心SARなど、新世代イラストでの再脚光',
        priceContext: '過去高騰作の文脈を踏まえつつ、実勢換金率を伴う安定銘柄へ',
      },
    ],
    financialLesson:
      'キャラクター主導の銘柄は「再録されても旧イラストの価値が完全に代替されない」という特徴がある一方、市場全体のセンチメント（過熱・冷却）に対する感応度（ベータ値）が高い資産です。',
    riskLesson:
      'ボラティリティが高まりやすいカテゴリのため、急騰局面の追いかけ買いよりも、供給が落ち着いた時期のスプレッド・換金率を重視した評価が適しています。',
    relatedPhysicalCardIds: [
      'sv9-126-lillies-clefairy-sar',
      'm1l-091-lillie-determination-sar',
      'sv2d-096-iono-sar',
    ],
  },
  {
    id: 'charizard-legacy-history',
    title: 'リザードン系カードに見る「世代を超えた普遍ブランド価値」',
    eraLabel: '1996年〜2026年（初代〜メガシンカ復活）',
    categoryTheme: 'フラッグシップポケモン・グローバル流動性',
    summary:
      '1996年の第1弾「かいりきリザードン」から現行のメガリザードンXex MURに至るまで、リザードンは常にポケカ市場の流動性と最高値レンジを象徴する存在であり続けています。',
    historicalRangeNote:
      '初版・旧裏のPSA10から現行最上位レア（UR/SAR/MUR）まで幅広い価格帯に層が存在し、日米欧すべての市場で売買が成立しやすいのが特徴です。',
    fiveFactorScores: {
      ipPower: 5,
      supplyScarcity: 4,
      artValue: 5,
      globalDemand: 5,
      gradingDifficulty: 4,
    },
    timeline: [
      {
        period: '原点（1996〜2000年代）',
        event: '初期パック「第1弾」の看板カードとして圧倒的知名度を獲得',
        priceContext: '美品残存率の低さからヴィンテージ鑑定品が象徴的資産に',
      },
      {
        period: '近代SAR・競技融合期',
        event: '悪テラスタル リザードンex等、環境トップの強さとコレクター人気が同時成立',
        priceContext: '汎用RRと高レアSARで「実用」と「資産」の価格分離が明確化',
      },
      {
        period: 'メガシンカ・30周年期（2025〜2026年）',
        event: 'メガリザードンXex MURなど新最高レアリティの登場',
        priceContext: '低封入率枠と国際的なIP人気が連動しトップレンジを形成',
      },
    ],
    financialLesson:
      '流動性リスク（売りたいときに買い手がつかないリスク）が最も低いのがリザードン系の特徴です。国内外の検索需要・出品回転率が安定して高く、出口戦略を描きやすい代表格といえます。',
    riskLesson:
      '話題性の高い新弾最上位枠は発売直後のプレミアムが大きく乗るため、ショップAsk（売値）と店舗Bid（買取）のギャップ（スプレッド率）を必ず確認してから判断する必要があります。',
    relatedPhysicalCardIds: ['m2-116-mega-charizard-mur'],
  },
  {
    id: 'pikachu-promo-history',
    title: 'ピカチュウ限定プロモ＆看板SARが示す「配布制約と非代替性」',
    eraLabel: '2016年〜2026年（限定配布〜拡張パック看板）',
    categoryTheme: 'プロモーション・アイコン資産',
    summary:
      'ポケモン全体のアイコンであるピカチュウは、大会・コラボ・ポケモンセンター限定プロモや拡張パックの看板SARなど、供給ルートが限定された枠で特に強い希少性プレミアムを発揮してきました。',
    historicalRangeNote:
      '限定配布プロモは発行枚数の上限や配布終了日があらかじめ決まっているため、パック再販による希薄化が起きない点で通常弾カードと異なる値動きを見せます。',
    fiveFactorScores: {
      ipPower: 5,
      supplyScarcity: 5,
      artValue: 4,
      globalDemand: 5,
      gradingDifficulty: 4,
    },
    timeline: [
      {
        period: '限定コラボ・イベント配布期',
        event: 'ムンク展・ポンチョ系・見返り美人・横浜記念デッキ等の限定配布が実施',
        priceContext: '配布期間終了と同時に新規供給が完全停止し、長期的な希少資産化が進行',
      },
      {
        period: '通常拡張看板SARの台頭',
        event: '超電ブレイカー「ピカチュウex SAR」など、パックの顔となる高難度封入枠が登場',
        priceContext: 'パック開封が進んでも美品ホールド層が多く、市場流通在庫が増えにくい傾向',
      },
    ],
    financialLesson:
      '「再販されない配布形式」または「極端に封入率が絞られた看板イラスト」は、時間の経過とともに美品の浮動玉（マーケットに出回る在庫）が減少する構造を持ちます。',
    riskLesson:
      'プロモカードは袋出し時の初期傷・折れや、高額帯ゆえの真贋確認リスクが高いため、信頼できる大手ショップまたはPSA/ARS等の鑑定済み個体を通じた取引が安全です。',
    relatedPhysicalCardIds: ['sv8-132-pikachu-sar'],
  },
  {
    id: 'vintage-old-back-history',
    title: '旧裏・初版と状態グレード（PSA10 / ARS10+）が生む「状態プレミアム」',
    eraLabel: '1996年〜現行鑑定市場',
    categoryTheme: '鑑定難度・状態プレミアム',
    summary:
      'トレカ投資において「カードの銘柄」と同じくらい価値を左右するのが「状態と第三者鑑定」です。初期カード（旧裏・マークなし）で始まった状態プレミアムの論理は、現在のPSA10 / ARS10+ / BGS10市場へそのまま引き継がれています。',
    historicalRangeNote:
      '古いカードほど紙質・裁断・保存環境の問題から最高評価（10点）の取得率が低下し、未鑑定品と10点鑑定品の間で数倍〜数十倍の価格差が生じることがあります。',
    fiveFactorScores: {
      ipPower: 4,
      supplyScarcity: 5,
      artValue: 4,
      globalDemand: 4,
      gradingDifficulty: 5,
    },
    timeline: [
      {
        period: '旧裏・初期コレクション時代',
        event: '当時はスリーブ保護文化が一般的でなく、プレイ傷のない美品が極端に少なかった',
        priceContext: '後年に美品発掘が困難となり、状態Aと傷ありで桁違いの価格差が発生',
      },
      {
        period: 'PSA日本支社・ARS鑑定定着期',
        event: '国内での鑑定提出が一般化し、PSA10の流通量（Pop）が透明化',
        priceContext: 'PSA10は流動性の標準規格に、ARS10+・BGS10ブラックラベルは希少性プレミアム規格に分化',
      },
    ],
    financialLesson:
      'PSA10は「売買のしやすさ（流動性）」で優れ、ARS10+は「表面・縁の美しさ重視のコレクター希少性」でプレミアムがつくなど、鑑定機関ごとの市場特性を理解することが出口最適化に直結します。',
    riskLesson:
      '素体を自分で鑑定に出す場合、鑑定料・送料・待ち期間の資金拘束に加え、PSA9以下に留まった場合は未鑑定並みの価格しかつかない「鑑定落ちリスク」を必ず試算に含める必要があります。',
    relatedPhysicalCardIds: ['sv8a-217-umbreon-sar', 'm2-116-mega-charizard-mur'],
  },
  {
    id: 'ace-spec-competitive-history',
    title: '汎用トレーナーズ・ACE SPECの高騰→再録→レギュ落ちサイクル',
    eraLabel: '競技環境サイクル（1〜3年周期）',
    categoryTheme: '競技需要・償還リスク（レギュ落ち）',
    summary:
      'プライムキャッチャーやなかよしポフィン、キチキギスexといった競技必須パーツは、大会入賞シェアの上昇とともに急騰する一方、再録やスタンダードレギュレーション変更（レギュ落ち）によって価格が大きく調整される典型的な「競技サイクル資産」です。',
    historicalRangeNote:
      '過去にも「カプ・テテフGX」「デデンネGX」「クロバットV」など多くの環境必須カードが、ハイクラスパックでの再録やレギュレーション改定を境に通常版の価格を大きく下げた歴史があります。',
    fiveFactorScores: {
      ipPower: 2,
      supplyScarcity: 3,
      artValue: 2,
      globalDemand: 3,
      gradingDifficulty: 2,
    },
    timeline: [
      {
        period: '環境採用急増期',
        event: 'シティリーグ・CL上位デッキの採用率が急上昇し、デッキ4投/必須パーツが品薄化',
        priceContext: 'ショップ最安値が短期的に上昇し、買取強化が集中する局面',
      },
      {
        period: '再録・構築済みデッキ収録期',
        event: '年末ハイクラスパックやスタートデッキ等での再録により供給量が急拡大',
        priceContext: '通常版の単価は落ち着き、UR・SAR等の高レアリティのみ一部価格が残存',
      },
      {
        period: 'レギュレーション変更（償還）期',
        event: '毎年1月前後のスタン落ちにより公式大会での使用不可化（2026年はHマークが警戒対象）',
        priceContext: 'エクストラ需要を除き競技需要が剥落するため、売却タイミングが重要',
      },
    ],
    financialLesson:
      '競技用カードは「長期保有する投資対象」ではなく、**「プレイ体験のリターンを得る消耗・循環型アセット」**と位置づけ、再録前やレギュ落ち数ヶ月前の換金率が高いうちに手放すのが金融的に合理的です。',
    riskLesson:
      'Hレギュレーションのカードは次期ローテーション対象となるため、高レアリティ（UR/SAR）であっても競技需要のみで価格が支えられている銘柄は下落リスクを織り込む必要があります。',
    relatedPhysicalCardIds: ['sv5m-052-prime-catcher-ace', 'sv6-130-poffin-ur', 'sv6a-087-fezandipiti-sar'],
  },
  {
    id: 'sealed-box-history',
    title: '未開封BOX投資とシングルカード投資の構造的違い',
    eraLabel: '2019年〜2026年（ハイクラス・記念弾中心）',
    categoryTheme: 'パック/BOX資産・ポートフォリオ分散',
    summary:
      'ポケモンカード市場ではシングルカードだけでなく「シュリンク付き未開封BOX」も代表的なオルタナティブ資産として取引されています。単一カードの封入ブレや状態減額リスクを抑えられる一方、保管コストと再販リスクという異なる性質を持ちます。',
    historicalRangeNote:
      '過去の名作パック（イーブイヒーローズ、151、テラスタルフェスex等）や周年記念パックは、生産終了後に「開封期待値＋コレクション需要」でプレミアムが乗る傾向がある一方、増産・再販期には定価近辺へ戻ることがあります。',
    fiveFactorScores: {
      ipPower: 4,
      supplyScarcity: 4,
      artValue: 4,
      globalDemand: 5,
      gradingDifficulty: 3,
    },
    timeline: [
      {
        period: '発売〜再販サイクル（0〜12ヶ月）',
        event: '抽選販売から量販店・ポケセンオンラインでの継続再販まで供給が断続的に発生',
        priceContext: '再販のたびに市場価格が定価付近へ押し戻されやすい調整期間',
      },
      {
        period: '絶版・在庫消化期（1年半以降）',
        event: 'メーカー生産終了後、開封消費により未開封状態のBOX総数が減少',
        priceContext: '収録トップレア（SAR/MUR等）の相場上昇と連動してBOX価値が再評価',
      },
    ],
    financialLesson:
      '未開封BOXは「収録カード全体のバスケット（インデックス型資産）」に近い性質を持ち、シングルカード（個別株）に比べて1枚の当たり外れによるボラティリティを平準化できる特徴があります。',
    riskLesson:
      '再シュリンク等の偽造・開封済みトラブルリスク、保管スペースの占有、さらに未開封BOXを自ら仕入れて継続転売する場合は未使用品でも古物商許可が必要になる法令上の注意点があります。',
    relatedPhysicalCardIds: ['sv8a-217-umbreon-sar', 'sv8-132-pikachu-sar', 'm2-116-mega-charizard-mur'],
  },
];
