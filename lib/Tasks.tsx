import type {
  MarkdownTaskItem,
  DatacoreLocalApi,
  MarkdownPage,
} from '@blacksmithgu/datacore';
import type { App, TFile } from 'obsidian';
import { Checkbox } from './Checkbox';

declare global {
  const dc: DatacoreLocalApi;
  const app: App;
}

type RankableTask = MarkdownTaskItem & {
  $unrankedText: string;
  $rank?: number;
};

const toRankable = (t: MarkdownTaskItem): RankableTask => {
  const rank = t.$cleantext.match(/\s#rank\((\d+)\)/);

  const item = rank
    ? {
        ...t,
        $rank: parseInt(rank[1], 10),
        $unrankedText: t.$cleantext.replace(/\s#rank\(\d+\)/, '').trim(),
      }
    : {
        ...t,
        $unrankedText: t.$cleantext,
        $rank: undefined,
      };

  return item as RankableTask;
};

const Tasks = () => {
  const allTasks = dc.useQuery(
    `@task and !$completed and !childOf(@section and $name = "🌱 Daily Habits" or $name = "📥 Processing")`,
  ) as MarkdownTaskItem[];

  const filesForTasks = dc.useQuery(
    '@page and parentOf("@task")',
  ) as MarkdownPage[];

  const filesMap = new Map(filesForTasks.map((f) => [f.$file, f]));

  const getCreated = (t: RankableTask) => {
    const file = filesMap.get(t.$file);
    return file ? file.$ctime : 0;
  };

  const rankables = allTasks.map((t) => toRankable(t));

  rankables.sort(
    (a, b) => a.$rank! - b.$rank! || getCreated(b) - getCreated(a),
  );

  const updateTask = async (
    task: MarkdownTaskItem,
    transform: (text: string) => string,
  ) => {
    const tFile: TFile | null = app.vault.getFileByPath(task.$file);

    if (tFile == null) return;

    const content = await app.vault.read(tFile);
    const newContent = transform(content);

    await app.vault.modify(tFile, newContent);
  };

  const onCheck = async (task: MarkdownTaskItem, completed: boolean) =>
    updateTask(task, (content) => {
      const checkbox = completed ? '[x]' : '[ ]';
      return content.replace(
        new RegExp(`^- \\[[ xX]\\] ${task.$text}`, 'm'),
        `- ${checkbox} ${task.$text}`,
      );
    });

  const handleRankChange = (task: RankableTask, direction: 'up' | 'down') => {
    const currentRank = task.$rank ?? Number.MAX_SAFE_INTEGER;
    const newRank = direction === 'up' ? currentRank - 1 : currentRank + 1;

    updateTask(task, (content) => {
      const rankTag = `#rank(${currentRank})`;
      const newRankTag = `#rank(${newRank})`;

      if (content.includes(rankTag)) {
        return content.replace(rankTag, newRankTag);
      } else {
        // If no rank tag exists, add one
        return content.replace(
          `- [ ] ${task.$text}`,
          `- [ ] ${task.$text} ${newRankTag}`,
        );
      }
    });
  };

  return dc.Table({
    columns: [
      {
        id: 'rank',
        title: 'Rank',
        width: '500px',
        value: (t: RankableTask) => (
          <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
            <button
              style={{ cursor: 'pointer' }}
              onClick={() => handleRankChange(t, 'up')}
            >
              🔼
            </button>
            <button
              style={{ cursor: 'pointer' }}
              onClick={() => handleRankChange(t, 'down')}
            >
              🔽
            </button>
            {t.$rank ?? '--'}
          </div>
        ),
      },
      {
        id: 'completed',
        title: ' ',
        value: (task: RankableTask) => (
          <Checkbox task={task} onCheck={onCheck} />
        ),
      },
      { id: 'text', title: 'Text', value: (t: RankableTask) => t.$text },
    ],
    rows: rankables,
  });
};

// Export for potential development/testing
export { Tasks };
