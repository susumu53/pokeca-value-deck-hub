import { containsForbiddenClaims } from '@/blog/compliance';
import {
  AnimeNewsDigestCommentary,
  AnimeNewsDigestTopicCommentary,
  EditorialCommentary,
  EditorialContext,
  EditorialFeaturedItemInput,
  EditorialItemReview,
  SpotlightDeepDiveCommentary,
  SpotlightDeepPoint,
  SpotlightSourceGuide,
  SpotlightViewerAnalysis,
  SpotlightWorldKeyword,
} from '@/blog/types';
import { AnimeSpotlightDossier } from '@/types/animeGame';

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
    case 'anime-strongest-character':
      leadParagraph = `${context.headline}。日米ファン投票・日本の最強議論スレ・海外VSBWの4軸データをもとに、能力・弱点・アニメと原作の戦力差まで徹底解剖します。${highlightText}`;
      analystInsight =
        '同じ最強候補でも「一般投票での無敵感」と「厳格ルールの宇宙論スケール」では見え方が大きく変わります。気になる作品はPrime Videoや原作で最新の強さを確認してみてください。';
      break;
    case 'anime-strongest-ranking':
      leadParagraph = `${context.headline}。単なる人気投票にとどまらず、日米投票と国内外の厳格考察ルールを並べて「なぜ順位が入れ替わるのか」まで一気読みで整理しました。${highlightText}`;
      analystInsight =
        '最強ランキングは固定の順位表ではなく、採用する評価軸・対象媒体（アニメ版か原作完結込みか）・ギャグ補正の線引きで姿を変える鏡のような存在です。次回は個別キャラや頂上対決の深掘りもお楽しみに。';
      break;
    case 'anime-strongest-matchup':
      leadParagraph = `${context.headline}。永遠の論争カードについて「人気投票・TVアニメ限定・日本最強スレ・海外VSBW」の4ルール別に勝敗と決定的ポイントを検証します。${highlightText}`;
      analystInsight =
        'どちらが強いかを語るときは「どのルール・どの媒体で比べるか」を揃えるのが最大のコツ。ルールごとの勝敗差を見比べることで、各キャラクターの本来の持ち味がよりくっきり浮かび上がります。';
      break;
    case 'anime-beauty-character':
      leadParagraph = `${context.headline}。単なる外見の好みではなく、現実のミス・ユニバース・ジャパンが掲げる5大審査要素（知性・感性・人間性・内面・自信）を参考に、各20点・計100点満点で強みと課題を徹底批評します。${highlightText}`;
      analystInsight =
        '現実の国際大会基準でアニメキャラを見直すと、見た目の華やかさ以上に「言語化力・思いやり・逆境での気品・自己表現」の差がくっきり浮き彫りになります。推しキャラの伸びしろも含めて楽しんでみてください。';
      break;
    case 'anime-beauty-ranking':
      leadParagraph = `${context.headline}。ミス・ユニバース・ジャパンの5大審査要素（知性・感性・人間性・内面・自信）を各20点・計100点満点で数値化し、高得点の理由と現実基準での減点ポイントまで分かりやすく比較しました。${highlightText}`;
      analystInsight =
        '総合100点満点で並べてみると「知性派・リーダー型」「圧倒的オーラの表現型」「人間性・成長の感動型」など美しさのタイプが一目で分かります。気になる作品はPrime Videoや原作でぜひ確認してみてください。';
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

export interface SpotlightDeepDiveInput {
  asOfDateJst: string;
  title: string;
  genres: string[];
  episodeInfo?: string | null;
  broadcastInfo?: string | null;
  jaSummary?: string | null;
  dossier?: AnimeSpotlightDossier | null;
  metrics: {
    rankingRank?: number | null;
    watchersCount?: number | null;
    netflixRank?: number | null;
    netflixWeeks?: number | null;
    niconicoViews?: number | null;
    niconicoComments?: number | null;
    niconicoCommentRatio?: number | null;
    anilistPopularity?: number | null;
    ratingScore?: number | null;
  };
}

export function buildRuleBasedSpotlightDeepDive(
  input: SpotlightDeepDiveInput,
): SpotlightDeepDiveCommentary {
  const { title, genres, episodeInfo, broadcastInfo, jaSummary, dossier, metrics } = input;
  const genreLabel = genres.length > 0 ? genres.slice(0, 3).join('・') : '注目ジャンル';
  const sourceLabel = dossier?.sourceMaterialLabel ?? null;
  const studioText = dossier?.studios?.length ? dossier.studios.join('×') : null;
  const staffList = dossier?.mainStaff ?? [];
  const characters = dossier?.characters ?? [];
  const themeSongs = dossier?.themeSongs ?? [];
  const relations = dossier?.seriesRelations ?? [];

  const metricBits: string[] = [];
  if (metrics.rankingRank) metricBits.push(`当ブログ総合ランキング${metrics.rankingRank}位`);
  if (metrics.watchersCount) metricBits.push(`Annict視聴登録 ${metrics.watchersCount.toLocaleString('ja-JP')}人`);
  if (metrics.netflixRank) {
    metricBits.push(
      `Netflix日本 総合${metrics.netflixRank}位${metrics.netflixWeeks && metrics.netflixWeeks >= 2 ? `（累計${metrics.netflixWeeks}週）` : ''}`,
    );
  }
  if (metrics.niconicoViews) {
    metricBits.push(
      `ニコニコ直近30日 ${metrics.niconicoViews.toLocaleString('ja-JP')}再生${metrics.niconicoCommentRatio ? `（コメ率${metrics.niconicoCommentRatio}%）` : ''}`,
    );
  }
  if (metrics.ratingScore) metricBits.push(`作品評価 ${metrics.ratingScore}点/100`);

  const leadBits = [
    `『${title}』は、${sourceLabel ? `${sourceLabel}の` : ''}${genreLabel}作品${episodeInfo ? `（${episodeInfo}）` : ''}です。`,
    metricBits.length > 0
      ? `${metricBits.slice(0, 2).join('・')}と幅広い支持を集めています。`
      : 'いま話題を集める注目タイトルとして、物語・キャスト・視聴導線まで徹底的に掘り下げます。',
    'この記事ではネタバレを避けながら、あらすじ・主要キャラクターと声優・3つの見どころ・シリーズ視聴順を1ページでわかりやすく整理しました。',
  ];
  const leadParagraph = leadBits.join('');

  const premise = (dossier?.storyPremise ?? '').trim();
  const baseSummary = (jaSummary ?? '').trim();
  let storyOverview = '';
  if (premise && baseSummary && !premise.includes(baseSummary.slice(0, 20))) {
    storyOverview = `${baseSummary}\n\n${premise}`;
  } else if (premise) {
    storyOverview = premise;
  } else if (baseSummary) {
    storyOverview = baseSummary;
  } else {
    storyOverview = `『${title}』は、${genreLabel}を軸に展開する注目作${episodeInfo ? `（${episodeInfo}）` : ''}。主人公たちの掛け合いや物語の展開、世界観の作り込みが見どころです。`;
  }

  // Point 1: World & Story
  const point1Body = premise
    ? `${sourceLabel ? `${sourceLabel}ならではの濃密な設定を活かし、` : ''}導入から読者・視聴者を引き込む構成が『${title}』の大きな魅力です。${premise.slice(0, 115)}${premise.length > 115 ? '…' : ''}${dossier?.styleAndBackground ? ` ${dossier.styleAndBackground.slice(0, 80)}${dossier.styleAndBackground.length > 80 ? '…' : ''}` : ''}`
    : `${genreLabel}の王道と個性がバランスよく組み合わさった『${title}』。${baseSummary || 'キャラクターの行動原理や細かな演出まで丁寧に見ると、回を追うごとに世界観への没入感が高まっていきます。'}`;

  // Point 2: Characters, Cast, Studio & Music
  const mainCastNames = characters
    .slice(0, 3)
    .map((c) => (c.voiceActor ? `${c.name}（CV: ${c.voiceActor}）` : c.name));
  const songLabels = themeSongs
    .slice(0, 2)
    .map((s) => `${s.type}「${s.title}」${s.artist ? `（${s.artist}）` : ''}`);
  const point2Parts: string[] = [];
  if (mainCastNames.length > 0) {
    point2Parts.push(`中心人物は ${mainCastNames.join('、')} といった実力派キャスト陣。キャラクターの表情変化やテンポのいい掛け合いが物語を大きく動かします。`);
  }
  if (studioText || staffList.length > 0) {
    point2Parts.push(
      `アニメーション制作は${studioText ? ` ${studioText}` : '実力派スタッフ陣'}が担当${staffList.length > 0 ? `（${staffList.slice(0, 2).join('／')}）` : ''}。映像表現と構成の丁寧さも見逃せません。`,
    );
  }
  if (songLabels.length > 0) {
    point2Parts.push(`さらに主題歌 ${songLabels.join('、')} が作品の世界観と感情の盛り上がりを強く後押ししています。`);
  }
  const point2Body =
    point2Parts.length > 0
      ? point2Parts.join('')
      : `『${title}』では、個性豊かな登場人物たちの関係性や声優陣の繊細な演技が見どころ。公式PVから声の雰囲気や作画テンポを確かめるだけでも魅力が伝わってきます。`;

  // Point 3: Current Buzz & How to Enjoy
  const point3Parts: string[] = [];
  if (metricBits.length > 0) {
    point3Parts.push(`現在の支持状況は ${metricBits.join(' ／ ')}。`);
  }
  if (metrics.niconicoCommentRatio && metrics.niconicoCommentRatio >= 14) {
    point3Parts.push('コメント率が高く、視聴者同士のツッコミや考察と合わせて観るとさらに楽しめる盛り上がりを見せています。');
  } else if (metrics.netflixRank) {
    point3Parts.push('配信ランキングでも上位を維持しており、見放題で途中から追いかけやすい定番ヒット作になっています。');
  } else if (broadcastInfo) {
    point3Parts.push(`${broadcastInfo} などの放送・配信枠で追いかけやすいタイミングです。`);
  }
  point3Parts.push('アニメ本編が気に入ったら、原作書籍やBlu-rayで細かな心理描写や伏線まで深掘りすると二度楽しめます。');
  const point3Body = point3Parts.join('');

  const deepPoints: SpotlightDeepPoint[] = [
    { heading: `${title}の物語・世界観の引き込み力`, body: point1Body },
    {
      heading: mainCastNames.length > 0 || studioText ? '豪華キャスト・制作陣・主題歌が生む完成度' : 'キャラクターの掛け合いと演出の魅力',
      body: point2Body,
    },
    { heading: 'データで見る今の注目度と楽しみ方', body: point3Body },
  ];

  const characterFocus =
    characters.length > 0
      ? `${characters
          .slice(0, 4)
          .map((c) => `${c.name}${c.voiceActor ? `（CV: ${c.voiceActor}）` : ''}`)
          .join('、')} を中心に、それぞれの立場や価値観が交差する人間ドラマが本作の推進力です。${characters[0]?.description ? `特に ${characters[0].name} は「${characters[0].description.slice(0, 75)}${characters[0].description.length > 75 ? '…' : ''}」という個性的な魅力で物語を牽引します。` : '声優陣の掛け合いにも注目して観ると、各エピソードの面白さが一段と際立ちます。'}`
      : `『${title}』の個性豊かなキャラクターたちの距離感や成長過程に注目しながら観るのがおすすめです。`;

  const durationText = dossier?.durationMinutes ? `1話あたり約${dossier.durationMinutes}分` : '1話あたり約24分前後';
  const watchingGuide =
    relations.length > 0
      ? `まずは ${relations[0].seasonYear ? `${relations[0].seasonYear}年の` : ''}「${relations[0].title}」など関連作とのつながりを押さえて視聴順を確認しておくと安心です（${durationText}${episodeInfo ? `／${episodeInfo}` : ''}）。記事内のAmazon Prime Video・ABEMAリンクから最新の配信状況をチェックできます。`
      : `まずは第1話や公式PVから雰囲気を掴んでみてください（${durationText}${episodeInfo ? `／${episodeInfo}` : ''}）。記事内のAmazon Prime Video・ABEMA・公式サイトリンクから、今すぐ視聴できる配信先や放送情報を確認できます。`;

  const recommendedAudience =
    buildAnimeAudienceFromGenres(genres) ??
    (metrics.netflixRank
      ? '配信で外さない人気話題作から観始めたい人'
      : '物語・キャラクターの両方をじっくり味わいたいアニメファン');

  // Honest, data-grounded 2-sided viewer reception analysis (no fabricated quotes)
  const vr = dossier?.viewerReception ?? null;
  const tagLabels = (vr?.viewerTags ?? []).map((t) => t.label);
  const topNicoEp = vr?.niconicoTopEpisodes?.[0] ?? null;
  let overallVerdict = '';
  if (vr && vr.scoredVotersCount >= 30 && vr.averageScore !== null) {
    const scoreBits = [`平均${vr.averageScore}/100点（${vr.scoredVotersCount.toLocaleString('ja-JP')}人投票）`];
    if (vr.tier90To100Pct !== null) scoreBits.push(`90点以上が${vr.tier90To100Pct}%`);
    if (vr.completionOrContinuePct !== null && vr.dropRatePct !== null) {
      scoreBits.push(`継続・完走率${vr.completionOrContinuePct}%／離脱率${vr.dropRatePct}%`);
    }
    if (vr.tier90To100Pct !== null && vr.tier90To100Pct >= 60 && (vr.dropRatePct ?? 100) <= 3.5) {
      overallVerdict = `AniList統計では ${scoreBits.join('・')} と突出した安定感。視聴を始めた人の大多数が離脱せず満足している、極めて評価の高い作品です。`;
    } else if ((vr.tier60OrBelowPct ?? 0) >= 15) {
      overallVerdict = `AniList統計では ${scoreBits.join('・')} と、熱烈な支持層がある一方で作風の合う・合わないがはっきり分かれる評価傾向です。`;
    } else {
      overallVerdict = `AniList統計では ${scoreBits.join('・')}。コアなファンを中心に堅実な支持を集めています。`;
    }
    if (topNicoEp) {
      overallVerdict += ` 国内ニコニコでは${topNicoEp.episodeLabel}が${topNicoEp.commentCounter.toLocaleString('ja-JP')}コメントを記録し、実況の熱量も確認できます。`;
    }
  } else if (topNicoEp) {
    overallVerdict = `国内ニコニコ公式配信では ${topNicoEp.episodeLabel} が ${topNicoEp.viewCounter.toLocaleString('ja-JP')}再生・${topNicoEp.commentCounter.toLocaleString('ja-JP')}コメント（コメ率${topNicoEp.commentRatioPct}%）と高い盛り上がりを見せています。`;
  } else if (vr && vr.planningCount > 0) {
    overallVerdict = `AniList上で視聴予定登録が ${vr.planningCount.toLocaleString('ja-JP')}人 集まっており、評価スコアは今後の視聴者投票の蓄積待ちの段階です。`;
  } else {
    overallVerdict = `『${title}』は現在 ${genreLabel} ジャンルで注目されている作品です。公開統計と作風の特徴から、支持されやすい点と視聴前に気をつけたい点を整理しました。`;
  }

  const praisedPoints: string[] = [];
  if (vr && vr.viewerTags.length > 0) {
    const topTagsText = vr.viewerTags
      .slice(0, 3)
      .map((t) => `${t.label}（合意率${t.agreementPct}%）`)
      .join('・');
    praisedPoints.push(`視聴者投票タグでは ${topTagsText} が上位に入り、作品ならではの持ち味が明確に評価されています。`);
  }
  if (topNicoEp) {
    praisedPoints.push(`国内配信では ${topNicoEp.episodeLabel} に ${topNicoEp.commentCounter.toLocaleString('ja-JP')}コメント（コメ率${topNicoEp.commentRatioPct}%）が集中しており、見どころの回で視聴者の反応が大きく跳ねています。`);
  }
  if (studioText || mainCastNames.length > 0) {
    praisedPoints.push(`${studioText ? `${studioText}による作画・演出` : 'テンポよくまとめられた構成'}${mainCastNames.length > 0 ? `と、${mainCastNames.slice(0, 2).join('・')}らの演技の相性` : ''}が作品の説得力を支えています。`);
  }
  if (praisedPoints.length < 3 && premise) {
    praisedPoints.push(`序盤から「${premise.slice(0, 58)}${premise.length > 58 ? '…' : ''}」という明確なフックがあり、1話目の段階で方向性を掴みやすい構成です。`);
  }
  while (praisedPoints.length < 3) {
    praisedPoints.push(
      praisedPoints.length === 1
        ? `${genreLabel}の要素を軸に、キャラクター同士の関係性や掛け合いでテンポよく観進められる点が好評です。`
        : '放送・配信で追いかけやすく、気になったら第1話や公式PVからすぐ作品の空気感を確かめられます。',
    );
  }

  const divisiveOrCautionPoints: string[] = [];
  const hasTag = (re: RegExp) => tagLabels.some((l) => re.test(l));
  if (hasTag(/お色気|下ネタ/)) {
    divisiveOrCautionPoints.push('お色気・下ネタ寄りのギャグ描写が強めに含まれるため、王道の爽やか学園ものを期待する人や家族と一緒に観る場面では好みが分かれます。');
  }
  if (hasTag(/シュール|不条理|パロディ|風刺/)) {
    divisiveOrCautionPoints.push('シュールギャグやパロディ要素が濃いため、タイトルからシリアスな王道ファンタジーを想像していると、序盤のカオスな温度感にギャップを感じやすい点に注意です。');
  }
  if (hasTag(/推理|謎解き|歴史|宮廷政治/) && divisiveOrCautionPoints.length < 2) {
    divisiveOrCautionPoints.push('専門知識や人間関係の伏線を丁寧に描くため、序盤から派手なバトル展開を求める視聴者には落ち着いたテンポに映る場合があります。');
  }
  if (hasTag(/流血|ハード|シリアス|悲劇/) && divisiveOrCautionPoints.length < 2) {
    divisiveOrCautionPoints.push('ハードな描写や重い展開が含まれる回もあるため、気楽に癒やされたい気分の日にはやや重く感じる可能性があります。');
  }
  if (vr && vr.tier60OrBelowPct !== null && vr.tier60OrBelowPct >= 15 && divisiveOrCautionPoints.length < 2) {
    divisiveOrCautionPoints.push(`スコア投票の ${vr.tier60OrBelowPct}% が60点以下を付けており、ノリや構成が合わない層も一定数いる「人を選ぶ」側面があります。`);
  }
  if (divisiveOrCautionPoints.length === 0) {
    divisiveOrCautionPoints.push(`${genreLabel}特有のテンポや会話劇のノリが合うかどうかは個人差が出やすいポイントです。`);
  }
  if (divisiveOrCautionPoints.length < 2) {
    divisiveOrCautionPoints.push('設定やキャラクターが増えていく中盤以降は情報量も増えるため、まずは公式PVと第1〜2話でテンポや空気感が自分に合うか試すのが失敗しにくい見方です。');
  }

  const viewerReceptionAnalysis: SpotlightViewerAnalysis = {
    overallVerdict,
    praisedPoints: praisedPoints.slice(0, 3),
    divisiveOrCautionPoints: divisiveOrCautionPoints.slice(0, 2),
  };

  // Module 4A: Worldbuilding keywords (3-4 spoiler-free beginner terms)
  const worldKeywords: SpotlightWorldKeyword[] = (dossier?.glossaryTerms ?? [])
    .slice(0, 4)
    .map((g) => ({
      term: g.reading ? `${g.term}（${g.reading}）` : g.term,
      description: g.description,
    }));
  if (worldKeywords.length < 3 && sourceLabel) {
    worldKeywords.push({
      term: sourceLabel,
      description: `本作は${sourceLabel}をベースに映像化されており、原作とアニメの表現の違いを比べて楽しむこともできます。`,
    });
  }
  if (worldKeywords.length < 3 && studioText) {
    worldKeywords.push({
      term: `制作：${studioText}`,
      description: `アニメーション制作を担当。映像表現や色彩設計、キャラクターの演技演出で作品の世界観を形作っています。`,
    });
  }
  for (const g of genres) {
    if (worldKeywords.length >= 3) break;
    if (worldKeywords.some((wk) => wk.term.includes(g))) continue;
    worldKeywords.push({
      term: g,
      description: `本作の中核をなすジャンル要素のひとつ。序盤のエピソードからこの作風の方向性がしっかり表れています。`,
    });
  }

  // Module 3: Behind-the-scenes production highlights (2-3 concrete facts)
  const productionHighlights: string[] = [];
  if (dossier?.productionNotesRaw) {
    const rawSentences = dossier.productionNotesRaw
      .split(/(?<=。)\s*|\n+/)
      .map((s) => s.trim())
      .filter((s) => s.length >= 28 && s.length <= 180);
    for (const sent of rawSentences) {
      if (productionHighlights.length >= 3) break;
      productionHighlights.push(sent);
    }
  }
  if (productionHighlights.length < 2 && (studioText || staffList.length > 0)) {
    productionHighlights.push(
      `${studioText ? `${studioText}がアニメーション制作を担当し、` : ''}${staffList.length > 0 ? `${staffList.slice(0, 3).join('／')} の布陣で` : ''}原作の魅力を映像テンポと色彩に落とし込んでいます。`,
    );
  }
  if (productionHighlights.length < 2 && songLabels.length > 0) {
    productionHighlights.push(
      `主題歌は ${songLabels.join('、')} が担当し、本編のトーンと感情の盛り上がりを音楽面から支えています。`,
    );
  }

  // Module 2: Original source & adaptation guide
  const bibSummary = (dossier?.sourceBibliographySummary ?? '').trim();
  const isOriginalAnime = sourceLabel === 'オリジナルアニメ';
  const sourceGuide: SpotlightSourceGuide = isOriginalAnime
    ? {
        continuationHint: `『${title}』はオリジナルアニメ作品のため、本編視聴前に原作巻数を予習する必要はありません。まずは第1話からそのまま作品世界に入れます。`,
        versionDifferences:
          bibSummary ||
          '公式Blu-rayやコミカライズ・ノベライズ展開が出ている場合は、アニメ本編とは異なる掘り下げや特典要素も楽しめます。',
      }
    : {
        continuationHint: bibSummary
          ? `アニメで気になったら原作もチェックしてみてください。公開書誌メモ：${bibSummary.slice(0, 145)}${bibSummary.length > 145 ? '…' : ''}`
          : `${sourceLabel ? `${sourceLabel}として展開されている` : ''}『${title}』は、アニメで省かれがちな細かな心理描写や設定補足まで原作でじっくり味わえます。`,
        versionDifferences:
          bibSummary.includes('2誌') || bibSummary.includes('並行')
            ? '複数のコミカライズ版や小説版が並行展開されている場合、作画や構成のテンポ、視点の掘り下げ方がそれぞれ異なります。下のAmazon・Yahoo!リンクから各版の試し読み・評価を見比べるのがおすすめです。'
            : `${sourceLabel ? `${sourceLabel}とアニメ版では、` : '原作とアニメ版では、'}テンポや細部のギャグ・心理描写に違いが出ることがあります。まずは気になる巻やコミカライズ版から手に取ってみてください。`,
      };

  // Module 4B: Spoiler-free episode reaction captions
  const episodeHighlights: Record<string, string> = {};
  for (const ep of vr?.niconicoTopEpisodes ?? []) {
    episodeHighlights[ep.contentId] =
      `${ep.commentCounter.toLocaleString('ja-JP')}コメント・コメ率${ep.commentRatioPct}%を記録し、視聴者のリアクションが集中した注目回です。`;
  }

  // Module 5: Fan-voted recommendation similarity captions
  const recommendationReasons: Record<string, string> = {};
  for (const rec of dossier?.fanRecommendations ?? []) {
    recommendationReasons[rec.title] =
      `視聴者類似投票で+${rec.votes}票を獲得${rec.averageScore ? `（平均${rec.averageScore}点）` : ''}。作風や満足感の傾向が近い定番のおすすめ作です。`;
  }

  const analystInsight = `『${title}』は${genreLabel}の魅力を押さえつつ、${studioText ? `${studioText}による` : ''}映像・演出力と${metricBits.length > 0 ? '確かな視聴人気' : '濃密な物語性'}を兼ね備えた1本です。まずは公式PVと序盤エピソードで空気感を試してみてください。`;
  const riskNote = '各サービスの配信状況・放送日時・関連商品の価格や在庫は変動する場合があります。最新情報は必ず各公式サイトおよびストアでご確認ください。';

  return {
    leadParagraph,
    storyOverview,
    deepPoints,
    characterFocus,
    watchingGuide,
    recommendedAudience,
    viewerReceptionAnalysis,
    worldKeywords: worldKeywords.slice(0, 4),
    productionHighlights: productionHighlights.slice(0, 3),
    sourceGuide,
    ...(Object.keys(episodeHighlights).length > 0 ? { episodeHighlights } : {}),
    ...(Object.keys(recommendationReasons).length > 0 ? { recommendationReasons } : {}),
    analystInsight,
    riskNote,
    generatedBy: 'rule-based',
  };
}

export async function generateSpotlightDeepDive(
  input: SpotlightDeepDiveInput,
  options: GeminiEnhanceOptions = {},
): Promise<SpotlightDeepDiveCommentary> {
  const fallback = buildRuleBasedSpotlightDeepDive(input);
  const enableAi = options.enableAi ?? true;
  const apiKey = (options.apiKey ?? process.env.GEMINI_API_KEY ?? '').trim();
  const model =
    (options.model ?? process.env.GEMINI_MODEL ?? 'gemini-2.5-flash').trim() || 'gemini-2.5-flash';
  const fetchImpl = options.fetchImpl ?? fetch;
  const timeoutMs = options.timeoutMs ?? 45000;

  if (!enableAi || !apiKey) {
    return fallback;
  }

  const prompt = [
    `あなたはアニメ専門Webマガジンの辛口かつ誠実な編集長です。今回は『${input.title}』**1作品だけ**を徹底深掘りし、読者が「本当に観る価値があるか・自分に合うか・次に何を読む／観るべきか」を判断できる決定版特集記事を作成してください。`,
    '【厳守ルール】',
    `1. 必ず『${input.title}』のみについて書くこと。他のアニメ作品の設定・要素（「探偵」等の無関係なモチーフ）を絶対に混ぜないこと。`,
    '2. 入力JSONに含まれていないキャラクター名・声優名・制作会社・曲名・巻数・制作秘話・順位・数値を絶対に捏造しないこと。',
    '3. **禁止表現**：『圧倒的な世界観』『個性豊かなキャラクターたちが織りなす』『目が離せません』『今絶対に観るべき』『珠玉のエンターテインメント』のような中身のない宣伝パンフレット調の美辞麗句だけで埋めないこと。',
    '4. **架空口コミの捏造禁止**：「『神アニメでした！』（20代男性）」のような架空の個人コメント・引用カギ括弧レビューは絶対に作らないこと。必ず提供された統計数値（スコア分布・継続/離脱率・視聴者タグ合意率・ニコニコ各話コメント数・国内視聴者数・類似投票数）を根拠に、一般視聴者の評価傾向を率直に言語化すること。',
    '5. 褒めちぎるだけでなく、低評価層・途中離脱層が出やすいポイントや視聴前の注意点（例：下ネタ・お色気ノリの強さ、タイトルと実際のシュールギャグ作風のギャップ、会話劇中心で序盤がじっくり進む点、毒・事件描写の生々しさ等）を誠実に書くこと。',
    '6. Wikipediaの文章を丸写しせず、また終盤の重大なネタバレ（黒幕・犯人・結末・死亡等）は避けること。',
    '7. 「ベイズ平均」「Zスコア」「API」「スクレイピング」「有効ソース」等の技術用語や断定的な投資煽り表現を使わないこと。',
    '8. 以下のJSONスキーマのみを返すこと:',
    '   {"leadParagraph":"...","storyOverview":"...","deepPoints":[{"heading":"...","body":"..."},{"heading":"...","body":"..."},{"heading":"...","body":"..."}],"characterFocus":"...","watchingGuide":"...","recommendedAudience":"...","viewerReceptionAnalysis":{"overallVerdict":"...","praisedPoints":["...","...","..."],"divisiveOrCautionPoints":["...","..."]},"worldKeywords":[{"term":"...","description":"..."}],"productionHighlights":["...","..."],"sourceGuide":{"continuationHint":"...","versionDifferences":"..."},"episodeHighlights":{"<contentId>":"..."},"recommendationReasons":{"<recTitle>":"..."},"characterBlurbs":{"<キャラ名>":"40〜80文字のネタバレなし紹介"},"analystInsight":"...","riskNote":"..."}',
    '   - leadParagraph: 110〜180文字（作品の個性と「どんな視聴者評価か」の結論）',
    '   - storyOverview: 220〜380文字（ネタバレなしの導入あらすじ。改行は\\n\\nで2段落可）',
    '   - deepPoints: 必ず3件。各 heading は12〜28文字、body は120〜200文字（①物語・世界観の具体像 ②キャラ/声優/制作/音楽 ③今の視聴データ・楽しみ方）',
    '   - characterFocus: 120〜220文字（主要キャラと声優の掛け合いの特徴）',
    '   - watchingGuide: 110〜200文字（話数テンポ・関連作/シリーズ視聴順・見始めるコツ）',
    '   - recommendedAudience: 25〜70文字',
    '   - viewerReceptionAnalysis.overallVerdict: 70〜150文字（スコア分布・離脱率・ニコニコ反応を引用した総合判定）',
    '   - viewerReceptionAnalysis.praisedPoints: 必ず3件（各55〜115文字）。タグ合意率やコメント沸騰回など具体根拠を入れること',
    '   - viewerReceptionAnalysis.divisiveOrCautionPoints: 必ず2件（各55〜115文字）。好みが分かれる点・視聴前の注意点を率直に書くこと',
    '   - worldKeywords: 3〜4件（各 description は45〜95文字。dossier.glossaryTerms や storyPremise に基づく初見向けネタバレなし用語・設定解説）',
    '   - productionHighlights: 2〜3件（各65〜135文字。dossier.productionNotesRaw・studios・mainStaff・themeSongs の事実に基づく監督/演出/色彩/音楽/原作誕生などの制作こだわり裏話）',
    '   - sourceGuide.continuationHint: 80〜170文字（原作区分・既刊情報・アニメ視聴後に原作を読む目安。巻数が入力データに明記されている場合のみ具体記載し、未記載なら推測断定しないこと）',
    '   - sourceGuide.versionDifferences: 80〜170文字（小説版と漫画版の違い、2誌並行コミカライズの特徴、外伝・特典・実写ショートドラマ等の展開の魅力）',
    '   - episodeHighlights: dossier.viewerReception.niconicoTopEpisodes の各 contentId について、35〜80文字のネタバレなし神回見どころ（犯人・結末のネタバレ厳禁）',
    '   - recommendationReasons: dossier.fanRecommendations の各 title について、35〜75文字で「なぜ本作が好きな人に刺さるか」の共通点',
    '   - characterBlurbs: dossier.characters の各キャラ名（特に description が null のキャラ）について、作品の事実関係に即した40〜80文字の簡潔な人物紹介（詳細不明な場合は役柄・立ち位置のみにとどめ捏造しない）',
    '   - analystInsight: 110〜180文字',
    '   - riskNote: 45〜100文字',
    '',
    '【対象作品データ（この1作品のみ）】',
    JSON.stringify(input),
  ].join('\n');

  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;

  try {
    const res = await fetchImpl(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: {
          temperature: 0.45,
          responseMimeType: 'application/json',
        },
      }),
      signal: AbortSignal.timeout(timeoutMs),
    });
    if (!res.ok) {
      console.warn(
        `[geminiEnhancer] Spotlight Gemini API returned HTTP ${res.status}; falling back to rule-based.`,
      );
      return fallback;
    }
    const payload = (await res.json()) as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
    };
    const rawText = payload.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!rawText) return fallback;
    const parsed = JSON.parse(stripJsonFence(rawText)) as Partial<SpotlightDeepDiveCommentary>;

    const leadParagraph = typeof parsed.leadParagraph === 'string' ? parsed.leadParagraph.trim() : '';
    const storyOverview = typeof parsed.storyOverview === 'string' ? parsed.storyOverview.trim() : '';
    const characterFocus = typeof parsed.characterFocus === 'string' ? parsed.characterFocus.trim() : '';
    const watchingGuide = typeof parsed.watchingGuide === 'string' ? parsed.watchingGuide.trim() : '';
    const recommendedAudience =
      typeof parsed.recommendedAudience === 'string' ? parsed.recommendedAudience.trim() : '';
    const analystInsight = typeof parsed.analystInsight === 'string' ? parsed.analystInsight.trim() : '';
    const riskNote = typeof parsed.riskNote === 'string' ? parsed.riskNote.trim() : '';

    const rawPoints = Array.isArray(parsed.deepPoints) ? parsed.deepPoints : [];
    const validPoints: SpotlightDeepPoint[] = rawPoints
      .filter(
        (p): p is SpotlightDeepPoint =>
          Boolean(p) &&
          typeof p.heading === 'string' &&
          p.heading.trim().length >= 6 &&
          typeof p.body === 'string' &&
          p.body.trim().length >= 70,
      )
      .map((p) => ({ heading: p.heading.trim(), body: p.body.trim() }))
      .slice(0, 3);

    const rawVr = parsed.viewerReceptionAnalysis;
    const validVerdict =
      typeof rawVr?.overallVerdict === 'string' && rawVr.overallVerdict.trim().length >= 45
        ? rawVr.overallVerdict.trim()
        : '';
    const validPraised = Array.isArray(rawVr?.praisedPoints)
      ? rawVr.praisedPoints
          .filter((s): s is string => typeof s === 'string' && s.trim().length >= 25)
          .map((s) => s.trim())
          .slice(0, 3)
      : [];
    const validDivisive = Array.isArray(rawVr?.divisiveOrCautionPoints)
      ? rawVr.divisiveOrCautionPoints
          .filter((s): s is string => typeof s === 'string' && s.trim().length >= 25)
          .map((s) => s.trim())
          .slice(0, 2)
      : [];

    const viewerReceptionAnalysis: SpotlightViewerAnalysis =
      validVerdict && validPraised.length >= 2 && validDivisive.length >= 1
        ? {
            overallVerdict: validVerdict,
            praisedPoints: validPraised,
            divisiveOrCautionPoints: validDivisive,
          }
        : fallback.viewerReceptionAnalysis;

    const characterBlurbs: Record<string, string> = {};
    if (parsed.characterBlurbs && typeof parsed.characterBlurbs === 'object') {
      for (const [charName, blurb] of Object.entries(parsed.characterBlurbs)) {
        const cleanName = charName.trim();
        const cleanBlurb = typeof blurb === 'string' ? blurb.trim() : '';
        if (cleanName && cleanBlurb.length >= 12 && cleanBlurb.length <= 160) {
          characterBlurbs[cleanName] = cleanBlurb;
        }
      }
    }

    if (
      !leadParagraph ||
      !storyOverview ||
      !analystInsight ||
      !riskNote ||
      validPoints.length < 3
    ) {
      return fallback;
    }

    const rawKeywords = Array.isArray(parsed.worldKeywords) ? parsed.worldKeywords : [];
    const validKeywords: SpotlightWorldKeyword[] = rawKeywords
      .filter(
        (k): k is SpotlightWorldKeyword =>
          Boolean(k) &&
          typeof k.term === 'string' &&
          k.term.trim().length >= 2 &&
          typeof k.description === 'string' &&
          k.description.trim().length >= 20,
      )
      .map((k) => ({ term: k.term.trim(), description: k.description.trim() }))
      .slice(0, 4);
    const worldKeywords = validKeywords.length >= 2 ? validKeywords : fallback.worldKeywords;

    const rawProd = Array.isArray(parsed.productionHighlights) ? parsed.productionHighlights : [];
    const validProd = rawProd
      .filter((s): s is string => typeof s === 'string' && s.trim().length >= 25)
      .map((s) => s.trim())
      .slice(0, 3);
    const productionHighlights =
      validProd.length >= 2 ? validProd : fallback.productionHighlights;

    const rawSg = parsed.sourceGuide;
    const sourceGuide: SpotlightSourceGuide = {
      continuationHint:
        typeof rawSg?.continuationHint === 'string' && rawSg.continuationHint.trim().length >= 30
          ? rawSg.continuationHint.trim()
          : fallback.sourceGuide.continuationHint,
      versionDifferences:
        typeof rawSg?.versionDifferences === 'string' && rawSg.versionDifferences.trim().length >= 30
          ? rawSg.versionDifferences.trim()
          : fallback.sourceGuide.versionDifferences,
    };

    const episodeHighlights: Record<string, string> = {
      ...(fallback.episodeHighlights ?? {}),
    };
    if (parsed.episodeHighlights && typeof parsed.episodeHighlights === 'object') {
      for (const [cid, note] of Object.entries(parsed.episodeHighlights)) {
        const cleanCid = cid.trim();
        const cleanNote = typeof note === 'string' ? note.trim() : '';
        if (cleanCid && cleanNote.length >= 16 && cleanNote.length <= 140) {
          episodeHighlights[cleanCid] = cleanNote;
        }
      }
    }

    const recommendationReasons: Record<string, string> = {
      ...(fallback.recommendationReasons ?? {}),
    };
    if (parsed.recommendationReasons && typeof parsed.recommendationReasons === 'object') {
      for (const [recTitle, note] of Object.entries(parsed.recommendationReasons)) {
        const cleanTitle = recTitle.trim();
        const cleanNote = typeof note === 'string' ? note.trim() : '';
        if (cleanTitle && cleanNote.length >= 16 && cleanNote.length <= 140) {
          recommendationReasons[cleanTitle] = cleanNote;
        }
      }
    }

    const allText = [
      leadParagraph,
      storyOverview,
      characterFocus,
      watchingGuide,
      recommendedAudience,
      analystInsight,
      riskNote,
      viewerReceptionAnalysis.overallVerdict,
      ...viewerReceptionAnalysis.praisedPoints,
      ...viewerReceptionAnalysis.divisiveOrCautionPoints,
      ...worldKeywords.map((k) => `${k.term}\n${k.description}`),
      ...productionHighlights,
      sourceGuide.continuationHint,
      sourceGuide.versionDifferences,
      ...Object.values(episodeHighlights),
      ...Object.values(recommendationReasons),
      ...Object.values(characterBlurbs),
      ...validPoints.map((p) => `${p.heading}\n${p.body}`),
    ].join('\n');
    if (containsForbiddenClaims(allText).length > 0) {
      return fallback;
    }

    return {
      leadParagraph,
      storyOverview,
      deepPoints: validPoints,
      characterFocus: characterFocus || fallback.characterFocus,
      watchingGuide: watchingGuide || fallback.watchingGuide,
      recommendedAudience: recommendedAudience || fallback.recommendedAudience,
      viewerReceptionAnalysis,
      worldKeywords,
      productionHighlights,
      sourceGuide,
      ...(Object.keys(episodeHighlights).length > 0 ? { episodeHighlights } : {}),
      ...(Object.keys(recommendationReasons).length > 0 ? { recommendationReasons } : {}),
      ...(Object.keys(characterBlurbs).length > 0 ? { characterBlurbs } : {}),
      analystInsight,
      riskNote,
      generatedBy: 'gemini',
      model,
    };
  } catch (err) {
    console.warn(
      `[geminiEnhancer] Spotlight Gemini API failed; falling back to rule-based: ${err instanceof Error ? err.message : String(err)}`,
    );
    return fallback;
  }
}

export interface AnimeNewsDigestInput {
  asOfDateJst: string;
  nextSeasonLabelJa: string;
  clusteredTopics: Array<{
    topicKey: string;
    categoryBadge: string;
    coverageCount: number;
    representativeHeadline: string;
    factualHeadlines: string[];
  }>;
  recentPvs: Array<{
    videoId: string;
    title: string;
    channelTitle: string;
    matchedTitle?: string;
    publishedAt: string;
  }>;
  nextSeasonWorks: Array<{
    nativeTitle: string;
    popularity: number;
    startDateLabel?: string | null;
    studioName?: string | null;
    sourceLabel?: string | null;
    genres: string[];
    trailerTitle?: string | null;
  }>;
}

const THIRD_PARTY_OUTLET_NAMES_PATTERN =
  /Yahoo!ニュース|アニメ！アニメ！|コミックナタリー|ナタリー|オリコンニュース|ORICON NEWS|クランクイン！|4Gamer\.net|KAI-YOU|ファミ通|PASH! PLUS|ENCOUNT|マイナビニュース|ライブドアニュース|WEBザテレビジョン|アニメハック|au Webポータル|MANTANWEB|ねとらぼ|アニメイトタイムズ/gi;

function sanitizeNewsProse(text: string): string {
  return text
    .replace(THIRD_PARTY_OUTLET_NAMES_PATTERN, '')
    .replace(/https?:\/\/\S+/gi, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export function buildRuleBasedAnimeNewsDigest(
  input: AnimeNewsDigestInput,
): AnimeNewsDigestCommentary {
  const topTopic = input.clusteredTopics[0];
  const topNext = input.nextSeasonWorks[0];

  const leadBits: string[] = [];
  if (topTopic) {
    leadBits.push(
      `今週のアニメ界は「${sanitizeNewsProse(topTopic.representativeHeadline).slice(0, 48)}」をはじめとする${input.clusteredTopics.length}大トピックが話題に。`,
    );
  } else {
    leadBits.push(`${input.asOfDateJst}時点のアニメ最新動向と公式映像を整理しました。`);
  }
  if (topNext) {
    leadBits.push(
      `さらに${input.nextSeasonLabelJa}新作の期待度1位は『${topNext.nativeTitle}』（期待登録${topNext.popularity.toLocaleString('ja-JP')}人）。最新公式PVとあわせてチェックできます。`,
    );
  } else if (input.recentPvs.length > 0) {
    leadBits.push(`今週解禁された重複なしの最新公式PV ${input.recentPvs.length}本もすぐ再生できます。`);
  }

  const topics: AnimeNewsDigestTopicCommentary[] = input.clusteredTopics.map((t) => {
    const cleanAngles = t.factualHeadlines.map(sanitizeNewsProse).filter(Boolean);
    const headline = cleanAngles[0] || sanitizeNewsProse(t.representativeHeadline);
    const whatHappened =
      cleanAngles.length >= 2
        ? `${cleanAngles[0]}。続報・関連情報として「${cleanAngles[1].slice(0, 68)}」といった動きも報じられています。`
        : `${headline}。国内外のアニメファンの間で大きな注目を集めています。`;
    const whyItMatters =
      t.coverageCount >= 3
        ? `複数メディア計${t.coverageCount}件で取り上げられた注目度の高いニュースです。放送時期・続編・関連展開の続報にも注目です。`
        : t.categoryBadge === '新作・制作決定'
          ? '新企画や続編の初動情報は、放送前に原作や前作シリーズを予習しておく絶好のタイミングです。'
          : '公式発表や映像解禁のタイミングで振り返っておくと、今後の話題に乗りやすくなります。';
    return {
      topicKey: t.topicKey,
      headline,
      whatHappened,
      whyItMatters,
    };
  });

  const pvNotes: Record<string, string> = {};
  for (const pv of input.recentPvs) {
    const workLabel = pv.matchedTitle ? `『${pv.matchedTitle}』` : '注目アニメ';
    const isSpecialEdOrOp = /OP|ED|主題歌|ノンクレジット|スペシャル/i.test(pv.title);
    const isNextTrailer = /2027|放送開始|解禁|ティザー|予告|PV/i.test(pv.title);
    if (isSpecialEdOrOp) {
      pvNotes[pv.videoId] = `${workLabel}の主題歌・映像演出をそのまま楽しめる公式映像。音楽と世界観の相性をすぐ体感できます。`;
    } else if (isNextTrailer) {
      pvNotes[pv.videoId] = `${workLabel}の最新予告映像。作画テンポや声の雰囲気、新シーズンの空気感をチェックできます。`;
    } else {
      pvNotes[pv.videoId] = `${pv.channelTitle}公開の${workLabel}公式映像。記事内プレーヤーからそのまま無料で視聴できます。`;
    }
  }

  const nextSeasonNotes: Record<string, string> = {};
  for (const w of input.nextSeasonWorks) {
    const bits: string[] = [];
    if (w.startDateLabel) bits.push(`${w.startDateLabel}放送・配信予定`);
    if (w.studioName) bits.push(`制作は${w.studioName}`);
    if (w.sourceLabel) bits.push(w.sourceLabel);
    const genreText = w.genres.length > 0 ? `${w.genres.slice(0, 2).join('・')}好きに注目の一本。` : '';
    nextSeasonNotes[w.nativeTitle] =
      `${bits.length > 0 ? `${bits.join('／')}。` : ''}期待登録${w.popularity.toLocaleString('ja-JP')}人を集める${input.nextSeasonLabelJa}の注目作です。${genreText}`;
  }

  const analystInsight = topNext
    ? `今週は大型発表のニュースに加えて、${input.nextSeasonLabelJa}スタートの注目作（1位『${topNext.nativeTitle}』ほか）のPV・公式サイトが出揃いつつあります。続編ものは放送前にPrime VideoやABEMAで前作をさらい、完全新作は公式PVで雰囲気を確かめておくと失敗しにくくなります。`
    : '今週発表された新作・映像情報と公式PVをまとめてチェックし、気になる作品は放送開始前に配信先や原作を確認しておくのがおすすめです。';

  return {
    leadParagraph: leadBits.join(''),
    topics,
    pvNotes,
    nextSeasonNotes,
    analystInsight,
    riskNote: '放送開始日・配信状況・キャンペーン内容・商品価格は変更される場合があります。最新情報は必ず各公式サイトにてご確認ください。',
    generatedBy: 'rule-based',
  };
}

export async function generateAnimeNewsDigest(
  input: AnimeNewsDigestInput,
  options: GeminiEnhanceOptions = {},
): Promise<AnimeNewsDigestCommentary> {
  const fallback = buildRuleBasedAnimeNewsDigest(input);
  const enableAi = options.enableAi ?? true;
  const apiKey = (options.apiKey ?? process.env.GEMINI_API_KEY ?? '').trim();
  const model =
    (options.model ?? process.env.GEMINI_MODEL ?? 'gemini-2.5-flash').trim() || 'gemini-2.5-flash';
  const fetchImpl = options.fetchImpl ?? fetch;
  const timeoutMs = options.timeoutMs ?? 45000;

  if (!enableAi || !apiKey) {
    return fallback;
  }

  const prompt = [
    `あなたは日本のアニメ専門Webマガジンの編集長です。${input.asOfDateJst}公開の「今週のアニメ最新ニュース＆${input.nextSeasonLabelJa}新作期待度特集」を執筆してください。`,
    '【厳守ルール】',
    '1. 入力JSONに含まれないキャスト名・制作会社・放送日・巻数・数値を絶対に捏造しないこと。',
    '2. **他社ニュース媒体名やURLを本文に絶対に出さないこと**（Yahoo!ニュース、ナタリー、オリコン、アニメ！アニメ！等の名前・リンクは禁止）。事実のみを完全オリジナルの日本語で要約すること。',
    '3. 「笑いありミステリーあり」「目を離せません」「色褪せない魅力」「圧巻のクオリティ」などの空虚な宣伝文句を禁止し、何が発表されたか・何が注目かを具体的に書くこと。',
    '4. 「ベイズ平均」「Zスコア」「API」「スクレイピング」「RSS」などのシステム技術用語を使わないこと。',
    '5. 必ず以下のJSONスキーマのみを返すこと:',
    '   {"leadParagraph":"...","topics":[{"topicKey":"...","headline":"...","whatHappened":"...","whyItMatters":"..."}],"pvNotes":{"<videoId>":"..."},"nextSeasonNotes":{"<nativeTitle>":"..."},"analystInsight":"...","riskNote":"..."}',
    '   - leadParagraph: 95〜165文字（今週最大のニュース＋来期期待1位に直結する導入）',
    '   - topics: 入力の clusteredTopics と同じ topicKey・同じ順序で全件返すこと',
    '     - headline: 20〜48文字（媒体名なしの明快な見出し）',
    '     - whatHappened: 70〜145文字（複数見出しの事実を重複なく統合した要約）',
    '     - whyItMatters: 45〜100文字（アニメファン目線での注目ポイント・今やるべき予習等）',
    '   - pvNotes: recentPvs の各 videoId について、30〜75文字で「この映像の見どころ」を具体的に',
    '   - nextSeasonNotes: nextSeasonWorks の各 nativeTitle について、45〜95文字（開始日・制作会社・原作区分・期待ポイント。入力にない設定は捏造しない）',
    '   - analystInsight: 100〜175文字（今週の全体傾向とおすすめの追いかけ方）',
    '   - riskNote: 40〜90文字',
    '',
    '【入力データ】',
    JSON.stringify(input),
  ].join('\n');

  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;

  try {
    const res = await fetchImpl(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: {
          temperature: 0.4,
          responseMimeType: 'application/json',
        },
      }),
      signal: AbortSignal.timeout(timeoutMs),
    });
    if (!res.ok) {
      console.warn(
        `[geminiEnhancer] NewsDigest Gemini API returned HTTP ${res.status}; falling back to rule-based.`,
      );
      return fallback;
    }
    const payload = (await res.json()) as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
    };
    const rawText = payload.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!rawText) return fallback;
    const parsed = JSON.parse(stripJsonFence(rawText)) as Partial<AnimeNewsDigestCommentary>;

    const leadParagraph =
      typeof parsed.leadParagraph === 'string' && parsed.leadParagraph.trim().length >= 30
        ? sanitizeNewsProse(parsed.leadParagraph)
        : fallback.leadParagraph;
    const analystInsight =
      typeof parsed.analystInsight === 'string' && parsed.analystInsight.trim().length >= 30
        ? sanitizeNewsProse(parsed.analystInsight)
        : fallback.analystInsight;
    const riskNote =
      typeof parsed.riskNote === 'string' && parsed.riskNote.trim().length >= 15
        ? sanitizeNewsProse(parsed.riskNote)
        : fallback.riskNote;

    const aiTopicByKey = new Map(
      (Array.isArray(parsed.topics) ? parsed.topics : [])
        .filter(
          (t): t is AnimeNewsDigestTopicCommentary =>
            Boolean(t) &&
            typeof t.topicKey === 'string' &&
            typeof t.headline === 'string' &&
            typeof t.whatHappened === 'string' &&
            typeof t.whyItMatters === 'string',
        )
        .map((t) => [t.topicKey.trim(), t]),
    );

    const topics: AnimeNewsDigestTopicCommentary[] = fallback.topics.map((fbTopic) => {
      const hit = aiTopicByKey.get(fbTopic.topicKey);
      if (!hit) return fbTopic;
      const headline = sanitizeNewsProse(hit.headline);
      const whatHappened = sanitizeNewsProse(hit.whatHappened);
      const whyItMatters = sanitizeNewsProse(hit.whyItMatters);
      if (headline.length < 10 || whatHappened.length < 25 || whyItMatters.length < 15) {
        return fbTopic;
      }
      return { topicKey: fbTopic.topicKey, headline, whatHappened, whyItMatters };
    });

    const pvNotes: Record<string, string> = { ...fallback.pvNotes };
    if (parsed.pvNotes && typeof parsed.pvNotes === 'object') {
      for (const [vid, note] of Object.entries(parsed.pvNotes)) {
        const clean = typeof note === 'string' ? sanitizeNewsProse(note) : '';
        if (vid.trim() && clean.length >= 14 && clean.length <= 130) {
          pvNotes[vid.trim()] = clean;
        }
      }
    }

    const nextSeasonNotes: Record<string, string> = { ...fallback.nextSeasonNotes };
    if (parsed.nextSeasonNotes && typeof parsed.nextSeasonNotes === 'object') {
      for (const [titleKey, note] of Object.entries(parsed.nextSeasonNotes)) {
        const clean = typeof note === 'string' ? sanitizeNewsProse(note) : '';
        if (titleKey.trim() && clean.length >= 18 && clean.length <= 150) {
          nextSeasonNotes[titleKey.trim()] = clean;
        }
      }
    }

    const allText = [
      leadParagraph,
      analystInsight,
      riskNote,
      ...topics.map((t) => `${t.headline}\n${t.whatHappened}\n${t.whyItMatters}`),
      ...Object.values(pvNotes),
      ...Object.values(nextSeasonNotes),
    ].join('\n');
    if (containsForbiddenClaims(allText).length > 0) {
      return fallback;
    }

    return {
      leadParagraph,
      topics,
      pvNotes,
      nextSeasonNotes,
      analystInsight,
      riskNote,
      generatedBy: 'gemini',
      model,
    };
  } catch (err) {
    console.warn(
      `[geminiEnhancer] NewsDigest Gemini API failed; falling back to rule-based: ${err instanceof Error ? err.message : String(err)}`,
    );
    return fallback;
  }
}
