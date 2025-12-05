import React from 'react';
import type { MarkdownTaskItem as DatacoreTaskItem } from '@blacksmithgu/datacore';
import type { TFile } from 'obsidian';
import { RANK_SYMBOLS, rankToSymbol, type TaskItem } from '../common/rankable';
import { type ColumnProps } from '../common/Table';
import { Checkbox } from '../common/Checkbox';
import { Tag } from './Tag';

const TableButton = ({
  onClick,
  children,
  title,
  style,
}: {
  onClick: () => void;
  children: React.ReactNode;
  title?: string;
  style?: React.CSSProperties;
}) => (
  <button
    style={{ cursor: 'pointer', ...style }}
    onClick={(e) => {
      e.stopPropagation();
      onClick();
    }}
    title={title}
  >
    {children}
  </button>
);

const TaskInput = ({
  value,
  onInput,
  onCommit,
}: {
  value: string;
  onInput: (val: string) => void;
  onCommit: (val: string, key?: string) => void;
}) => {
  const ref = dc.useRef<HTMLInputElement>(null);

  dc.useEffect(() => {
    if (ref.current) {
      ref.current.focus();
    }
  }, []);

  return (
    <input
      ref={ref}
      value={value}
      onInput={(e) => onInput(e.currentTarget.value)}
      onBlur={(e) => onCommit(e.currentTarget.value, 'Blur')}
      onKeyDown={(e) => {
        if (e.key === 'Enter') {
          onCommit(e.currentTarget.value, 'Enter');
        } else if (e.key === 'Escape') {
          onCommit(e.currentTarget.value, 'Escape');
        }
      }}
      style={{ width: '100%' }}
    />
  );
};

const replaceTaskContent = (
  content: string,
  taskText: string | undefined,
  replacement: string,
  matchDeleted: boolean = false,
) => {
  if (!taskText) return content;
  const pattern = matchDeleted
    ? `^- \\[[ xX]\\] ${taskText} #deleted`
    : `^- \\[[ xX]\\] ${taskText}`;
  return content.replace(new RegExp(pattern, 'm'), replacement);
};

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
  onEdit?: (
    task: TaskItem,
    newText: string,
    commit: boolean,
    shouldCreateNext?: boolean,
  ) => void;
}) => ColumnProps<TaskItem> = ({ setHovered, onEdit }) => ({
  id: 'text',
  title: 'Task',
  width: '35rem',
  value: (t: TaskItem) => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const task = t as any;
    if (task.isEditing && onEdit) {
      return (
        <TaskInput
          value={task.text}
          onInput={(val) => onEdit(t, val, false)}
          onCommit={(val, key) => onEdit(t, val, true, key === 'Enter')}
        />
      );
    }
    return (
      <>
        <dc.Markdown content={t.cleanText} />
        {'        '}
        {t.$tags.map((tag) => (
          <Tag key={tag} tag={tag} setHovered={setHovered} />
        ))}
      </>
    );
  },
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
      <TableButton onClick={() => onRankChange(t, 'up')}>🔼</TableButton>
      <TableButton onClick={() => onRankChange(t, 'down')}>🔽</TableButton>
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
      <TableButton
        onClick={() => onDelete(t)}
        title={isDeleted ? 'Restore' : 'Delete'}
        style={{ opacity: isDeleted ? 0.5 : 1 }}
      >
        {isDeleted ? '♻️' : '🗑️'}
      </TableButton>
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
    return replaceTaskContent(
      content,
      task.$text,
      `- ${checkbox} ${task.$text}`,
    );
  };

export const getDeleteTransform =
  (task: DatacoreTaskItem) => (content: string) => {
    return replaceTaskContent(
      content,
      task.$text,
      `- [x] ${task.$text} #deleted`,
    );
  };

export const getUndeleteTransform =
  (task: DatacoreTaskItem) => (content: string) => {
    return replaceTaskContent(content, task.$text, `- [ ] ${task.$text}`, true);
  };
