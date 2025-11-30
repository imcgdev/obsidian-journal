import type { TaskItem } from '../common/rankable';
import { useTasks } from './useTasks';
import { TaskManagerDisplay } from './TaskManagerDisplay';
import { TaskManagerHeader } from './TaskManagerHeader';
import {
  RANK_COLUMN,
  RERANK_COLUMN,
  COMPLETED_COLUMN,
  TEXT_COLUMN,
} from './TasksTable.columns';
import type { ColumnsGenerator } from './TasksTable';

type TaskManagerProps = {
  limit?: number;
  tasks?: TaskItem[];
};

const TaskManager = ({ limit, tasks: propTasks }: TaskManagerProps) => {
  const [searchValue, setSearchValue] = dc.useState('');
  const [editEnabled, setEditEnabled] = dc.useState(false);

  const hookTasks = useTasks(searchValue);
  const tasks = (propTasks ?? hookTasks).slice(0, limit);

  const columns: ColumnsGenerator = ({ setHovered }) => [
    RANK_COLUMN,
    editEnabled ? RERANK_COLUMN : COMPLETED_COLUMN,
    TEXT_COLUMN({ setHovered }),
  ];

  return (
    <TaskManagerDisplay
      tasks={tasks}
      header={
        <TaskManagerHeader
          edit={{ enabled: editEnabled, setEnabled: setEditEnabled }}
          search={{ value: searchValue, setValue: setSearchValue }}
          tasks={tasks}
          tasksPageLink={limit !== undefined}
        />
      }
      columns={columns}
    />
  );
};

export { TaskManager };
