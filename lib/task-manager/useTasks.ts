import { getEnrichedTasks } from '../common/rankable';

import type {
  MarkdownTaskItem as DatacoreTaskItem,
  MarkdownPage as DatacorePage,
  Indexable,
} from '@blacksmithgu/datacore';

export const useTasks = (textFilter: string) => {
  const pages = dc.useQuery('@page and parentOf("@task")') as DatacorePage[];

  const IS_UTILITY_PAGE = `(@page and $path.contains("Utility"))`;

  const datacoreTasks = dc.useQuery(
    `@task and !$completed and !childOf((@section and ($name = "🌱 Daily Habits" or $name = "📥 Processing")) or (@page and #project) or ${IS_UTILITY_PAGE})`,
  );

  const projectTasks = dc.useQuery(
    `@task and !$completed and childOf(@page and #project) and !childof(${IS_UTILITY_PAGE})`,
  ) as DatacoreTaskItem[];

  const getSectionId = (t?: Indexable): string => {
    if (!t) {
      return 'null';
    }

    if (t.$typename === 'Section') {
      return t.$id;
    } else {
      return getSectionId(t.$parent);
    }
  };

  const nextTaskPerSection = projectTasks.reduce<{
    [sectionId: string]: DatacoreTaskItem;
  }>((acc, task) => {
    const sectionId = getSectionId(task);

    acc[sectionId] =
      acc[sectionId]?.$position.start &&
      acc[sectionId].$position.start < task.$position.start
        ? acc[sectionId]
        : task;

    return acc;
  }, {});

  const nextProjectTasks = Object.values(nextTaskPerSection);

  const tasks = (
    [...datacoreTasks, ...nextProjectTasks] as DatacoreTaskItem[]
  ).filter((t) =>
    textFilter
      ? t.$text?.toLowerCase().includes(textFilter.toLowerCase())
      : true,
  );

  return rankAndSortTasks(tasks, pages);
};

const rankAndSortTasks = (tasks: DatacoreTaskItem[], pages: DatacorePage[]) => {
  const filesMap = new Map(pages.map((f) => [f.$file, f]));

  const getCtime = (t: DatacoreTaskItem) => {
    const file = filesMap.get(t.$file);
    return file ? new Date(file.$ctime) : new Date(+0);
  };

  return tasks
    .map((t) => getEnrichedTasks(t, getCtime))
    .sort((a, b) => {
      if (a.rank !== undefined && b.rank !== undefined) {
        return a.rank - b.rank;
      }

      if (a.rank !== undefined) {
        return -1;
      }

      if (b.rank !== undefined) {
        return 1;
      }

      return b.ctime.getTime() - a.ctime.getTime();
    });
};
