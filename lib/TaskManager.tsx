import type {
  MarkdownTaskItem as DatacoreTaskItem,
  DatacoreLocalApi,
  MarkdownPage as DatacorePage,
  Indexable,
} from '@blacksmithgu/datacore';
import type { App, TFile } from 'obsidian';
import {
  RANK_SYMBOLS,
  rankToSymbol,
  getEnrichedTasks,
  type TaskItem,
} from './rankable';
import { Table, type ColumnProps } from './Table';
import { Checkbox } from './Checkbox';
import { type Dispatch, type FC } from 'preact/compat';
import type { StateUpdater } from 'preact/hooks';

declare global {
  const dc: DatacoreLocalApi;
  const app: App & {
    internalPlugins: {
      plugins: Record<
        string,
        { instance: { openGlobalSearch: (query: string) => void } }
      >;
    };
  };
}

const TaskManager = () => {
  const [editEnabled, setEditEnabled] = dc.useState(false);
  const [searchValue, setSearchValue] = dc.useState('');

  const tasks = useTasks(searchValue);

  dc.useEffect(() => {
    document.body.style.setProperty('--file-line-width', '100rem');
    return () => {
      document.body.style.removeProperty('--file-line-width');
    };
  }, []);

  return (
    <>
      <TaskManagerHeader
        edit={{ enabled: editEnabled, setEnabled: setEditEnabled }}
        search={{ value: searchValue, setValue: setSearchValue }}
      />
      <div style={{ overflow: 'scroll', paddingTop: '1rem' }}>
        <TasksTable tasks={tasks} edit={editEnabled} />
      </div>
    </>
  );
};

const TaskManagerHeader = (props: {
  edit: {
    enabled: boolean;
    setEnabled: Dispatch<StateUpdater<boolean>>;
  };
  search: {
    value: string;
    setValue: Dispatch<StateUpdater<string>>;
  };
}) => (
  <div
    style={{
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'center',
      gap: '1rem',
      position: 'sticky',
      top: '-32px',
      left: 0,
      right: 0,
      background: 'var(--background-secondary)',
      zIndex: 10,
      padding: '1rem',
      borderBottom: '1px solid var(--border-color)',
    }}
  >
    <input
      type="text"
      placeholder="Search tasks..."
      style={{ flexGrow: 1, padding: '1.5rem' }}
      value={props.search.value}
      onChange={(e) => props.search.setValue(e.currentTarget.value)}
    />
    <div style={{ display: 'flex', justifyContent: 'end', gap: '1rem' }}>
      <button
        onClick={() => props.edit.setEnabled((prev) => !prev)}
        style={{
          cursor: 'pointer',
          background: props.edit.enabled ? 'green' : undefined,
          padding: '1.5rem',
          borderRadius: '.2rem',
          fontWeight: 'bold',
        }}
      >
        Edit
      </button>
      <div
        style={{
          padding: '1.5rem',
          background: 'red',
          borderRadius: '.2rem',
        }}
      >
        {' '}
      </div>
    </div>
  </div>
);

const useTasks = (textFilter: string) => {
  const pages = dc.useQuery('@page and parentOf("@task")') as DatacorePage[];

  const IS_UTILITY_PAGE = `(@page and $path.contains("Utility"))`;

  const datacoreTasks = dc.useQuery(
    `@task and !$completed and !childOf((@section and ($name = "🌱 Daily Habits" or $name = "📥 Processing")) or (@page and #project) or ${IS_UTILITY_PAGE})`,
  );

  const projectTasks = dc.useQuery(
    `@task and !$completed and childOf(@page and #project) and !childof(${IS_UTILITY_PAGE})`,
  ) as DatacoreTaskItem[];

  const getSectionId = (t?: Indexable): string => {
    if (!t) {
      return 'null';
    }

    if (t.$typename === 'Section') {
      return t.$id;
    } else {
      return getSectionId(t.$parent);
    }
  };

  const nextTaskPerSection = projectTasks.reduce<{
    [sectionId: string]: DatacoreTaskItem;
  }>((acc, task) => {
    const sectionId = getSectionId(task);

    acc[sectionId] =
      acc[sectionId]?.$position.start &&
      acc[sectionId].$position.start < task.$position.start
        ? acc[sectionId]
        : task;

    return acc;
  }, {});

  const nextProjectTasks = Object.values(nextTaskPerSection);

  const tasks = (
    [...datacoreTasks, ...nextProjectTasks] as DatacoreTaskItem[]
  ).filter((t) =>
    textFilter
      ? t.$text?.toLowerCase().includes(textFilter.toLowerCase())
      : true,
  );

  return rankAndSortTasks(tasks, pages);
};

const rankAndSortTasks = (tasks: DatacoreTaskItem[], pages: DatacorePage[]) => {
  const filesMap = new Map(pages.map((f) => [f.$file, f]));

  const getCtime = (t: DatacoreTaskItem) => {
    const file = filesMap.get(t.$file);
    return file ? new Date(file.$ctime) : new Date(+0);
  };

  return tasks
    .map((t) => getEnrichedTasks(t, getCtime))
    .sort((a, b) => {
      if (a.rank !== undefined && b.rank !== undefined) {
        return a.rank - b.rank;
      }

      if (a.rank !== undefined) {
        return -1;
      }

      if (b.rank !== undefined) {
        return 1;
      }

      return b.ctime.getTime() - a.ctime.getTime();
    });
};

const TasksTable: FC<{
  tasks: TaskItem[];
  edit: boolean;
}> = ({ tasks, edit }) => {
  const updateTask = async (
    task: DatacoreTaskItem,
    transform: (text: string) => string,
  ) => {
    const tFile: TFile | null = app.vault.getFileByPath(task.$file);

    if (tFile == null) return;

    const content = await app.vault.read(tFile);
    const newContent = transform(content);

    await app.vault.modify(tFile, newContent);
  };

  const onCheck = async (task: DatacoreTaskItem, completed: boolean) =>
    updateTask(task, (content) => {
      const checkbox = completed ? '[x]' : '[ ]';
      return content.replace(
        new RegExp(`^- \\[[ xX]\\] ${task.$text}`, 'm'),
        `- ${checkbox} ${task.$text}`,
      );
    });

  const RANK_COLUMN: ColumnProps<TaskItem> = {
    id: 'rank',
    title: 'Rank',
    width: '3rem',
    value: (t: TaskItem) => (
      <div style={{ fontSize: '1rem' }}>
        {t.rank !== undefined ? RANK_SYMBOLS[t.rank] : ''}
      </div>
    ),
    center: true,
  };

  const COMPLETED_COLUMN: ColumnProps<TaskItem> = {
    id: 'completed',
    title: '✅',
    width: '3rem',
    value: (task: TaskItem) => <Checkbox task={task} onCheck={onCheck} />,
    center: true,
  };

  const tags = (tags: string[]) =>
    tags.map((tag) => (
      <span
        onMouseOver={(e) => {
          e.stopPropagation();
          setHovered(null);
        }}
        onClick={(e) => {
          e.stopPropagation();
          app.internalPlugins.plugins[
            'global-search'
          ].instance.openGlobalSearch(`tag:${tag}`);
        }}
      >
        <dc.Markdown content={tag} />
      </span>
    ));

  const TEXT_COLUMN: ColumnProps<TaskItem> = {
    id: 'text',
    title: 'Task',
    width: '35rem',
    value: (t: TaskItem) => (
      <>
        <dc.Markdown content={t.cleanText} />
        {'        '}
        {tags(t.$tags)}
      </>
    ),
  };

  const handleRankChange = (task: TaskItem, direction: 'up' | 'down') => {
    const currentRank = task.rank;
    const newRank =
      currentRank !== undefined
        ? direction === 'up'
          ? currentRank - 1
          : currentRank + 1
        : direction === 'up'
          ? 1
          : 10;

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

  const RERANK_COLUMN = {
    id: 're-rank',
    title: '',
    width: '10rem',
    value: (t: TaskItem) => (
      <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
        <button
          style={{ cursor: 'pointer' }}
          onClick={(e) => {
            e.stopPropagation();
            handleRankChange(t, 'up');
          }}
        >
          🔼
        </button>
        <button
          style={{ cursor: 'pointer' }}
          onClick={(e) => {
            e.stopPropagation();
            handleRankChange(t, 'down');
          }}
        >
          🔽
        </button>
      </div>
    ),
    center: true,
  };

  const columns: ColumnProps<TaskItem>[] = [
    RANK_COLUMN,
    edit ? RERANK_COLUMN : COMPLETED_COLUMN,
    TEXT_COLUMN,
  ];

  const [hovered, setHovered] = dc.useState<string | null>(null);

  const onHoverChange = (t: TaskItem | null) => setHovered(t?.$id ?? null);

  const onClick = (task: TaskItem) => {
    app.workspace.openLinkText(task.$file, task.$file, undefined, {
      eState: {
        line: task.$position.start,
      },
    });
  };

  return (
    <Table
      columns={columns}
      rows={tasks}
      hovered={hovered}
      onHoverChange={onHoverChange}
      onClick={onClick}
    />
  );
};

export { TaskManager };
