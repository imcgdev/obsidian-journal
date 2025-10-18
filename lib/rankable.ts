import type { MarkdownTaskItem } from '@blacksmithgu/datacore';

export type RankableTask = MarkdownTaskItem & {
  $unrankedText: string;
  $rank?: number;
  isPriority: boolean;
};

export const RANKS = [
  '0️⃣',
  '1️⃣',
  '2️⃣',
  '3️⃣',
  '4️⃣',
  '5️⃣',
  '6️⃣',
  '7️⃣',
  '8️⃣',
  '9️⃣',
  '🔟',
];

export const RANK_MAP: { [rank: number]: string } = {
  '-1': 'Unranked',
  ...RANKS.reduce<{
    [rank: number]: string;
  }>((acc, symbol, index) => {
    acc[index] = symbol;
    return acc;
  }, {}),
};

export const rankToSymbol = (rank?: number): string =>
  RANK_MAP[rank ?? -1] ?? '';

export const symbolToRank = (symbol: string): number => RANKS.indexOf(symbol);

const getRank = (t: MarkdownTaskItem): number => {
  for (const symbol of RANKS) {
    if (t.$cleantext.includes(symbol)) {
      return symbolToRank(symbol);
    }
  }
  return -1;
};

export const toRankable = (t: MarkdownTaskItem): RankableTask => {
  const rank = getRank(t);

  const isPriority = t.$cleantext.includes('🔼');

  return {
    ...t,
    $rank: rank,
    $unrankedText: t.$cleantext.replace(rankToSymbol(rank), '').trim(),
    isPriority,
  } as RankableTask;
};
