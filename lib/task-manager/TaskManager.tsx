import { TaskManagerHeader } from './TaskManagerHeader';
import { TasksTable } from './TasksTable';
import { useTasks } from './useTasks';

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

export { TaskManager };
