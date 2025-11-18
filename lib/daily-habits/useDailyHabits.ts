import { getEnrichedTask as getEnrichedTask } from '../common/rankable';

import type { MarkdownTaskItem as DatacoreTaskItem } from '@blacksmithgu/datacore';

export const useDailyHabitTasks = (textFilter: string) => {
  const IS_UTILITY_PAGE = `(@page and $path.contains("Utility"))`;

  const datacoreTasks = dc.useQuery(
    `@task and childOf(@section and ($name = "🌱 Daily Habits")) and !childOf(${IS_UTILITY_PAGE})`,
  );

  console.log(datacoreTasks);

  const tasks = ([...datacoreTasks] as DatacoreTaskItem[]).filter((t) =>
    textFilter
      ? t.$text?.toLowerCase().includes(textFilter.toLowerCase())
      : true,
  );

  return tasks.map((t) => getEnrichedTask(t));
};
