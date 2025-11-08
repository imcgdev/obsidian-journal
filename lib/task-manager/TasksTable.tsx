import { type TaskItem } from '../common/rankable';
import { Table, type ColumnProps } from '../common/Table';
import { type FC } from 'preact/compat';
import {
  RANK_COLUMN,
  RERANK_COLUMN,
  COMPLETED_COLUMN,
  TEXT_COLUMN,
} from './TasksTable.columns';

export const TasksTable: FC<{
  tasks: TaskItem[];
  edit: boolean;
}> = ({ tasks, edit }) => {
  const [hovered, setHovered] = dc.useState<string | null>(null);

  const columns: ColumnProps<TaskItem>[] = [
    RANK_COLUMN,
    edit ? RERANK_COLUMN : COMPLETED_COLUMN,
    TEXT_COLUMN({ setHovered }),
  ];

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
      columns={columns}
      rows={tasks}
      hovered={hovered}
      onHoverChange={onHoverChange}
      onClick={onClick}
    />
  );
};
