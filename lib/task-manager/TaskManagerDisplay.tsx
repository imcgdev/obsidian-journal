import type { ComponentChildren } from 'preact';
import type { TaskItem } from '../common/rankable';
import { TasksTable, type ColumnsGenerator } from './TasksTable';

type TaskManagerDisplayProps = {
  tasks: TaskItem[];
  header: ComponentChildren;
  columns: ColumnsGenerator;
  disableNavigation?: boolean;
};

export const TaskManagerDisplay = ({
  tasks,
  header,
  columns,
  disableNavigation,
}: TaskManagerDisplayProps) => {
  // TODO: Move this to a common app layout component, composed by each component.
  dc.useEffect(() => {
    document.body.style.setProperty('--file-line-width', '100rem');
    return () => {
      document.body.style.removeProperty('--file-line-width');
    };
  }, []);

  return (
    <div
      style={{
        fontFamily: 'Monaco, Menlo, "Courier New", monospace',
        fontSize: '0.8rem',
      }}
    >
      {header}
      <div style={{ overflow: 'scroll', paddingTop: '1rem' }}>
        <TasksTable
          tasks={tasks}
          columns={columns}
          disableNavigation={disableNavigation}
        />
      </div>
    </div>
  );
};
