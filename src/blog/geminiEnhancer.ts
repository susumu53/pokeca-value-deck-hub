import { containsForbiddenClaims } from '@/blog/compliance';
import {
  EditorialCommentary,
  EditorialContext,
  EditorialFeaturedItemInput,
  EditorialItemReview,
} from '@/blog/types';

export interface GeminiEnhanceOptions {
  enableAi?: boolean;
  apiKey?: string;
  model?: string;
  fetchImpl?: typeof fetch;
  timeoutMs?: number;
}

function hasJapaneseText(text: string): boolean {
  const jpChars = (text.match(/[\u3040-\u30ff\u3400-\u9fff]/g) ?? []).length;
  const asciiLetters = (text.match(/[A-Za-z]/g) ?? []).length;
  if (jpChars === 0) return false;
  return jpChars >= 4 || jpChars >= asciiLetters * 0.15;
}

function buildAnimeAudienceFromGenres(genres: string[]): string | null {
  if (genres.length === 0) return null;
  const joined = genres.join('・');
  if (genres.includes('歴史') && (genres.includes('ミステリー') || genres.includes('推理'))) {
    return '歴史ミステリーや緻密な謎解きが好きな人';
  }
  if (genres.includes('ミステリー') || genres.includes('推理')) {
    return '謎解きや伏線回収を楽しめるミステリー好き';
  }
  if (genres.includes('心理サスペンス') || genres.includes('スリラー')) {
    return '緊張感のある心理戦・サスペンスに浸りたい人';
  }
  if (genres.includes('コメディ') && genres.includes('日常')) {
    return 'テンポよく笑える日常コメディを観たい人';
  }
  if (genres.includes('スポーツ') || genres.includes('アメフト')) {
    return '熱い試合展開や成長を描くスポーツ作品が好きな人';
  }
  if (genres.includes('異世界') || genres.includes('ファンタジー') || genres.includes('ダークファンタジー')) {
    return '独自の世界観に浸れるファンタジー好き';
  }
  if (genres.includes('SF') || genres.includes('ディストピア') || genres.includes('サイバーパンク')) {
    return '設定を作り込んだSF・近未来ドラマが好きな人';
  }
  if (genres.includes('恋愛') || genres.includes('青春')) {
    return 'キャラクター同士の掛け合いや恋愛模様が好きな人';
  }
  if (genres.includes('金融・経済') || genres.includes('お仕事')) {
    return '専門テーマ×人間ドラマのユニークな作品が好きな人';
  }
  if (genres.includes('アクション') || genres.includes('冒険')) {
    return '迫力あるバトルやアクション展開が好きな人';
  }
  return `${joined}ジャンルの作品が好きな人`;
}

function decodeBasicHtmlEntities(text: string): string {
  return text
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&');
}

function stripEncyclopediaLead(rawDesc: string): string {
  const cleaned = rawDesc.replace(/\s+/g, ' ').trim();
  const withoutBiblio = cleaned.replace(
    /^『[^』]+』(?:（[^）]+）)?\s*は、[^。]*?(?:による|を原作とする)[^。]*?(?:漫画作品?|ライトノベル|小説|テレビアニメ作品?|メディアミックス作品?)[^。]*。\s*/,
    '',
  );
  if (withoutBiblio.length >= 24) return withoutBiblio;
  return cleaned;
}

function buildRuleBasedItemReview(
  item: EditorialFeaturedItemInput,
  domain: EditorialContext['domain'],
): EditorialItemReview {
  const genres = (item.genres ?? []).filter(Boolean).slice(0, 3);
  const tags = (item.tags ?? []).filter(Boolean);
  const rawDesc = decodeBasicHtmlEntities((item.description ?? '').trim());
  const cleanMeta = item.meta.trim();
  const epInfo = (item.episodeInfo ?? '').trim();
  const latestEp = (item.latestEpisode ?? '').trim();

  if (domain === 'game') {
    const genreLabel = genres.length > 0 ? genres.join('・') : '注目ジャンル';
    const isUsableJaDesc = rawDesc.length >= 12 && hasJapaneseText(rawDesc);
    const isFreeToPlay = /基本プレイ無料/.test(cleanMeta);
    const discountMatch = cleanMeta.match(/(\d+)%OFF/);
    const jpRankMatch = cleanMeta.match(/Steam日本売上(\d+)位/);
    const rankMatch = cleanMeta.match(/Steam週間(\d+)位/);
    const ccuMatch = cleanMeta.match(/同接([\d,]+)人/);
    const ratioMatch = cleanMeta.match(/好評率([\d.]+)%/);
    const positiveRatio = ratioMatch ? Number(ratioMatch[1]) : null;

    let summary = '';
    if (isUsableJaDesc) {
      summary = rawDesc.length > 130 ? `${rawDesc.slice(0, 129)}…` : rawDesc;
    } else {
      const styleBits: string[] = [];
      if (isFreeToPlay) styleBits.push('基本プレイ無料');
      else if (discountMatch) styleBits.push(`${discountMatch[1]}%OFFセール中`);
      if (jpRankMatch) styleBits.push(`日本売上${jpRankMatch[1]}位`);
      else if (rankMatch) styleBits.push(`週間${rankMatch[1]}位`);
      const styleText = styleBits.length > 0 ? `${styleBits.join('・')}の` : '';
      summary = `『${item.title}』は${styleText}${genreLabel}タイトル。直近の国内ストア動向で高い注目を集めています。`;
    }

    let whyHot = '';
    if (tags.includes('無料体験版')) {
      whyHot = '購入前に無料で体験版を試せるため、まず感触を確かめたい人にも手に取りやすい注目作です。';
    } else if (tags.includes('隠れた良ゲー')) {
      whyHot = 'レビュー数は控えめながらプレイヤー評価が非常に高く、掘り出し物として口コミが広がっています。';
    } else if (discountMatch && Number(discountMatch[1]) >= 50) {
      whyHot = `半額以上（${discountMatch[1]}%OFF）の大幅セール対象になっており、名作をお得に始められる絶好のタイミングです。`;
    } else if (jpRankMatch && discountMatch) {
      whyHot = `セール（${discountMatch[1]}%OFF）も後押しし、国内Steam売上ランキング上位に食い込む勢いを見せています。`;
    } else if (jpRankMatch) {
      whyHot = `国内Steamストアで売上上位（${jpRankMatch[1]}位）を維持しており、日本のゲーマーの間で定番の話題作となっています。`;
    } else if (positiveRatio !== null && positiveRatio >= 90) {
      whyHot = '圧倒的な高評価を維持しており、完成度や遊びごたえを重視するプレイヤーから厚い支持を集めています。';
    } else if (tags.includes('セール中')) {
      whyHot = '割引キャンペーン実施中で、気になっていたタイトルを買い足しやすい時期です。';
    } else if (isFreeToPlay && ccuMatch) {
      whyHot = '無料で始められる大規模タイトルとして、多くのプレイヤーが連日集まり盛り上がりが続いています。';
    } else {
      whyHot = `${genreLabel}枠で安定したプレイヤー数と話題性をキープしています。`;
    }

    const recommendedFor =
      tags.includes('隠れた良ゲー')
        ? '評価の高いインディーや掘り出し物を探している人'
        : tags.includes('無料体験版')
          ? '購入前にまず無料で雰囲気を試したい人'
          : discountMatch && Number(discountMatch[1]) >= 50
            ? '大幅セールのタイミングで名作を遊びたい人'
            : tags.includes('セール中')
              ? 'コスパよく人気作をまとめて遊びたい人'
              : isFreeToPlay
                ? `無料で長く遊べる${genreLabel}を探している人`
                : genres.length > 0
                  ? `${genres.slice(0, 2).join('・')}好きや評価の高い定番作を探している人`
                  : 'いま盛り上がっている注目タイトルを遊びたい人';
    return { summary, whyHot, recommendedFor };
  }

  // anime / cross
  const cleanedStory = rawDesc.length >= 12 ? stripEncyclopediaLead(rawDesc) : '';
  let summary = '';
  if (cleanedStory.length >= 16) {
    summary = cleanedStory.length > 150 ? `${cleanedStory.slice(0, 149)}…` : cleanedStory;
  } else if (genres.length > 0 || epInfo || latestEp) {
    const bits: string[] = [];
    if (genres.length > 0) bits.push(`${genres.join('・')}ジャンルの`);
    if (epInfo) bits.push(`${epInfo}『${item.title}』。`);
    else bits.push(`注目アニメ『${item.title}』。`);
    if (latestEp) bits.push(`直近では${latestEp}が話題になっています。`);
    summary = bits.join('');
  } else {
    summary = `今期チェックしておきたい注目アニメ『${item.title}』。`;
  }

  const commentMatch = cleanMeta.match(/コメント率([\d.]+)%/);
  const commentRatio = commentMatch ? Number(commentMatch[1]) : null;
  const viewsMatch = cleanMeta.match(/再生([\d,]+)回/);
  const views = viewsMatch ? Number(viewsMatch[1].replace(/,/g, '')) : null;
  const netflixRankMatch = cleanMeta.match(/Netflix日本最高(\d+)位/);
  const ratingMatch = cleanMeta.match(/海外評価([\d.]+)点/);

  const reasonParts: string[] = [];
  if (latestEp) {
    const cleanEp = latestEp.replace(/[「『」』]/g, '').trim();
    reasonParts.push(`話題回「${cleanEp}」で盛り上がりを見せています`);
  }
  if (netflixRankMatch && commentRatio !== null && commentRatio >= 14) {
    reasonParts.push(`Netflix国内Top 10の定番人気とコメント欄の考察・実況の熱量を両立しています`);
  } else if (netflixRankMatch) {
    reasonParts.push(`Netflix国内Top 10入りを維持しており、幅広い視聴者層から支持を集めています`);
  } else if (commentRatio !== null && commentRatio >= 20) {
    reasonParts.push(`ツッコミや考察コメントの密度が群を抜いて高く、実況込みで非常に盛り上がる1本です`);
  } else if (commentRatio !== null && commentRatio >= 15) {
    reasonParts.push('視聴者のリアクションが活発で、コメントや感想と一緒に追うと面白さが倍増します');
  } else if (tags.includes('最終回')) {
    reasonParts.push('クライマックスを迎え、見返しや原作チェックにぴったりのタイミングです');
  } else if (tags.includes('一挙')) {
    reasonParts.push('複数話の放送・配信枠がまとめて組まれており、今から一気に追いかけやすい状況です');
  } else if (views !== null && views >= 200000) {
    reasonParts.push('配信での再生数が20万回を超えており、今期の定番話題作として定着しています');
  } else if (ratingMatch && Number(ratingMatch[1]) >= 80) {
    reasonParts.push('海外アニメファンからも高スコアを獲得しており、作風・完成度の評価が安定しています');
  } else if (tags.includes('公式PV')) {
    reasonParts.push('無料で観られる公式YouTube映像が公開中で、まずは雰囲気から試せます');
  } else if (tags.includes('国内RSS')) {
    reasonParts.push('国内アニメメディアでも取り上げられており、最新情報の動きが活発です');
  }

  const whyHot =
    reasonParts.length > 0
      ? `${reasonParts.join('。')}。`
      : '放送・配信で注目を集めている注目作です。';

  const genreAudience = buildAnimeAudienceFromGenres(genres);
  const recommendedFor =
    genreAudience ??
    (commentRatio !== null && commentRatio >= 15
      ? 'コメントや考察で盛り上がりながら観たい人'
      : netflixRankMatch
        ? '配信で外さない人気作から選びたい人'
        : tags.includes('一挙')
          ? '週末にまとめてイッキ見したい人'
          : tags.includes('海外高評価')
            ? '国内外で安定した評価の良作を観たい人'
            : '今期の話題作をテンポよくチェックしたい人');
  return { summary, whyHot, recommendedFor };
}

function buildRuleBasedSpotlightPoints(context: EditorialContext): string[] | undefined {
  if (context.articleType !== 'anime-work-spotlight') return undefined;
  const primary = context.featuredItems?.[0];
  if (!primary) return undefined;
  const title = primary.title;
  const meta = primary.meta;
  const tags = primary.tags ?? [];
  const genres = (primary.genres ?? []).filter(Boolean);
  const rawDesc = (primary.description ?? '').trim();
  const hasYoutube = tags.includes('公式PV');
  const hasHighComment = /コメント率\s*(?:[2-9]\d|1[5-9])/.test(meta);
  const isBinge = tags.includes('一挙');
  const isNovelBased = /ライトノベル|小説/.test(rawDesc);
  const isMangaBased = /漫画|コミック|マガジン|ジャンプ|サンデー|スペリオール/.test(rawDesc);

  const point1 =
    rawDesc.length >= 20
      ? `【作品の特徴】${rawDesc.length > 100 ? `${rawDesc.slice(0, 99)}…` : rawDesc}`
      : genres.length > 0
        ? `【ジャンル＆形式】『${title}』は${genres.join('・')}を軸に楽しめる注目作${primary.episodeInfo ? `（${primary.episodeInfo}）` : ''}です。`
        : hasYoutube
          ? `まずは無料公開されている公式YouTube映像で『${title}』の作画テンポと世界観をチェックしてみてください。`
          : `まずは1話から『${title}』の空気感やキャラクターの掛け合いを覗いてみるのがおすすめです。`;

  const point2 = isBinge
    ? `まとまった話数の放送・配信枠が出ているタイミングなので、週末に一気に物語へ入り込めます。`
    : primary.latestEpisode
      ? `直近では ${primary.latestEpisode} が話題に。${hasHighComment ? 'コメントや感想と一緒に追うと面白さが倍増します。' : '最新話の流れとあわせてチェックしやすいタイミングです。'}`
      : primary.broadcastInfo
        ? `${primary.broadcastInfo} の放送枠を押さえておけば、リアルタイムでも見逃し視聴でも追いかけやすくなります。`
        : hasHighComment
          ? `視聴者のコメントやリアクションが非常に活発（${meta}）なので、感想や考察と一緒に楽しむのがおすすめです。`
          : `${meta || `いま話題が集まっている『${title}』`}——これから観始めるのにぴったりのタイミングです。`;

  const sourceLabel = isNovelBased
    ? '原作ライトノベルやコミカライズ'
    : isMangaBased
      ? '原作コミック'
      : '原作書籍・Blu-ray';
  const point3 = hasYoutube
    ? `記事内の無料公式YouTube映像で雰囲気を掴んだあと、気に入ったら${sourceLabel}で細かな心理描写や伏線も深掘りしてみてください。`
    : `アニメ本編で気になったら、映像では描ききれない細かな設定ややり取りが詰まった${sourceLabel}もチェックしてみてください。`;

  return [point1, point2, point3];
}

export function buildRuleBasedCommentary(context: EditorialContext): EditorialCommentary {
  const highlightText =
    context.highlights.length > 0
      ? context.highlights.slice(0, 2).join('。')
      : '主要銘柄の3軸価格と流動性指標を集計しました。';
  const riskText =
    context.riskFactors.length > 0
      ? context.riskFactors.slice(0, 2).join(' ')
      : 'スプレッドの広さとレギュレーション・再録動向に留意したポジション管理が有効です。';

  let leadParagraph = '';
  let analystInsight = '';

  switch (context.articleType) {
    case 'high-value-ranking':
      leadParagraph = `${context.asOfDateJst}時点の高額ポケモンカード資産ランキングを、未鑑定実勢（Ask/Mid/Bid）とPSA10・ARS10+・BGS10の鑑定品価格、さらに欧州Cardmarketの国際相場と並べて整理しました。${highlightText}`;
      analystInsight =
        '最高価格帯のランキングでは「店頭売値（Ask）の高さ」だけでなく、在庫数の厚みと換金率（Bid/Ask）、そして国内相場と欧州相場が連動しているかを同時に確認することが流動性リスクの見極めに有効です。';
      break;
    case 'spread-exit':
    case 'exit-strategy':
      leadParagraph = `トレカの売買で実質リターンを最も大きく左右するのは「売値と買値のスプレッド（売買摩擦）」と「出口チャネルごとの手数料差」です。${highlightText}`;
      analystInsight =
        '販売手数料5%のYahoo!フリマと10%のメルカリでは10万円規模の売却で5,000円以上の純手取り差が生じます。一方、店舗最高買取（Bid）がフリマ手取りに肉薄している高換金率銘柄は、梱包・返品リスクを回避できる宅配・店舗買取の合理性が高まります。';
      break;
    case 'grading-spread':
      leadParagraph = `未鑑定品（Raw）とPSA10・ARS10・ARS10+・BGS10の価格差は、トレカ市場における「品質保証プレミアム」そのものです。${highlightText}`;
      analystInsight =
        '鑑定倍率が高い銘柄ほど一見魅力的な裁定余地に見えますが、鑑定料・往復送料・返却までの機会損失期間、さらに鑑定基準を満たさないリスク（9点以下時のダウンサイド）を差し引いて期待値を計算する必要があります。';
      break;
    case 'catalyst-watchlist':
      leadParagraph = `${context.asOfDateJst}時点で、世界大会シェア（Limitless TCG）・実売在庫の逼迫（EC API）・欧州Cardmarket内外価格差（TCGdex）・国内メディア言及（公式RSS）の4重定量シグナルが点灯した注目銘柄をスクリーニングしました。${highlightText}`;
      analystInsight =
        '将来の価格上昇を保証するものではありませんが、「競技採用の増加」と「在庫減少」「海外相場の先行上昇」が同時に重なる局面では需給バランスがタイトになりやすい傾向があります。シグナルの内訳ごとに継続性を点検しました。';
      break;
    case 'deck-cost-analysis':
      leadParagraph = `環境上位デッキを「最安通常版で実用構築する場合」と「最高レアリティ（SAR/UR/AR）で資産性も含めて揃える場合」の予算差を、60枚フルレシピ単位で試算しました。${highlightText}`;
      analystInsight =
        'ポケモンカードは汎用パーツの通常版なら5,000円〜1万円前後で環境最前線を組める高いコスパを持つ一方、高レア化すると必要予算が数倍〜数十倍へ跳ね上がります。勝率あたりの構築コストと高額ボトルネック枠を可視化しています。';
      break;
    case 'card-valuation':
      leadParagraph = `${context.headline}について、実勢取引の3軸価格・スプレッド・ボラティリティ・鑑定プレミアム・欧州Cardmarket比較・売却出口手取りまでを1本の銘柄レポートに整理しました。`;
      analystInsight = `${highlightText} 競技需要由来の銘柄は大会メタの回転に合わせて流動性が高まりやすい一方、コレクター需要主導の枠は鑑定グレード別の乖離や海外相場との連動が拡大しやすい構造です。`;
      break;
    case 'asset-history':
      leadParagraph = `${context.headline}をテーマに、過去のポケモンカードが高額資産へ変化した歴史的背景を「IP力・供給希少性・アート性・海外需要・鑑定難度」の5要因で解剖します。${highlightText}`;
      analystInsight =
        '過去の代表的な高騰・定着事例を振り返ると、一過性のブームで終わった銘柄と長期資産化した銘柄の分岐点は「再版・再録による希薄化耐性」と「海外コレクター・鑑定市場への広がり」にありました。';
      break;
    case 'daily-market':
      leadParagraph = `${context.asOfDateJst}時点のポケモンカード市場データを、ショップ売値（Ask）・フリマ中央値（Mid）・店舗買取最高額（Bid）の3軸から金融資産的に点検します。${highlightText}`;
      analystInsight =
        '表面上の値上がり率だけでなく、Bid/Askスプレッド（売買摩擦コスト）と実質換金率を同時に確認することで、流動性の高い銘柄と板の薄い高ボラ銘柄を切り分けられます。';
      break;
    case 'intel-digest': {
      const avgChange = Number(context.metricsSummary.avgChange30dPct ?? 0);
      const marketTone =
        avgChange >= 10
          ? '全体として強い上昇基調にあり、'
          : avgChange <= -10
            ? '全体として反落・調整局面にあり、'
            : '全体としてレンジ推移で選別色が強まっており、';
      const activeSources = context.metricsSummary.activeSourceCount ?? 0;
      const releaseAlerts = context.metricsSummary.releaseAlertCount ?? 0;
      leadParagraph = `${context.asOfDateJst}時点で稼働している国内外${activeSources}媒体のRSS/Atom・公式お知らせ・海外大会APIを横断集計し、新弾・抽選・環境トレンド・注目相場を1記事に整理しました。${highlightText}`;
      analystInsight = `${marketTone}直近の抽選・新弾関連トピックは${releaseAlerts}件検知されています。大会入賞トレンドとショップ実売在庫・海外先行情報を突き合わせることで、短期的な需給変化を把握しやすくなります。`;
      break;
    }
    case 'deck-guide': {
      const deckName = String(context.metricsSummary.deckName ?? '注目環境デッキ');
      const minCost = context.metricsSummary.minPlayableCost ?? '-';
      const hitPct = context.metricsSummary.openingHit8Pct ?? '-';
      const sidePlan = String(context.metricsSummary.offenseSidePlan ?? '2-2-2');
      leadParagraph = `${deckName}について、「結論（レシピと勝ち筋）→構築意図と確率根拠→初手・序盤の妥協ライン→終盤サイドプラン→構造別対面方針」の5段階で整理し、そのまま60枚を購入できる最安ショップ比較をまとめました。${highlightText}`;
      analystInsight = `通常版60枚の構築目安は${minCost}円、初手8枚での当たり札到達率は${hitPct}%です。${sidePlan}のサイドプランを軸に、優先度A（核・高額枠）から先に押さえて汎用パーツを専門通販でまとめるとムダなく組めます。`;
      break;
    }
    case 'high-value-report': {
      const imageCount = context.metricsSummary.attachedImageCount ?? 20;
      leadParagraph = `2026年12月時点で発売中・再販流通している現行ポケモンカードの最新高額TOP20を、正規ショップ実写画像（${imageCount}枚）とともに素体販売・買取・PSA10相場まで一挙に整理しました。${highlightText}`;
      analystInsight =
        '現行市場は隠しシークレット枠（RGBミュウや金のNo.001）が30万〜90万円台のTier Sを形成する一方、通常BOXの高レアは「未開封BOX相場＞開封期待値」の逆転構造が定着しています。PSA10取得率の差や2026年後半の偽造対策まで含めて見極めることが重要です。';
      break;
    }
    case 'anime-work-spotlight':
      leadParagraph = `${context.headline}。作品の魅力・見どころ・無料で観られる公式映像・原作コミックまで1本にまとめてお届けします。${highlightText}`;
      analystInsight =
        '順位表を眺めるだけでは伝わりにくい作品の空気感や「なぜ今この作品が面白いのか」を1作ずつ掘り下げています。気になった作品は原作や関連グッズもあわせてチェックしてみてください。';
      break;
    case 'anime-morning-digest':
      leadParagraph = `${context.asOfDateJst}にチェックしたい注目アニメを1作品ずつピックアップ。無料で観られる公式PV映像や放送スケジュールも一緒にまとめました。${highlightText}`;
      analystInsight =
        'その日の気分で「これ観てみようかな」が見つかるように、作品ごとの話題ポイントと見どころを並べています。気になる1本が見つかったら放送枠をメモしておきましょう。';
      break;
    case 'anime-composite-ranking':
      leadParagraph = `${context.asOfDateJst}に「いま一番観られている・話題になっているアニメ」をTOP${context.metricsSummary.animeCount || 20}形式でまとめました。${highlightText}`;
      analystInsight =
        '配信での人気が長く続く作品と、コメント欄やSNSで実況が白熱している作品を両方並べて見比べると、次に観るべき1本がぐっと選びやすくなります。';
      break;
    case 'anime-vod-broadcast-guide':
      leadParagraph = `${context.asOfDateJst}時点の直近アニメTV放送スケジュールと、配信で人気の注目作を1本にまとめました。${highlightText}`;
      analystInsight =
        '見逃し防止に放送時間を押さえるのはもちろん、ライフスタイルに合う見放題サービスを選んでおくと話題作をリアルタイムで追いかけやすくなります。';
      break;
    case 'upcoming-anime-watchlist':
      leadParagraph = `${context.asOfDateJst}時点で押さえておきたい新番組・最終回・注目エピソードをピックアップしました。${highlightText}`;
      analystInsight =
        'クールの切り替わりは新番組スタートと感動の最終回が重なるいちばん熱い時期です。放送予定と原作情報を先に押さえて、見逃しゼロで楽しみましょう。';
      break;
    case 'anime-niconico-netflix-trend':
      leadParagraph = `${context.asOfDateJst}時点の「コメント実況の盛り上がり」と「配信でのロングヒット」を見比べて、いま本当に熱いアニメトレンドを掘り下げました。${highlightText}`;
      analystInsight =
        'コメント率が高い作品はツッコミや考察の勢いが抜群で、連続ランクイン作は口コミでじわじわ広がる名作が多め。気分に合わせて選んでみてください。';
      break;
    case 'game-streamer-popular':
      leadParagraph = `${context.asOfDateJst}にゲーマー＆配信界隈で盛り上がっている注目タイトルを厳選しました。国内配信のリアルな話題と実際のプレイヤー勢いを見比べられます。${highlightText}`;
      analystInsight =
        '「観て楽しいゲーム」と「自分で遊んでハマるゲーム」は意外と異なります。ジャンルや概要を見比べながら、自分のプレイスタイルに刺さる1本を探してみてください。';
      break;
    case 'game-hidden-gems-and-sales':
      leadParagraph = `${context.asOfDateJst}に遊びたい「ハズレなしの高評価作＆隠れた良ゲー」と、いま大幅割引中のSteamセール注目作を厳選しました。${highlightText}`;
      analystInsight =
        '大作の陰に隠れがちな小〜中規模タイトルにも、圧倒的な好評率を誇る傑作がゴロゴロ眠っています。セール時期の買い足し候補としてじっくり選んでみてください。';
      break;
    case 'game-want-to-play-radar':
      leadParagraph = `${context.asOfDateJst}時点で「次に遊んでみたい！」と思わせてくれる新作・無料体験版・最新ニュースを先取りまとめました。${highlightText}`;
      analystInsight =
        '発売前の体験版やメディア初報は、次の大ヒット作をいち早く見つける一番のヒント。気になるタイトルは今のうちにウィッシュリストへ入れておくと発売日に逃しません。';
      break;
    case 'game-streamer-buzz-digest':
      leadParagraph = `${context.asOfDateJst}の週末プレイに向けて、配信界隈の話題・実況動画トレンド・お買い得Steamセールをまとめてお届けします。${highlightText}`;
      analystInsight =
        '週末にまとまった時間が取れるときは、話題の実況で気になったゲームやセール中の名作を一気に試す絶好のチャンス。気になったタイトルから気軽に飛び込んでみてください。';
      break;
    case 'weekly-anime-game-wrapup':
      leadParagraph = `${context.asOfDateJst}の週次まとめとして、今週盛り上がったアニメ・人気ゲーム・ポケモンカード（TCG統合枠）の注目トピックを1本に凝縮しました。${highlightText}`;
      analystInsight =
        'アニメ・ゲーム・トレカは話題の波が連動しやすいエンタメ領域です。週1回のまとめチェックで、いま界隈で何がアツいのかを一気にキャッチしておきましょう。';
      break;
  }

  const isMediaDomain =
    context.domain === 'anime' || context.domain === 'game' || context.domain === 'cross';
  const itemReviews: Record<string, EditorialItemReview> = {};
  if (isMediaDomain && context.featuredItems?.length) {
    for (const item of context.featuredItems) {
      itemReviews[item.key] = buildRuleBasedItemReview(item, context.domain);
    }
  }
  const spotlightPoints = buildRuleBasedSpotlightPoints(context);

  return {
    leadParagraph,
    analystInsight,
    riskNote: riskText,
    ...(Object.keys(itemReviews).length > 0 ? { itemReviews } : {}),
    ...(spotlightPoints ? { spotlightPoints } : {}),
    generatedBy: 'rule-based',
  };
}

function stripJsonFence(rawText: string): string {
  const trimmed = rawText.trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  return fenced ? fenced[1].trim() : trimmed;
}

export async function generateEditorialCommentary(
  context: EditorialContext,
  options: GeminiEnhanceOptions = {},
): Promise<EditorialCommentary> {
  const fallback = buildRuleBasedCommentary(context);
  const enableAi = options.enableAi ?? true;
  const apiKey = (options.apiKey ?? process.env.GEMINI_API_KEY ?? '').trim();
  const model = (options.model ?? process.env.GEMINI_MODEL ?? 'gemini-2.5-flash').trim() || 'gemini-2.5-flash';
  const fetchImpl = options.fetchImpl ?? fetch;
  const timeoutMs = options.timeoutMs ?? 25000;

  if (!enableAi || !apiKey) {
    return fallback;
  }

  const isMediaDomain =
    context.domain === 'anime' || context.domain === 'game' || context.domain === 'cross';
  const mediaInputPayload = isMediaDomain
    ? {
        articleType: context.articleType,
        asOfDateJst: context.asOfDateJst,
        headline: context.headline,
        domain: context.domain,
        highlights: context.highlights,
        featuredItems: (context.featuredItems ?? []).slice(0, 8),
        newsHeadlines: (context.newsHeadlines ?? []).slice(0, 8),
        streamerTopics: (context.streamerTopics ?? []).slice(0, 8),
        riskFactors: context.riskFactors,
      }
    : context;

  const prompt = isMediaDomain
    ? [
        'あなたはアニメ・ゲーム好きの読者が「観てみたい！」「遊んでみたい！」と思わずワクワクするWebマガジン編集者です。',
        '以下の提供データ（JSON）をもとに、親しみやすく具体的なレビュー・紹介記事テキストを日本語で作成してください。',
        '【厳守ルール】',
        '1. 入力JSONにない数値・順位・発売日・価格・URLを絶対に捏造しないこと。',
        '2. 「ベイズ平均」「Zスコア」「API」「スクレイピング」「有効ソース」「appreviewhistogram」などのシステム裏側の技術用語を本文に書かないこと。',
        '3. 「必ず儲かる」「絶対儲かる」「確実に値上がり」「元本保証」「100%勝てる」「オンラインオリパ」などの禁止語句を使わないこと。',
        '4. 各作品・ゲームごとの itemReviews は、提供された description（概要）・genres（ジャンル）・episodeInfo（形式/話数）・latestEpisode（最新話）を活用し、「〇〇は日本の漫画作品です」のような辞書的な書き出しを避け、物語の魅力やゲーム性の面白さを読者目線で書き分けること。',
        '5. whyHot にはカード上部の順位・再生数などの数値羅列をそのまま繰り返さず、「なぜ今盛り上がっているか」（最新話の見どころ・セール機会・口コミの広がり・評価の高さ等）を日本語で噛み砕いて書くこと。',
        '6. leadParagraph は「YYYY-MM-DDにまとめました」の定型挨拶を使わず、今週の1位と全体の傾向（例：大型セールで国産大作が上位入り／ロングヒット作とコメント急増作の対比）を2〜3文（90〜150文字）で端的に書くこと。',
        '7. ゲームの description が英語のみの場合は、そのまま英語を転記せず必ず自然な日本語に要約して書くこと。',
        '8. 必ず以下のJSONスキーマのみを返すこと:',
        '   {"leadParagraph":"...","analystInsight":"...","riskNote":"...","spotlightPoints":["...","...","..."],"itemReviews":{"<featuredItemsのkey>":{"summary":"...","whyHot":"...","recommendedFor":"..."}}}',
        '   - leadParagraph: 100〜180文字（読者を引き込む導入）',
        '   - analystInsight: 130〜220文字（編集部としてのまとめ・選び方）',
        '   - riskNote: 50〜120文字（配信・価格変動に関する簡潔な注記）',
        '   - spotlightPoints: anime-work-spotlight時は作品固有の楽しみ方3点、それ以外は省略または空配列可',
        '   - itemReviews: featuredItems の各 key について summary(45〜110文字) / whyHot(35〜90文字) / recommendedFor(15〜45文字)',
        '',
        '【入力データ】',
        JSON.stringify(mediaInputPayload),
      ].join('\n')
    : [
        'あなたは日本のトレーディングカードを「現物オルタナティブ資産」として冷静に分析する金融リサーチアナリストです。',
        '以下の提供データ（JSON）のみを根拠に、ブログ記事用の解説文3項目を日本語で生成してください。',
        '【厳守ルール】',
        '1. 入力JSONに含まれない価格・数値・大会結果・事実を絶対に捏造しないこと。',
        '2. 「必ず儲かる」「絶対儲かる」「確実に値上がり」「元本保証」「100%勝てる」「オンラインオリパ」などの断定・煽り・禁止語句を使わないこと。',
        '3. 投資助言ではなく、流動性・スプレッド・リスク要因を整理する客観的トーンで書くこと。',
        '4. 必ず以下のJSONスキーマのみを返すこと: {"leadParagraph":"...","analystInsight":"...","riskNote":"..."}',
        '   - leadParagraph: 120〜200文字',
        '   - analystInsight: 150〜260文字',
        '   - riskNote: 100〜180文字',
        '',
        '【入力データ】',
        JSON.stringify(context),
      ].join('\n');

  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;

  try {
    const res = await fetchImpl(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: {
          temperature: isMediaDomain ? 0.55 : 0.3,
          responseMimeType: 'application/json',
        },
      }),
      signal: AbortSignal.timeout(timeoutMs),
    });

    if (!res.ok) {
      console.warn(`[geminiEnhancer] Gemini API returned HTTP ${res.status}; falling back to rule-based.`);
      return fallback;
    }

    const payload = (await res.json()) as {
      candidates?: Array<{
        content?: { parts?: Array<{ text?: string }> };
      }>;
    };

    const rawText = payload.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!rawText) {
      return fallback;
    }

    const parsed = JSON.parse(stripJsonFence(rawText)) as Partial<EditorialCommentary>;
    const leadParagraph = typeof parsed.leadParagraph === 'string' ? parsed.leadParagraph.trim() : '';
    const analystInsight = typeof parsed.analystInsight === 'string' ? parsed.analystInsight.trim() : '';
    const riskNote = typeof parsed.riskNote === 'string' ? parsed.riskNote.trim() : '';

    if (!leadParagraph || !analystInsight || !riskNote) {
      return fallback;
    }

    const mergedItemReviews: Record<string, EditorialItemReview> = {
      ...(fallback.itemReviews ?? {}),
    };
    const textsToCheck: string[] = [leadParagraph, analystInsight, riskNote];

    if (isMediaDomain && parsed.itemReviews && typeof parsed.itemReviews === 'object') {
      for (const [key, rev] of Object.entries(parsed.itemReviews)) {
        if (!rev || typeof rev !== 'object') continue;
        const summary = typeof rev.summary === 'string' ? rev.summary.trim() : '';
        const whyHot = typeof rev.whyHot === 'string' ? rev.whyHot.trim() : '';
        const recommendedFor =
          typeof rev.recommendedFor === 'string' ? rev.recommendedFor.trim() : '';
        if (!summary || !whyHot || !recommendedFor) continue;
        if (containsForbiddenClaims(`${summary}\n${whyHot}\n${recommendedFor}`).length > 0) {
          continue;
        }
        mergedItemReviews[key] = { summary, whyHot, recommendedFor };
        textsToCheck.push(summary, whyHot, recommendedFor);
      }
    }

    let mergedSpotlightPoints = fallback.spotlightPoints;
    if (isMediaDomain && Array.isArray(parsed.spotlightPoints)) {
      const cleanedPoints = parsed.spotlightPoints
        .filter((p): p is string => typeof p === 'string' && p.trim().length >= 8)
        .map((p) => p.trim())
        .filter((p) => containsForbiddenClaims(p).length === 0)
        .slice(0, 3);
      if (cleanedPoints.length >= 2) {
        mergedSpotlightPoints = cleanedPoints;
        textsToCheck.push(...cleanedPoints);
      }
    }

    if (containsForbiddenClaims(`${leadParagraph}\n${analystInsight}\n${riskNote}`).length > 0) {
      return fallback;
    }

    return {
      leadParagraph,
      analystInsight,
      riskNote,
      ...(Object.keys(mergedItemReviews).length > 0 ? { itemReviews: mergedItemReviews } : {}),
      ...(mergedSpotlightPoints ? { spotlightPoints: mergedSpotlightPoints } : {}),
      generatedBy: 'gemini',
      model,
    };
  } catch (err) {
    console.warn(
      `[geminiEnhancer] Gemini API failed; falling back to rule-based: ${err instanceof Error ? err.message : String(err)}`,
    );
    return fallback;
  }
}
