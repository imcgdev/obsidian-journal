import { type TaskItem } from '../common/rankable';
import { Table, type ColumnProps } from '../common/Table';
import { type FC } from 'preact/compat';

export type ColumnsGenerator = (args: {
  setHovered: (tag: string | null) => void;
}) => ColumnProps<TaskItem>[];

export const TasksTable: FC<{
  tasks: TaskItem[];
  columns: ColumnsGenerator;
  disableNavigation?: boolean;
}> = ({ tasks, columns, disableNavigation }) => {
  const [hovered, setHovered] = dc.useState<string | null>(null);

  const tableColumns = columns({
    setHovered: (tag) => {
      if (!disableNavigation) setHovered(tag);
    },
  });

  const onHoverChange = (t: TaskItem | null) => {
    if (disableNavigation) return;
    setHovered(t?.$id ?? null);
  };

  const onClick = (task: TaskItem) => {
    if (disableNavigation) return;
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
      hovered={disableNavigation ? null : hovered}
      onHoverChange={onHoverChange}
      onClick={onClick}
      disableRowClick={disableNavigation}
    />
  );
};
