import type { MarkdownTaskItem } from "@blacksmithgu/datacore";

const Checkbox = (props: {
  task: MarkdownTaskItem;
  onCheck: (t: MarkdownTaskItem, completed: boolean) => void;
}) => {
  const { task, onCheck } = props;
  return (
    <input
      key={task.$id}
      type="checkbox"
      checked={task.$completed}
      onChange={(e) => onCheck(task, e.currentTarget.checked)}
    />
  );
};

export { Checkbox as Checkbox };
