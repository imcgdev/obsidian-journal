import type { TaskItem } from '../common/rankable';
import { useTasks } from './useTasks';
import { TaskManagerDisplay } from './TaskManagerDisplay';
import { TaskManagerHeader } from './TaskManagerHeader';
import {
  RANK_COLUMN,
  RERANK_COLUMN,
  COMPLETED_COLUMN,
  TEXT_COLUMN,
  DELETE_COLUMN,
  getRankChangeDetails,
  getCheckTransform,
  getDeleteTransform,
  getUndeleteTransform,
  updateTask,
} from './TasksTable.columns';
import type { ColumnsGenerator } from './TasksTable';

type TaskManagerProps = {
  limit?: number;
  tasks?: TaskItem[];
};

const applyPendingChanges = async (
  changes: Map<string, Array<(content: string) => string>>,
) => {
  for (const [file, transforms] of changes.entries()) {
    const tFile = app.vault.getFileByPath(file);
    if (tFile) {
      const content = await app.vault.read(tFile);
      let newContent = content;
      for (const transform of transforms) {
        newContent = transform(newContent);
      }
      await app.vault.modify(tFile, newContent);
    }
  }
};

const TaskManager = ({ limit, tasks: propTasks }: TaskManagerProps) => {
  const [searchValue, setSearchValue] = dc.useState('');
  const [editEnabled, setEditEnabled] = dc.useState(false);
  const [pendingChanges, setPendingChanges] = dc.useState<
    Map<string, Array<(content: string) => string>>
  >(new Map());
  const [taskOverrides, setTaskOverrides] = dc.useState<
    Map<string, { rank?: number; $completed?: boolean; $tags?: string[] }>
  >(new Map());

  const pendingChangesRef = dc.useRef(pendingChanges);
  pendingChangesRef.current = pendingChanges;

  dc.useEffect(() => {
    return () => {
      const changes = pendingChangesRef.current;
      if (changes.size > 0) {
        applyPendingChanges(changes);
      }
    };
  }, []);

  const hookTasks = useTasks(searchValue);
  const sourceTasks = (propTasks ?? hookTasks).slice(0, limit);

  const tasks = dc.useMemo(() => {
    return sourceTasks
      .map((t): TaskItem => {
        const id = `${t.$file}:${t.$position.start}`;
        const override = taskOverrides.get(id);
        if (override) {
          return { ...t, ...override } as TaskItem;
        }
        return t;
      })
      .sort((a, b) => {
        if (a.rank !== undefined && b.rank !== undefined) {
          return a.rank - b.rank;
        }
        if (a.rank !== undefined) return -1;
        if (b.rank !== undefined) return 1;
        return 0;
      });
  }, [sourceTasks, taskOverrides]);

  const handleRankChange = (task: TaskItem, direction: 'up' | 'down') => {
    if (editEnabled) {
      const { newRank, transform } = getRankChangeDetails(task, direction);

      const id = `${task.$file}:${task.$position.start}`;
      setTaskOverrides((prev) => {
        const next = new Map(prev);
        const current = next.get(id) || {};
        next.set(id, { ...current, rank: newRank });
        return next;
      });

      setPendingChanges((prev) => {
        const next = new Map(prev);
        const fileChanges = next.get(task.$file) || [];
        next.set(task.$file, [...fileChanges, transform]);
        return next;
      });
    } else {
      const { transform } = getRankChangeDetails(task, direction);
      updateTask(task, transform);
    }
  };

  const handleCheck = (task: TaskItem, completed: boolean) => {
    if (editEnabled) {
      const transform = getCheckTransform(task, completed);

      const id = `${task.$file}:${task.$position.start}`;
      setTaskOverrides((prev) => {
        const next = new Map(prev);
        const current = next.get(id) || {};
        next.set(id, { ...current, $completed: completed });
        return next;
      });

      setPendingChanges((prev) => {
        const next = new Map(prev);
        const fileChanges = next.get(task.$file) || [];
        next.set(task.$file, [...fileChanges, transform]);
        return next;
      });
    } else {
      const transform = getCheckTransform(task, completed);
      updateTask(task, transform);
    }
  };

  const handleDelete = (task: TaskItem) => {
    const isDeleted = task.$tags.includes('#deleted');
    if (editEnabled) {
      const transform = isDeleted
        ? getUndeleteTransform(task)
        : getDeleteTransform(task);

      const id = `${task.$file}:${task.$position.start}`;
      setTaskOverrides((prev) => {
        const next = new Map(prev);
        const current = next.get(id) || {};
        const currentTags = task.$tags || [];
        const newTags = isDeleted
          ? currentTags.filter((t) => t !== '#deleted')
          : [...currentTags, '#deleted'];

        // If undeleting, we don't force completed state, but we might want to revert it.
        // Since we don't track original state, we'll just remove the override if undeleting,
        // or set it to false if we want to force uncheck.
        // Given getUndeleteTransform sets it to [ ], we should probably reflect that in UI.
        const newCompleted = isDeleted ? false : true;

        next.set(id, { ...current, $completed: newCompleted, $tags: newTags });
        return next;
      });

      setPendingChanges((prev) => {
        const next = new Map(prev);
        const fileChanges = next.get(task.$file) || [];
        next.set(task.$file, [...fileChanges, transform]);
        return next;
      });
    } else {
      const transform = isDeleted
        ? getUndeleteTransform(task)
        : getDeleteTransform(task);
      updateTask(task, transform);
    }
  };

  const commitChanges = async () => {
    await applyPendingChanges(pendingChanges);
    setPendingChanges(new Map());
    setTaskOverrides(new Map());
    setEditEnabled(false);
  };

  const columns: ColumnsGenerator = ({ setHovered }) => {
    const cols = [
      RANK_COLUMN,
      editEnabled
        ? RERANK_COLUMN(handleRankChange)
        : COMPLETED_COLUMN(handleCheck),
      TEXT_COLUMN({ setHovered }),
    ];
    if (editEnabled) {
      cols.push(DELETE_COLUMN(handleDelete));
    }
    return cols;
  };

  return (
    <TaskManagerDisplay
      tasks={tasks}
      header={
        <TaskManagerHeader
          edit={{
            enabled: editEnabled,
            setEnabled: setEditEnabled,
            onCommit: commitChanges,
          }}
          search={{ value: searchValue, setValue: setSearchValue }}
          tasks={tasks}
          tasksPageLink={limit !== undefined}
        />
      }
      columns={columns}
      disableNavigation={editEnabled}
    />
  );
};

export { TaskManager };
