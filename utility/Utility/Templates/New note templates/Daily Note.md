---
name: <% moment().format('YYYY-MM-DD') %>
tags:
created: <% moment().format() %>
template_destination_folder: Periodic notes
template_title: MOMENT(YYYY-MM-DD)
---

## Notes

## 🌱 Daily Habits

- [ ] Meditate

## Tasks

```datacorejsx
const { TaskManagerMini } = await dc.require(dc.headerLink("Utility/Scripts/Datacore/TaskManagerMini.md", "TaskManagerMini"));

return function View() {
	return <TaskManagerMini />;
}
```

## 📥 Processing

- [ ] Review Daily Note {{date}}

```datacorejsx
const { ProcessingTaskManager } = await dc.require(dc.headerLink("Utility/Scripts/Datacore/ProcessingTaskManager.md", "ProcessingTaskManager"));

return function View() {
	return <ProcessingTaskManager />;
}
```
