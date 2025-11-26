import { TaskManagerHeader } from './TaskManagerHeader';
import { TasksTable } from './TasksTable';
import { useTasks } from './useTasks';

type TaskManagerBaseProps = {
  limit?: number;
};

const TaskManagerBase = ({ limit }: TaskManagerBaseProps) => {
  const [editEnabled, setEditEnabled] = dc.useState(false);
  const [searchValue, setSearchValue] = dc.useState('');

  const tasks = useTasks(searchValue).slice(0, limit);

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
      <TaskManagerHeader
        edit={{ enabled: editEnabled, setEnabled: setEditEnabled }}
        search={{ value: searchValue, setValue: setSearchValue }}
        tasks={tasks}
        tasksPageLink={limit !== undefined}
      />
      <div style={{ overflow: 'scroll', paddingTop: '1rem' }}>
        <TasksTable tasks={tasks} edit={editEnabled} />
      </div>
    </div>
  );
};

export { TaskManagerBase };
