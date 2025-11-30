import { TaskManagerDisplay } from './TaskManagerDisplay';
import { useProcessingTasks } from './useTasks';
import {
  COMPLETED_COLUMN,
  TEXT_COLUMN,
  updateTask,
  getCheckTransform,
} from './TasksTable.columns';
import type { ColumnsGenerator } from './TasksTable';
import type { TaskItem } from '../common/rankable';

const onCheck = (task: TaskItem, completed: boolean) => {
  const transform = getCheckTransform(task, completed);
  updateTask(task, transform);
};

const columns: ColumnsGenerator = ({ setHovered }) => [
  COMPLETED_COLUMN(onCheck),
  TEXT_COLUMN({ setHovered }),
];

const ProcessingTaskManager = () => {
  const tasks = useProcessingTasks()
    .sort((a, b) => a.ctime.getTime() - b.ctime.getTime())
    .slice(0, 5);

  return <TaskManagerDisplay tasks={tasks} header={null} columns={columns} />;
};

export { ProcessingTaskManager };
