import type { TaskItem } from '../common/rankable';
import {
  getRankChangeDetails,
  getCheckTransform,
  getDeleteTransform,
  getUndeleteTransform,
  updateTask,
} from './TasksTable.columns';
import {
  applyPendingChanges,
  createEphemeralTask,
  type EphemeralTask,
} from './taskManagerUtils';

export const useTaskOperations = () => {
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

  return {
    searchValue,
    setSearchValue,
    editEnabled,
    setEditEnabled,
    newTasks,
    taskOverrides,
    handleAddTask,
    handleEditTask,
    handleRankChange,
    handleCheck,
    handleDelete,
    commitChanges,
  };
};
