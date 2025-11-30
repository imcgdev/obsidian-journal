import { type TaskItem } from '../common/rankable';
import { Table, type ColumnProps } from '../common/Table';
import { type FC } from 'preact/compat';

export type ColumnsGenerator = (args: {
  setHovered: (tag: string | null) => void;
}) => ColumnProps<TaskItem>[];

export const TasksTable: FC<{
  tasks: TaskItem[];
  columns: ColumnsGenerator;
}> = ({ tasks, columns }) => {
  const [hovered, setHovered] = dc.useState<string | null>(null);

  const tableColumns = columns({ setHovered });

  const onHoverChange = (t: TaskItem | null) => setHovered(t?.$id ?? null);

  const onClick = (task: TaskItem) => {
    app.workspace.openLinkText(task.$file, task.$file, undefined, {
      eState: {
        line: task.$position.start,
      },
    });
  };

  return (
    <Table
      columns={tableColumns}
      rows={tasks}
      hovered={hovered}
      onHoverChange={onHoverChange}
      onClick={onClick}
    />
  );
};
