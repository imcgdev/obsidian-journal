"use strict";
/*
 * ---------------------
 * CONFIGURATION OPTIONS
 * ---------------------
 */
// Add the folders, tags, and headings which should be excluded.
// Tasks found on pages with these tags or paths will not appear in the Tasks page.
// Headings will to exclude tasks that fall under a heading with this name.
const globalExclude = {
    folders: ['Utility'],
    tags: ['#exclude-master-tasklist', '#completed'],
    headings: ['🌱 Daily Habits'],
};
// When displaying tasks from a project, tasks that fall under headings with these
// names won't have these headings displayed when showing the project info
const hideSubsectionName = new Set(['Todo', 'Tasks']);
// If you are using the Tasks plugin, you can hide tasks which are scheduled in the future.
// They will have a date in the format ⏳ 2021-04-09
const hideFutureScheduledTasks = false;
// Set up the variables to store the tasks and projects
const tasks = [];
const noNextAction = [];
const excludeItems = ['', ...globalExclude.tags];
for (const folder of globalExclude.folders)
    excludeItems.push(`"${folder}"`);
const globalExcludeString = excludeItems.join(' AND -');
// Define groups for master tasklist page
var Groups;
(function (Groups) {
    Groups[Groups["Waiting"] = 0] = "Waiting";
    Groups[Groups["Priority"] = 1] = "Priority";
    Groups[Groups["Normal"] = 2] = "Normal";
    Groups[Groups["Someday"] = 3] = "Someday";
    Groups[Groups["Daily"] = 4] = "Daily";
})(Groups || (Groups = {}));
/**
 * Take a task and the page it's from, and return a formatted element for the tasks array
 * @param {*} task
 * @param {*} page
 * @returns {object}
 */
function generateTaskElement(task, page) {
    let group = Groups.Normal;
    if (task.tags.includes('#someday')) {
        group = Groups.Someday;
    }
    else if (task.tags.includes('#waiting-on')) {
        group = Groups.Waiting;
    }
    else if (task.text.includes('🔼') || page.tags.includes('#🔼')) {
        group = Groups.Priority;
    }
    else if (task.header.subpath === '📥 Processing') {
        group = Groups.Daily;
    }
    // Get the created date of a task for sorting, either from the task text
    // in the format of ➕2024-04-20, or from the page metadata.
    let date;
    const hasDate = task?.text?.match(/➕\s?(\d{4}-\d{2}-\d{2})/);
    if (hasDate) {
        // Task inline created date
        date = moment(hasDate[1].valueOf());
    }
    else if (page.created) {
        // Page `created` frontmatter property
        date = page.created?.ts || moment(page.created).valueOf();
    }
    date ||= page.ctime.ts;
    return {
        task,
        date,
        group,
    };
}
/*
 * Process projects
 */
for (const project of dv
    .pages('#project' + globalExcludeString)
    .where((project) => !project.completed).file) {
    console.log(project);
    const sections = [];
    if (project.tasks.filter((t) => !t.completed && t.text).length === 0) {
        // There is no next action for this project
        noNextAction.push(project);
    }
    else {
        for (const task of project.tasks.where((t) => !t.completed && t.text)) {
            const sectionName = task.section.subpath || 'root';
            // Select only the first task from each section. This allows task sequencing.
            if ((!sections.includes(sectionName) && !sectionName.includes('exclude')) ||
                sectionName.includes('🟰')) {
                sections.push(sectionName);
                let subSection = '';
                let headingLine = 1;
                if (
                // There is a subpath/heading
                task.section.subpath &&
                    // And it's not one of our whitelisted headings which don't require a notated sub-section
                    !hideSubsectionName.has(sectionName) &&
                    // And it doesn't match the project name
                    sectionName !== project.name.replaceAll(/\W/g, ' ')) {
                    // Add it as a sub-section to the project name
                    subSection = ` > ${sectionName}`;
                    // Find the line-position of the heading for this task
                    const file = app.vault.getFileByPath(project.path);
                    if (!file) {
                        console.warn(`File not found: ${project.path}`);
                        continue;
                    }
                    const fileCache = app.metadataCache.getFileCache(file);
                    if (!fileCache) {
                        console.warn(`No file cache for: ${project.path}`);
                        continue;
                    }
                    const { headings } = fileCache;
                    if (!headings) {
                        console.warn(`No headings in file cache for: ${project.path}`);
                        continue;
                    }
                    const match = headings.find((x) => x.heading === sectionName);
                    headingLine = match ? match.position.start.line : task.line - 1;
                }
                // By adding this subtask, we can get a sub-line with the project and/or heading names
                task?.subtasks?.push({
                    children: [],
                    path: task.path,
                    link: task.link,
                    line: headingLine, // We need this to be able to jump to the heading when clicked
                    lineCount: task.lineCount,
                    position: task.position,
                    text: `🗃️ *${project.name}${subSection}*`,
                });
                tasks.push(generateTaskElement(task, project));
            }
        }
    }
}
/*
 * Process tasks
 */
for (const page of dv
    .pages('-#project' + globalExcludeString)
    .where((p) => p.file.tasks.length > 0 &&
    !p['kanban-plugin'] &&
    !p.exclude_master_tasklist).file) {
    for (const task of page.tasks.where((t) => {
        if (hideFutureScheduledTasks) {
            // Check for a scheduled date in the format of ⏳2024-04-20
            const scheduledDate = t?.text?.match(/⏳\s?(\d{4}-\d{2}-\d{2})/);
            if (scheduledDate && // Check if the date is in the future
                moment(scheduledDate[1]) > moment()) {
                // Skip and move on to the next task
                return false;
            }
        }
        return (t.text && // Where the task has text (is not blank)
            !t.completed && // And not completed
            !t.tags.includes('#exclude') && // And not excluded
            !t.header.subpath?.includes('exclude') &&
            !globalExclude.headings.includes(t.header.subpath)); // And the heading is not excluded
    }))
        tasks.push(generateTaskElement(task, page));
}
// Sort tasks into groups, then ascending by created time
tasks.sort((a, b) => a.group - b.group || b.date - a.date);
/**
 * Output a formatted task list
 * @param {number|null} group  - Filter for tasks in a particular group, or null for all tasks
 * @param {string|null} header - The text header for the task list
 * @param {string} [tag]       - Any tag to filter by - this could be for @contexts
 */
function taskList(group, header, tag) {
    let list = isNaN(group) ? tasks : tasks.filter((x) => x.group === group);
    // If there are contexts (or any other tag) specified
    if (tag)
        list = list.filter((x) => x.task.tags.includes(tag));
    if (list.length > 0) {
        if (header)
            dv.header(2, header);
        dv.table(['Task', 'Rank'], list.map((x) => [x.task.text, 'null']));
    }
}
// Projects without next action
if (noNextAction.length > 0) {
    dv.header(2, '🚩 Projects without next actions');
    dv.list(noNextAction.map((p) => p.link));
}
// Output the task list
taskList(undefined, '🗒️ Master Task List', null);
// TaskList(Groups.Priority, '🔼 Priority');
// taskList(Groups.Waiting, '⏳ Waiting on...');
// taskList(Groups.Normal, '✅ Next actions');
// taskList(Groups.Daily, '📥 Processing');
// taskList(Groups.Someday, '💤 Someday');
