import type { MarkdownTaskItem as DatacoreTaskItem } from '@blacksmithgu/datacore';

export type TaskItem = DatacoreTaskItem & {
  cleanText: string;
  ctime: Date;
  isPriority: boolean;
  rank?: number;
};

export const RANK_SYMBOLS = [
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
  ...RANK_SYMBOLS.reduce<{
    [rank: number]: string;
  }>((acc, symbol, index) => {
    acc[index] = symbol;
    return acc;
  }, {}),
};

export const rankToSymbol = (rank?: number): string =>
  RANK_MAP[rank ?? -1] ?? '';

export const symbolToRank = (symbol: string): number =>
  RANK_SYMBOLS.indexOf(symbol);

const getRank = (t: DatacoreTaskItem): number | undefined => {
  for (const symbol of RANK_SYMBOLS) {
    if (t.$cleantext.includes(symbol)) {
      return symbolToRank(symbol);
    }
  }
};

export const getEnrichedTask = (
  t: DatacoreTaskItem,
  getCtime?: (t: DatacoreTaskItem) => Date,
): TaskItem => {
  const isPriority = t.$cleantext.includes('🔼');

  const rank = isPriority ? 1 : getRank(t);

  const rankSymbol = rank !== undefined ? rankToSymbol(rank) : '';
  let cleaned = t.$cleantext;

  if (rankSymbol) cleaned = cleaned.split(rankSymbol).join('');
  cleaned = cleaned.replace(/🔼/g, ''); // remove priority marker
  cleaned = cleaned.replace(/#\S+/g, ''); // remove contiguous tags starting with #
  const cleanText = cleaned.replace(/\s+/g, ' ').trim();

  return {
    ...t,
    $completed: t.$completed,
    rank,
    cleanText,
    ctime: getCtime?.(t),
    isPriority,
  } as TaskItem;
};
