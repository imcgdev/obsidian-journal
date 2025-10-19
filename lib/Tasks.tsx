import type {
  MarkdownTaskItem,
  DatacoreLocalApi,
  MarkdownPage,
} from '@blacksmithgu/datacore';
import type { App, TFile } from 'obsidian';
import { Checkbox } from './Checkbox';
import { RANKS, rankToSymbol, toRankable, type RankableTask } from './rankable';
import { Table } from './Table';
import { useEffect } from 'preact/hooks';

declare global {
  const dc: DatacoreLocalApi;
  const app: App;
}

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

  const rankables = allTasks
    .map((t) => toRankable(t))
    .sort((a, b) =>
      a.$rank && b.$rank ? a.$rank - b.$rank : a.$rank ? -1 : 1,
    );

  useEffect(() => {
    console.log('hello');
  }, []);

  const priority = rankables.filter((t) => t.isPriority);
  const nonPriority = rankables.filter((t) => !t.isPriority);

  const byRank = rankables.reduce<{ [rank: number]: RankableTask[] }>(
    (acc, task) => {
      const rank = task.$rank ?? -1;

      if (!acc[rank]) {
        acc[rank] = [];
      }
      acc[rank].push(task);
      return acc;
    },
    {},
  );

  console.log({ byRank });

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
    const currentRank = task.$rank ?? 10;
    const newRank = direction === 'up' ? currentRank - 1 : currentRank + 1;

    updateTask(task, (content) => {
      const rankTag = rankToSymbol(currentRank);
      const newRankTag = rankToSymbol(newRank);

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

  const toListItem = (t: RankableTask) => (
    <div
      style={{ display: 'flex', justifyContent: 'space-between', gap: '1rem' }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
        <div
          style={{ cursor: 'pointer' }}
          onClick={() => handleRankChange(t, 'up')}
        >
          🔼
        </div>
        <div
          style={{ cursor: 'pointer' }}
          onClick={() => handleRankChange(t, 'down')}
        >
          🔽
        </div>
      </div>
      <div>
        <input
          type="checkbox"
          checked={t.$completed}
          onChange={(e) => onCheck(t, e.currentTarget.checked)}
        />
      </div>
      <div style={{ flexGrow: 1 }}>{t.$unrankedText}</div>
    </div>
  );

  const list = (rank: number) =>
    dc.List({ rows: byRank[rank].map((t) => toListItem(t)), type: 'block' });

  const columns = [
    {
      id: 'r',
      title: 'Rank',
      width: '3rem',
      value: (t: RankableTask) => (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            height: '100%',
          }}
        >
          {t.$rank ? RANKS[t.$rank] : ''}
        </div>
      ),
    },

    {
      id: 'completed',
      title: ' ',
      width: '3rem',
      value: (task: RankableTask) => (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            height: '100%',
          }}
        >
          <Checkbox task={task} onCheck={onCheck} />
        </div>
      ),
    },
    {
      id: 'text',
      title: 'Task',
      width: '40rem',
      value: (t: RankableTask) => (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            height: '100%',
          }}
        >
          {t.$text}
        </div>
      ),
    },
    {
      id: 'rank',
      title: ' ',
      width: '100px',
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
          {/* <div>{t.$rank ?? '🔟'}</div> */}
        </div>
      ),
    },
    {
      id: 'file',
      title: ' ',
      value: (t: RankableTask) => dc.Link({ link: t.$file }),
    },
  ];

  // const table = (rank: number) =>
  //   dc.Table({
  //     columns: columns,
  //     rows: byRank[rank],
  //   });

  const table = (rank: number) => (
    <Table columns={columns} rows={byRank[rank]} />
  );

  console.log({ byRank });

  return (
    <div style={{ overflow: 'scroll' }}>
      <Table columns={columns} rows={rankables} />
    </div>
  );

  return Object.keys(byRank).map((rank) => (
    <div>
      {/* <h1>{rankToSymbol(Number(rank))}</h1> */}
      <div style={{ width: '100%', background: 'red' }}>
        {rankToSymbol(Number(rank))}
      </div>
      {table(Number(rank))}
    </div>
  ));
};

// Export for potential development/testing
export { Tasks };
