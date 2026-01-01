//========================= Get Tasks ========================

const DAILY_HABITS_HEADING = '🌱 Daily Habits';
const excludeDirs = ['Utility'];

const pageExcludeString = excludeDirs.map((dir) => `-"${dir}"`).join(' AND ');
const hasTasks = (page) => page.file.tasks && page.file.tasks.length > 0;

const includedPages = dv.pages(pageExcludeString).where(hasTasks);

const hasText = (task) => task.text && task.text.trim().length > 0;
const hasDailyHabitsHeader = (task) =>
	task.header && task.header.subpath === DAILY_HABITS_HEADING;

const generateTaskElement = (task, page) => {
	const habit = task.text;
	const date = page.day.ts;

	return {
		task,
		habit,
		date,
	};
};

const tasks = includedPages.file.flatMap((page) =>
	page.tasks
		.where((t) => hasText(t) && hasDailyHabitsHeader(t))
		.map((task) => generateTaskElement(task, page))
);

//========================= Task Transformations ========================

const formatDate = (date) => moment(date).format('YYYY-MM-DD');

const allDates = [...new Set(tasks.map((task) => formatDate(task.date)))];
const allHabits = [...new Set(tasks.map((task) => task.habit))];

const taskMap = {};
for (const task of tasks) {
	if (!(task.habit in taskMap)) {
		taskMap[task.habit] = {};
	}
	
	taskMap[task.habit][formatDate(task.date)] = task.task.completed;
}

// sort habits by their last occurrence date
allHabits.sort((a, b) => {
	const aLastDate = Math.max(...Object.keys(taskMap[a] || {}).map((d) => moment(d, 'YYYY-MM-DD').valueOf()));
	const bLastDate = Math.max(...Object.keys(taskMap[b] || {}).map((d) => moment(d, 'YYYY-MM-DD').valueOf()));
	return bLastDate - aLastDate;
});

//========================= Generate Date Sequence ========================

const today = moment().startOf('day');
const minDate = moment(
	Math.min(...allDates.map((d) => moment(d, 'YYYY-MM-DD').valueOf()))
).startOf('day');
const numberDays = today.diff(minDate, 'days') + 1;
const dateSequence = Array.from({ length: numberDays }, (_, i) =>
	today.clone().subtract(i, 'days').format('YYYY-MM-DD')
);

//========================= Calculate Rows ========================

const inner = dateSequence.map((dateString) => [
	dateString,
	...allHabits.map((habit) => {
		if (allDates.includes(dateString)) {
			if (taskMap[habit] && dateString in taskMap[habit]) {
				return taskMap[habit][dateString] ? '✅' : '🟥'; // Completed or not
			}

			return ''; // File exists, habit not present
		}

		// Only show black heart if neither previous nor next date is blank for this habit
		const idx = dateSequence.indexOf(dateString);
		const previousDate = dateSequence[idx - 1];
		const nextDate = dateSequence[idx + 1];
		const previousBlank =
			previousDate &&
			(!allDates.includes(previousDate) ||
				!(taskMap[habit] && previousDate in taskMap[habit]));
		const nextBlank =
			nextDate &&
			(!allDates.includes(nextDate) ||
				!(taskMap[habit] && nextDate in taskMap[habit]));
		if ((previousBlank && previousDate) || (nextBlank && nextDate)) {
			return '';
		}

		return '🖤'; // File does not exist for this day
	}),
]);

//========================= Render Table ========================

dv.paragraph(
	dv.markdownTable(
		['Date', ...allHabits],
		inner.map((row) => [
			`<div style="font-weight: bold; min-width: 100px;">${row[0]}</div>`,
			...row.slice(1),
		])
	)
);
