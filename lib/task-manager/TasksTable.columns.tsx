import type { MarkdownTaskItem as DatacoreTaskItem } from '@blacksmithgu/datacore';
import type { TFile } from 'obsidian';
import { RANK_SYMBOLS, rankToSymbol, type TaskItem } from '../common/rankable';
import { type ColumnProps } from '../common/Table';
import { Checkbox } from '../common/Checkbox';
import { Tag } from './Tag';

export const RANK_COLUMN: ColumnProps<TaskItem> = {
  id: 'rank',
  title: 'Rank',
  width: '3rem',
  value: (t: TaskItem) => (
    <div style={{ fontSize: '1rem' }}>
      {t.rank !== undefined ? RANK_SYMBOLS[t.rank] : ''}
    </div>
  ),
  center: true,
};

export const COMPLETED_COLUMN = (
  onCheck: (task: TaskItem, completed: boolean) => void,
): ColumnProps<TaskItem> => ({
  id: 'completed',
  title: '✅',
  width: '3rem',
  value: (task: TaskItem) => (
    <Checkbox task={task} onCheck={(t, c) => onCheck(t as TaskItem, c)} />
  ),
  center: true,
});

export const TEXT_COLUMN: (props: {
  setHovered: (tag: string | null) => void;
}) => ColumnProps<TaskItem> = ({ setHovered }) => ({
  id: 'text',
  title: 'Task',
  width: '35rem',
  value: (t: TaskItem) => (
    <>
      <dc.Markdown content={t.cleanText} />
      {'        '}
      {t.$tags.map((tag) => (
        <Tag key={tag} tag={tag} setHovered={setHovered} />
      ))}
    </>
  ),
});

export const getRankChangeDetails = (
  task: TaskItem,
  direction: 'up' | 'down',
) => {
  const currentRank = task.rank;
  const newRank =
    currentRank !== undefined
      ? direction === 'up'
        ? currentRank - 1
        : currentRank + 1
      : direction === 'up'
        ? 1
        : 10;

  const transform = (content: string) => {
    const rankTag = rankToSymbol(currentRank);
    const newRankTag = rankToSymbol(newRank);

    if (content.includes(rankTag)) {
      return content.replace(rankTag, newRankTag);
    } else {
      // If no rank tag exists, add one
      return content.replace(
        `- [ ] ${task.$text}`,
        `- [ ] ${task.$text} ${newRankTag}`,
      );
    }
  };

  return { newRank, transform };
};

export const RERANK_COLUMN = (
  onRankChange: (task: TaskItem, direction: 'up' | 'down') => void,
) => ({
  id: 're-rank',
  title: '',
  width: '10rem',
  value: (t: TaskItem) => (
    <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
      <button
        style={{ cursor: 'pointer' }}
        onClick={(e) => {
          e.stopPropagation();
          onRankChange(t, 'up');
        }}
      >
        🔼
      </button>
      <button
        style={{ cursor: 'pointer' }}
        onClick={(e) => {
          e.stopPropagation();
          onRankChange(t, 'down');
        }}
      >
        🔽
      </button>
    </div>
  ),
  center: true,
});

export const DELETE_COLUMN = (onDelete: (task: TaskItem) => void) => ({
  id: 'delete',
  title: '',
  width: '3rem',
  value: (t: TaskItem) => {
    const isDeleted = t.$tags.includes('#deleted');
    return (
      <button
        style={{ cursor: 'pointer', opacity: isDeleted ? 0.5 : 1 }}
        onClick={(e) => {
          e.stopPropagation();
          onDelete(t);
        }}
        title={isDeleted ? 'Restore' : 'Delete'}
      >
        {isDeleted ? '♻️' : '🗑️'}
      </button>
    );
  },
  center: true,
});

export const updateTask = async (
  task: DatacoreTaskItem,
  transform: (text: string) => string,
) => {
  const tFile: TFile | null = app.vault.getFileByPath(task.$file);

  if (tFile == null) return;

  const content = await app.vault.read(tFile);
  const newContent = transform(content);

  await app.vault.modify(tFile, newContent);
};

export const getCheckTransform =
  (task: DatacoreTaskItem, completed: boolean) => (content: string) => {
    const checkbox = completed ? '[x]' : '[ ]';
    return content.replace(
      new RegExp(`^- \\[[ xX]\\] ${task.$text}`, 'm'),
      `- ${checkbox} ${task.$text}`,
    );
  };

export const getDeleteTransform =
  (task: DatacoreTaskItem) => (content: string) => {
    return content.replace(
      new RegExp(`^- \\[[ xX]\\] ${task.$text}`, 'm'),
      `- [x] ${task.$text} #deleted`,
    );
  };

export const getUndeleteTransform =
  (task: DatacoreTaskItem) => (content: string) => {
    return content.replace(
      new RegExp(`^- \\[[ xX]\\] ${task.$text} #deleted`, 'm'),
      `- [ ] ${task.$text}`,
    );
  };
