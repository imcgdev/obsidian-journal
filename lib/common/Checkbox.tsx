import type { MarkdownTaskItem } from '@blacksmithgu/datacore';

export const Checkbox = (props: {
  task: MarkdownTaskItem;
  onCheck: (t: MarkdownTaskItem, completed: boolean) => void;
}) => {
  const { task, onCheck } = props;
  return (
    <input
      style={{ margin: 0, cursor: 'pointer' }}
      key={task.$id}
      type="checkbox"
      checked={task.$completed}
      onClick={(e) => {
        e.stopPropagation();
      }}
      onChange={(e) => onCheck(task, e.currentTarget.checked)}
    />
  );
};
