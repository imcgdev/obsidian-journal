import type { TaskItem } from '../common/rankable';

export type EphemeralTask = TaskItem & {
  isEphemeral?: boolean;
  isEditing?: boolean;
  tempId?: string;
  text: string;
};

export const applyPendingChanges = async (
  changes: Map<string, Array<(content: string) => string>>,
) => {
  for (const [file, transforms] of changes.entries()) {
    const tFile = app.vault.getFileByPath(file);
    if (tFile) {
      const content = await app.vault.read(tFile);
      let newContent = content;
      for (const transform of transforms) {
        newContent = transform(newContent);
      }
      await app.vault.modify(tFile, newContent);
    }
  }
};

export const createEphemeralTask = (): EphemeralTask => {
  return {
    $file: 'new-task',
    $position: { start: 0, end: 0, line: 0 },
    text: '',
    cleanText: '',
    $tags: [],
    status: ' ',
    completed: false,
    isEphemeral: true,
    isEditing: true,
    tempId: Math.random().toString(36).substring(7),
    ctime: new Date(),
    mtime: new Date(),
    path: 'new-task',
    link: {
      path: 'new-task',
      display: 'new-task',
      subpath: '',
      type: 'file',
      embed: false,
    },
    $id: Math.random().toString(36).substring(7),
  } as unknown as EphemeralTask;
};
