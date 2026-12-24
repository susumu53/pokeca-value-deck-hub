import { containsForbiddenClaims } from '@/blog/compliance';
import { EditorialCommentary, EditorialContext } from '@/blog/types';

export interface GeminiEnhanceOptions {
  enableAi?: boolean;
  apiKey?: string;
  model?: string;
  fetchImpl?: typeof fetch;
  timeoutMs?: number;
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
      leadParagraph = `${context.headline}。作品ごとの魅力・放送情報・公式動画（PV／本編）・原作コミック＆関連商品を一本にまとめて紹介します。${highlightText}`;
      analystInsight =
        'ランキング順位ではなく「1作品をじっくり知る」構成にしているため、初めて知った方でも公式動画や原作・Blu-rayからすぐに作品の世界観に触れやすくなっています。';
      break;
    case 'anime-morning-digest':
      leadParagraph = `${context.asOfDateJst}の注目アニメ作品を1本ずつビジュアル＆公式PV動画付きでピックアップしました。${highlightText}`;
      analystInsight =
        '順位表に頼らず「いま観たい・読みたい1作」を作品単位で紹介しています。気になるタイトルは埋め込み公式PVや原作コミック・Blu-rayからそのままチェックしてみてください。';
      break;
    case 'anime-composite-ranking':
      leadParagraph = `${context.asOfDateJst}時点の「いま観られているアニメ」を、ベイズ平均およびマルチソースZスコア統合で独自ランキング化しました。${highlightText}`;
      analystInsight =
        '単一サイトの単純平均では少数投票作品の順位暴走が起きやすいため、複数の一次指標（視聴動向・Netflix週間Top 10・ニコニコ熱量・国内RSS言及）を標準化して統合することでバランスの取れた順位傾向が見えてきます。';
      break;
    case 'anime-vod-broadcast-guide':
      leadParagraph = `${context.asOfDateJst}時点の国内TV放送予定（しょぼいカレンダー）とNetflix週間ヒット、主要VODの特徴を1本にまとめました。${highlightText}`;
      analystInsight =
        '見放題作品数重視のU-NEXT、最速先行配信に強いdアニメストア、新作テレビアニメ網羅率が高いDMM TV、独占枠があるPrime Videoなど、視聴スタイルに合わせたサービス選びが満足度を高めます。';
      break;
    case 'upcoming-anime-watchlist':
      leadParagraph = `${context.asOfDateJst}時点で押さえておきたい新番組・最終回・次期アニメ関連トピックをピックアップしました。${highlightText}`;
      analystInsight =
        'クール切り替え時期は放送開始日や深夜帯の枠変更が多く発生するため、直近の放送表と最新ニュースをあわせて確認しておくと録画・配信追従の取りこぼしを防げます。';
      break;
    case 'anime-niconico-netflix-trend':
      leadParagraph = `${context.asOfDateJst}時点のニコニコ動画（再生数・コメント熱量）とNetflix Tudum週間Top 10を並べ、国内コア層と配信ライト層の注目作を比較しました。${highlightText}`;
      analystInsight =
        'コメント率が高い作品は実況・考察の盛り上がりが強く、Netflixで複数週連続ランクインしている作品は口コミ拡散力が持続しやすい傾向があります。両軸を見比べることで次に見る1本が見つかりやすくなります。';
      break;
    case 'game-streamer-popular':
      leadParagraph = `${context.asOfDateJst}時点でゲーム配信者の間で盛り上がっているタイトルを、「配信チャンネル数・視聴者中央値」とSteam実同時接続数の両面から整理しました。${highlightText}`;
      analystInsight =
        '総視聴者数だけでは大手配信者1人の案件配信による一時的スパイクが混ざりやすいため、複数チャンネルの広がりとSteam実プレイヤー数を突き合わせて「見る専人気」「実プレイ強」を判別しています。';
      break;
    case 'game-hidden-gems-and-sales':
      leadParagraph = `${context.asOfDateJst}時点で好評率が高く、まだ埋もれがちな「隠れた良ゲー」と配信話題作のSteamセール情報を厳選しました。${highlightText}`;
      analystInsight =
        'Steamのレビュー時系列データ（appreviewhistogram）を活用し、レビュー数が適度に抑えられつつ高好評率を維持している良作を発掘しています。週末プレイ向けのコスパ良い1本探しに最適です。';
      break;
    case 'game-want-to-play-radar':
      leadParagraph = `${context.asOfDateJst}時点で「次にやってみたい」注目新作・無料体験版・国内ゲームメディア初報の話題作をまとめました。${highlightText}`;
      analystInsight =
        '発売前の体験版やメディア初報の反響は、その後の配信ブームとプレイヤー定着につながりやすい先行シグナルです。ウィッシュリスト登録や体験版テストの参考にしてください。';
      break;
    case 'game-streamer-buzz-digest':
      leadParagraph = `${context.asOfDateJst}の週末プレイに向けて、配信界隈・ニコニコ実況・主要ゲームメディアの話題を総まとめしました。${highlightText}`;
      analystInsight =
        'YouTube国内注目配信はAPI規約に準拠した独立枠で掲載し、Steam実測セールやゲームメディア速報とあわせて「今週末に遊ぶ候補」を手早く選べる構成にしています。';
      break;
    case 'weekly-anime-game-wrapup':
      leadParagraph = `${context.asOfDateJst}の週次総括として、今週のアニメ総合ランキング・配信者発ゲームトレンド・ポケモンカード（TCG統合枠）の注目トピックを1記事に横断整理しました。${highlightText}`;
      analystInsight =
        'アニメ・PC/コンソールゲーム・トレカ市場はコラボや大型発表を通じて連動しやすく、週1回の俯瞰チェックでエンターテインメント全体の潮流を掴むことができます。';
      break;
  }

  return {
    leadParagraph,
    analystInsight,
    riskNote: riskText,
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
  const timeoutMs = options.timeoutMs ?? 20000;

  if (!enableAi || !apiKey) {
    return fallback;
  }

  const isMediaDomain =
    context.domain === 'anime' || context.domain === 'game' || context.domain === 'cross';
  const prompt = isMediaDomain
    ? [
        'あなたは日本のアニメ・ゲーム（配信トレンド含む）をデータでわかりやすく整理するWeb編集者です。',
        '以下の提供データ（JSON）のみを根拠に、ブログ記事用の解説文3項目を日本語で生成してください。',
        '【厳守ルール】',
        '1. 入力JSONに含まれない数値・順位・事実・URLを絶対に捏造しないこと。',
        '2. 誇張表現や禁止語句を使わず、客観的で親しみやすいトーンで書くこと。',
        '3. 必ず以下のJSONスキーマのみを返すこと: {"leadParagraph":"...","analystInsight":"...","riskNote":"..."}',
        '   - leadParagraph: 100〜180文字',
        '   - analystInsight: 130〜220文字',
        '   - riskNote: 80〜150文字',
        '',
        '【入力データ】',
        JSON.stringify(context),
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
          temperature: 0.3,
          responseMimeType: 'application/json',
        },
      }),
      signal: AbortSignal.timeout(timeoutMs),
    });

    if (!res.ok) {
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

    const combined = `${leadParagraph}\n${analystInsight}\n${riskNote}`;
    if (containsForbiddenClaims(combined).length > 0) {
      return fallback;
    }

    return {
      leadParagraph,
      analystInsight,
      riskNote,
      generatedBy: 'gemini',
      model,
    };
  } catch {
    return fallback;
  }
}
