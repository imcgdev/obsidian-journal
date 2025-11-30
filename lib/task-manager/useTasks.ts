import { getEnrichedTask } from '../common/rankable';

import type {
  MarkdownTaskItem as DatacoreTaskItem,
  MarkdownPage as DatacorePage,
  Indexable,
} from '@blacksmithgu/datacore';

export const useNextProjectTasks = () => {
  const IS_UTILITY_PAGE = `(@page and $path.contains("Utility"))`;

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

  return Object.values(nextTaskPerSection);
};

export const useTaskProcessor = (
  tasks: DatacoreTaskItem[],
  textFilter?: string,
) => {
  const pages = dc.useQuery('@page and parentOf("@task")') as DatacorePage[];

  const filteredTasks = tasks.filter((t) =>
    textFilter
      ? t.$text?.toLowerCase().includes(textFilter.toLowerCase())
      : true,
  );

  return rankAndSortTasks(filteredTasks, pages);
};

const IS_UTILITY_PAGE = `(@page and $path.contains("Utility"))`;

export const useProcessingTasks = () => {
  const tasks = dc.useQuery(
    `@task and !$completed and childOf(@section and $name = "📥 Processing") and !childOf${IS_UTILITY_PAGE}`,
  ) as DatacoreTaskItem[];

  return useTaskProcessor(tasks);
};

export const useTasks = (textFilter: string) => {
  const datacoreTasks = dc.useQuery(
    `@task and !$completed and !childOf((@section and ($name = "🌱 Daily Habits" or $name = "📥 Processing")) or (@page and #project) or ${IS_UTILITY_PAGE})`,
  ) as DatacoreTaskItem[];

  const projectTasks = useNextProjectTasks();

  return useTaskProcessor([...datacoreTasks, ...projectTasks], textFilter);
};

const rankAndSortTasks = (tasks: DatacoreTaskItem[], pages: DatacorePage[]) => {
  const filesMap = new Map(pages.map((f) => [f.$file, f]));

  const getCtime = (t: DatacoreTaskItem) => {
    const file = filesMap.get(t.$file);
    return file ? new Date(file.$ctime) : new Date(+0);
  };

  return tasks
    .map((t) => getEnrichedTask(t, getCtime))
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
