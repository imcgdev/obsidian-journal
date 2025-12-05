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

type EphemeralTask = TaskItem & {
  isEphemeral?: boolean;
  isEditing?: boolean;
  tempId?: string;
  text: string;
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

const createEphemeralTask = (): EphemeralTask => {
  return {
    $file: 'new-task',
    $position: { start: 0, end: 0, line: 0 },
    text: '',
    cleanText: '',
    $tags: [],
    status: ' ',
    completed: false,
    isEphemeral: true,
    isEditing: true,
    tempId: Math.random().toString(36).substring(7),
    ctime: new Date(),
    mtime: new Date(),
    path: 'new-task',
    link: {
      path: 'new-task',
      display: 'new-task',
      subpath: '',
      type: 'file',
      embed: false,
    },
    $id: Math.random().toString(36).substring(7),
  } as unknown as EphemeralTask;
};

const TaskManager = ({ limit, tasks: propTasks }: TaskManagerProps) => {
  const [searchValue, setSearchValue] = dc.useState('');
  const [editEnabled, setEditEnabled] = dc.useState(false);
  const [newTasks, setNewTasks] = dc.useState<EphemeralTask[]>([]);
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
  const allSourceTasks = [...newTasks, ...sourceTasks];

  const tasks = dc.useMemo(() => {
    return allSourceTasks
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

  const handleAddTask = () => {
    const newTask = createEphemeralTask();

    setNewTasks((prev) => [newTask, ...prev]);
    setEditEnabled(true);
  };

  const handleEditTask = (
    task: TaskItem,
    newText: string,
    commit: boolean,
    shouldCreateNext: boolean = false,
  ) => {
    if (commit && !newText.trim()) {
      setNewTasks((prev) =>
        prev.filter((t) => t.tempId !== (task as EphemeralTask).tempId),
      );
      return;
    }

    setNewTasks((prev) => {
      const updated = prev.map((t) => {
        if ((t as EphemeralTask).tempId === (task as EphemeralTask).tempId) {
          return {
            ...t,
            text: newText,
            cleanText: newText,
            isEditing: !commit,
          } as EphemeralTask;
        }
        return t;
      });

      if (commit && shouldCreateNext && (task as EphemeralTask).isEphemeral) {
        const newTask = createEphemeralTask();
        return [newTask, ...updated];
      }

      return updated;
    });
  };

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
    if ((task as EphemeralTask).isEphemeral) {
      setNewTasks((prev) =>
        prev.filter((t) => t.tempId !== (task as EphemeralTask).tempId),
      );
      return;
    }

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

    if (newTasks.length > 0) {
      const date = new Date();
      const dateStr = `${date.getFullYear()}-${String(
        date.getMonth() + 1,
      ).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
      const dailyNotePath = `Periodic notes/${dateStr}.md`;

      let file = app.vault.getAbstractFileByPath(dailyNotePath);
      if (!file) {
        file = await app.vault.create(dailyNotePath, '');
      }

      if (file) {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const content = await app.vault.read(file as any);
        const tasksText = newTasks.map((t) => `- [ ] ${t.text}`).join('\n');
        const notesHeaderRegex = /^## Notes(\n+)?/m;
        let newContent;

        if (notesHeaderRegex.test(content)) {
          newContent = content.replace(
            notesHeaderRegex,
            '## Notes\n\n' + tasksText + '\n',
          );
        } else {
          newContent = content + '\n\n## Notes\n\n' + tasksText;
        }

        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        await app.vault.modify(file as any, newContent);
      }
    }

    setPendingChanges(new Map());
    setTaskOverrides(new Map());
    setNewTasks([]);
    setEditEnabled(false);
  };

  const columns: ColumnsGenerator = ({ setHovered }) => {
    const cols = [
      RANK_COLUMN,
      editEnabled
        ? RERANK_COLUMN(handleRankChange)
        : COMPLETED_COLUMN(handleCheck),
      TEXT_COLUMN({ setHovered, onEdit: handleEditTask }),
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
          onAdd={handleAddTask}
        />
      }
      columns={columns}
      disableNavigation={editEnabled}
    />
  );
};

export { TaskManager };
