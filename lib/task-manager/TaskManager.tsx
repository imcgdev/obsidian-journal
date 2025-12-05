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
} from './TasksTable.columns';
import type { ColumnsGenerator } from './TasksTable';
import { useTaskOperations } from './useTaskOperations';

type TaskManagerProps = {
  limit?: number;
  tasks?: TaskItem[];
};

const TaskManager = ({ limit, tasks: propTasks }: TaskManagerProps) => {
  const {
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
  } = useTaskOperations();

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
