import { GameTitleMatch } from '@/types/animeGame';
import { matchGameTitleFromText as matchCore } from '@/lib/gameTitleMatcherCore.mjs';

export function matchGameTitleFromText(
  text: string,
  extraTitles: Array<{ name: string; appId?: number }> = [],
): GameTitleMatch | null {
  return matchCore(text, extraTitles) as GameTitleMatch | null;
}
