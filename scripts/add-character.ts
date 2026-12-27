import { getArgValue } from '@/blog/envLoader';
import {
  addBeautyCharacterToFile,
  BeautyCharacterProfile,
  createDefaultPageantEvaluation,
} from '@/data/beautyAnimeCharacters';
import {
  addStrongestCharacterToFile,
  createDefaultPowerEvaluation,
  StrongestCharacterProfile,
} from '@/data/strongestAnimeCharacters';

const DIMENSION_LABELS: Record<1 | 2 | 3 | 4 | 5, string> = {
  1: 'Lv1：壊れ異能（Hax）・規格外技術',
  2: 'Lv2：純粋物理・宇宙規模破壊',
  3: 'Lv3：多元宇宙・時間軸破壊',
  4: 'Lv4：高次元・概念・終焉原理',
  5: 'Lv5：メタ超越・物語操作',
};

function parsePipeList(raw?: string): string[] {
  if (!raw) return [];
  return raw
    .split(/[|;；]/)
    .map((s) => s.trim())
    .filter(Boolean);
}

function parseAbilities(raw?: string, fallbackName = '代表能力') {
  const parts = parsePipeList(raw);
  if (parts.length === 0) {
    return [
      {
        name: fallbackName,
        description: '作中で圧倒的な存在感を示す象徴的な能力・技術。',
      },
    ];
  }
  return parts.slice(0, 3).map((entry) => {
    const idx = entry.indexOf(':') >= 0 ? entry.indexOf(':') : entry.indexOf('：');
    if (idx > 0) {
      return {
        name: entry.slice(0, idx).trim(),
        description: entry.slice(idx + 1).trim() || '作中で際立つ強力な能力。',
      };
    }
    return {
      name: entry,
      description: '作中で圧倒的な存在感を示す象徴的な能力・技術。',
    };
  });
}

function main(): void {
  const args = process.argv.slice(2);
  const isDryRun = args.includes('--dry-run');
  const kind = (getArgValue(args, '--kind=') ?? '').trim().toLowerCase();
  const id = (getArgValue(args, '--id=') ?? '').trim();
  const name = (getArgValue(args, '--name=') ?? '').trim();
  const workTitle = (getArgValue(args, '--work=') ?? '').trim();
  const reading = (getArgValue(args, '--reading=') ?? name).trim();
  const filePathOverride = getArgValue(args, '--file=')?.trim() || undefined;

  if (kind !== 'strongest' && kind !== 'beauty') {
    console.error('❌ --kind=strongest または --kind=beauty を指定してください。');
    process.exit(1);
  }
  if (!id || !name || !workTitle) {
    console.error('❌ --id=<英数字slug> --name=<キャラ名> --work=<作品名> は必須です。');
    process.exit(1);
  }

  if (kind === 'strongest') {
    const rawLevel = Number(getArgValue(args, '--level=') ?? 3);
    const level = (
      [1, 2, 3, 4, 5].includes(rawLevel) ? rawLevel : 3
    ) as 1 | 2 | 3 | 4 | 5;
    const archetype = (getArgValue(args, '--archetype=') ?? '規格外能力・戦闘強者').trim();
    const summary = (
      getArgValue(args, '--summary=') ??
      `『${workTitle}』を代表する最強候補キャラクター。今後の評価・考察対象として追加登録されました。`
    ).trim();
    const weaknesses = parsePipeList(getArgValue(args, '--weaknesses='));

    const defaultPowerEv = createDefaultPowerEvaluation(workTitle, level);
    const powerScoresArg = getArgValue(args, '--scores=')?.trim();
    if (powerScoresArg) {
      const nums = powerScoresArg
        .split(/[,、\s]+/)
        .map((s) => Number(s.trim()))
        .filter((n) => Number.isFinite(n));
      if (nums.length !== 5) {
        console.error('❌ --scores は「規模,異能,防御,技術,普遍性」の5つの数値（0〜20）で指定してください。');
        process.exit(1);
      }
      const clamp = (n: number) => Math.max(0, Math.min(20, Math.round(n)));
      defaultPowerEv.scale.score = clamp(nums[0]);
      defaultPowerEv.hax.score = clamp(nums[1]);
      defaultPowerEv.defense.score = clamp(nums[2]);
      defaultPowerEv.combatIq.score = clamp(nums[3]);
      defaultPowerEv.consistency.score = clamp(nums[4]);
    }
    const verdictArg = getArgValue(args, '--judge-verdict=')?.trim();
    if (verdictArg) defaultPowerEv.judgeVerdict = verdictArg;
    const deductionArg = getArgValue(args, '--deduction=')?.trim();
    if (deductionArg) defaultPowerEv.deductionPoint = deductionArg;

    const entry: StrongestCharacterProfile = {
      id,
      name,
      reading,
      workTitle,
      workSearchKeyword: (getArgValue(args, '--work-query=') ?? workTitle).trim(),
      archetype,
      dimensionLevel: level,
      dimensionLabel: DIMENSION_LABELS[level],
      axisEvaluations: {
        jpGeneralVote: (getArgValue(args, '--jp-vote=') ?? '注目候補（投票推移を継続確認中）').trim(),
        globalGeneralVote: (getArgValue(args, '--global-vote=') ?? '海外考察・ファンダムで注目候補').trim(),
        jpStrictDebate: (getArgValue(args, '--jp-debate=') ?? '比較ルールと対象媒体に応じて査定中').trim(),
        globalStrictTier: (getArgValue(args, '--global-tier=') ?? `${DIMENSION_LABELS[level]} 相当帯（解釈幅あり）`).trim(),
      },
      signatureAbilities: parseAbilities(getArgValue(args, '--abilities='), `${name}の象徴能力`),
      animeVsOriginalGap: {
        animeStatus: (getArgValue(args, '--anime-status=') ?? `TVアニメ『${workTitle}』での活躍が基準。`).trim(),
        originalPeak: (getArgValue(args, '--original-peak=') ?? `原作『${workTitle}』の最新到達点を反映。`).trim(),
        gapSummary: 'TVアニメ範囲と原作最終盤で描写スケールが異なる可能性があるため、比較時は基準媒体を揃えて参照します。',
      },
      weaknessesAndLimits:
        weaknesses.length > 0
          ? weaknesses
          : ['採用する評価ルール（一般投票・描写規模・媒体範囲）によって立ち位置が変動します。'],
      matchupNotes: {
        favorable: '同階層以下の通常戦闘・相性有利な相手',
        even: '同クラスの異能・パワー・概念系上位候補',
        unfavorable: '上位次元の概念操作・メタ超越存在',
      },
      latest2025To2026Topic: (
        getArgValue(args, '--topic=') ??
        `『${workTitle}』の展開にあわせて最強候補リストへ追加されました。`
      ).trim(),
      overviewSummary: summary,
      powerEvaluation: defaultPowerEv,
    };

    if (isDryRun) {
      console.log('🧪 DRY-RUN (strongest): 以下のJSONエントリを追加予定');
      console.log(JSON.stringify(entry, null, 2));
      return;
    }

    const res = addStrongestCharacterToFile(entry, filePathOverride);
    console.log(`✅ 最強キャラ追加完了: ${name} (${id}) → 累計 ${res.totalCount} 体 (${res.filePath})`);
    return;
  }

  const beautyType = (getArgValue(args, '--beauty-type=') ?? '王道ヒロイン美人').trim();
  const tagsRaw = (getArgValue(args, '--tags=') ?? `${beautyType},美少女,人気ヒロイン`).trim();
  const charmTags = tagsRaw
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, 4);

  const defaultEv = createDefaultPageantEvaluation(workTitle, beautyType);
  const scoresArg = getArgValue(args, '--scores=')?.trim();
  if (scoresArg) {
    const nums = scoresArg
      .split(/[,、\s]+/)
      .map((s) => Number(s.trim()))
      .filter((n) => Number.isFinite(n));
    if (nums.length !== 5) {
      console.error('❌ --scores は「知性,感性,人間性,内面,自信」の5つの数値（0〜20）で指定してください。');
      process.exit(1);
    }
    const clamp = (n: number) => Math.max(0, Math.min(20, Math.round(n)));
    defaultEv.intellect.score = clamp(nums[0]);
    defaultEv.sensibility.score = clamp(nums[1]);
    defaultEv.humanity.score = clamp(nums[2]);
    defaultEv.innerBeauty.score = clamp(nums[3]);
    defaultEv.confidence.score = clamp(nums[4]);
  }
  const judgeVerdictArg = getArgValue(args, '--judge-verdict=')?.trim();
  if (judgeVerdictArg) defaultEv.judgeVerdict = judgeVerdictArg;
  const improvementArg = getArgValue(args, '--improvement=')?.trim();
  if (improvementArg) defaultEv.improvementPoint = improvementArg;

  const entry: BeautyCharacterProfile = {
    id,
    name,
    reading,
    workTitle,
    workSearchKeyword: (getArgValue(args, '--work-query=') ?? workTitle).trim(),
    beautyType,
    charmTags,
    visualHighlights: (
      getArgValue(args, '--visual=') ??
      `『${workTitle}』ならではの繊細な作画と洗練された衣装デザインで高い存在感を放つビジュアル。`
    ).trim(),
    personalityAndGap: (
      getArgValue(args, '--personality=') ??
      '整った美貌だけでなく、作中で見せる芯の強さや素顔のギャップが大きな魅力です。'
    ).trim(),
    memorableAppeal: (
      getArgValue(args, '--appeal=') ??
      `『${workTitle}』の物語を彩る印象的な活躍と表情の豊かさで多くのファンを惹きつけています。`
    ).trim(),
    recommendedFor: (
      getArgValue(args, '--recommended=') ??
      `${beautyType}系や『${workTitle}』の世界観が好きな人`
    ).trim(),
    overviewSummary: (
      getArgValue(args, '--summary=') ??
      `『${workTitle}』を代表する${beautyType}キャラクター。ビジュアルと内面の魅力を両立した人気ヒロインです。`
    ).trim(),
    pageantEvaluation: defaultEv,
  };

  if (isDryRun) {
    console.log('🧪 DRY-RUN (beauty): 以下のJSONエントリを追加予定');
    console.log(JSON.stringify(entry, null, 2));
    return;
  }

  const res = addBeautyCharacterToFile(entry, filePathOverride);
  console.log(`✅ 美人キャラ追加完了: ${name} (${id}) → 累計 ${res.totalCount} 体 (${res.filePath})`);
}

main();
