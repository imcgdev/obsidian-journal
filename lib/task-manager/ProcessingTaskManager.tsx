import { TaskManagerDisplay } from './TaskManagerDisplay';
import { useProcessingTasks } from './useTasks';
import { COMPLETED_COLUMN, TEXT_COLUMN } from './TasksTable.columns';
import type { ColumnsGenerator } from './TasksTable';

const columns: ColumnsGenerator = ({ setHovered }) => [
  COMPLETED_COLUMN,
  TEXT_COLUMN({ setHovered }),
];

const ProcessingTaskManager = () => {
  const tasks = useProcessingTasks()
    .sort((a, b) => a.ctime.getTime() - b.ctime.getTime())
    .slice(0, 5);

  return <TaskManagerDisplay tasks={tasks} header={null} columns={columns} />;
};

export { ProcessingTaskManager };
