import { Table, type ColumnProps } from '../common/Table';
import { useDailyHabitTasks } from './useDailyHabits';

interface DailyHabitTask {
  habit: string;
  date: string;
  completed?: boolean;
}

export const DailyHabits = () => {
  const tasks = useDailyHabitTasks('');
  
  dc.useEffect(() => {
    document.body.style.setProperty('--file-line-width', '100rem');
    return () => {
      document.body.style.removeProperty('--file-line-width');
    };
  }, []);


  const dailyHabitTasks = tasks.map((t) => {
    const plankTimeMatch = t.cleanText.startsWith('Plank')
      ? /(\d:\d{2})/.exec(t.cleanText)
      : undefined;
      
    return {
      habit: plankTimeMatch
        ? t.cleanText.replace(`(${plankTimeMatch[0]})`, '').trim()
        : t.cleanText,
      completedValue: plankTimeMatch ? plankTimeMatch[0] : undefined,
      date: t.$file.split('/').pop()?.slice(0, -3) || '',
      completed: t.$completed,
    };
  });

  const habitTitles = Array.from(
    new Set(
      dailyHabitTasks
        .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
        .map((t) => t.habit),
    ),
  );

  type DailyHabitRow = {
    [K in 'Date' | (typeof habitTitles)[number]]: string;
  } & { $id: string };

  const oldestDate = dailyHabitTasks
    .map((t) => new Date(t.date))
    .reduce(
      (oldest, current) => (current < oldest ? current : oldest),
      new Date(),
    );

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const allDates = Array.from(
    {
      length:
        Math.floor(
          (today.getTime() - oldestDate.getTime()) / (1000 * 60 * 60 * 24),
        ) + 1,
    },
    (_, i) => {
      const date = new Date(oldestDate);
      date.setDate(date.getDate() + i);
      return date.toISOString().split('T')[0];
    },
  ).reverse();

  const rows: DailyHabitRow[] = allDates.map((date) => {
    const row: DailyHabitRow = { Date: date, $id: date };

    dailyHabitTasks.forEach((task) => {
      if (task.date === date && !row[task.habit]) {
        row[task.habit] = task.completed ? task.completedValue || '✅' : '❌';
      }
    });

    return row;
  });

  console.log('Daily Habit Rows:', rows);

  const columns: ColumnProps<DailyHabitRow>[] = [
    {
      id: 'Date',
      title: '',
      value: (row: DailyHabitRow) => row.Date,
      width: '7rem',
      center: true,
    },
    ...habitTitles.map((habit) => ({
      id: habit,
      title: habit,
      value: (row: DailyHabitRow) => row[habit],
      width: '4rem',
      center: true,
      cellStyle: {
        backgroundImage:
          'linear-gradient(to bottom, transparent 0.5rem, #666 0.5rem, #666 calc(100% - 0.5rem), transparent calc(100% - 0.5rem))',
        backgroundSize: '.05rem 100%',
        backgroundRepeat: 'no-repeat',
        backgroundPosition: 'left center',
      } as const,
      headerStyle: {
        writingMode: 'vertical-rl',
        textOrientation: 'mixed',
        whiteSpace: 'nowrap',
        height: '200px',
        alignItems: 'center',
        justifyContent: 'flex-end',
        paddingBottom: '1rem',
      } as const,
      headerTextStyle: {
        transform: 'rotate(315deg)',
        transformOrigin: 'bottom',
        whiteSpace: 'nowrap',
      } as const,
    })),
  ];

  return (
    <div style={{ overflowX: 'auto', width: '100%' }}>
      <Table columns={columns} rows={rows} hovered={null} />
    </div>
  );
};
