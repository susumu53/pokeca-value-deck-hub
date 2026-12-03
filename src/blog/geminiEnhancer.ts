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
    case 'daily-market':
      leadParagraph = `${context.asOfDateJst}時点のポケモンカード市場データを、ショップ売値（Ask）・フリマ中央値（Mid）・店舗買取最高額（Bid）の3軸から金融資産的に点検します。${highlightText}`;
      analystInsight =
        '表面上の値上がり率だけでなく、Bid/Askスプレッド（売買摩擦コスト）と実質換金率を同時に確認することで、流動性の高い銘柄と板の薄い高ボラ銘柄を切り分けられます。';
      break;
    case 'card-valuation':
      leadParagraph = `${context.headline}について、実勢取引の3軸価格・スプレッド・ボラティリティ・鑑定プレミアム・売却出口手取りまでを1本の銘柄レポートに整理しました。`;
      analystInsight = `${highlightText} 競技需要由来の銘柄は大会メタの回転に合わせて流動性が高まりやすい一方、コレクター需要主導の枠は鑑定グレード別の乖離が拡大しやすい構造です。`;
      break;
    case 'grading-spread':
      leadParagraph = `未鑑定品（Raw）とPSA10・ARS10・ARS10+・BGS10の価格差は、トレカ市場における「品質保証プレミアム」そのものです。${highlightText}`;
      analystInsight =
        '鑑定倍率が高い銘柄ほど一見魅力的な裁定余地に見えますが、鑑定料・往復送料・返却までの機会損失期間、さらに鑑定基準を満たさないリスク（9点以下時のダウンサイド）を差し引いて期待値を計算する必要があります。';
      break;
    case 'exit-strategy':
      leadParagraph = `トレカ投資・コレクション整理で最終リターンを最も大きく左右するのは「どの出口で現金化するか」という執行コストの差です。${highlightText}`;
      analystInsight =
        '販売手数料5%のプラットフォームと10%のプラットフォームでは、10万円規模の売却で5,000円以上の純手取り差が生じます。一方、買取価格がフリマ手取りに肉薄している銘柄は、梱包・返品リスクを回避できる店舗・宅配買取の合理性が高まります。';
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

  const prompt = [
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
