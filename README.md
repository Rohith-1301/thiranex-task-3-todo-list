# TaskFlow — Thiranex Task 3

A responsive, client-side To-Do List application built with HTML, CSS, and vanilla JavaScript.

## Features
- Full CRUD: create, read, update, and delete tasks.
- Mark tasks active or completed.
- Filter by All, Active, and Completed.
- Automatically persist tasks in browser `localStorage`.
- Restore saved tasks after a refresh or browser restart.
- Dynamically create task elements with DOM methods.
- Use event delegation for task actions.
- Responsive layout for desktop, tablet, and mobile.
- Accessible labels and status announcements.

## Files
- `index.html` — page structure
- `style.css` — responsive design
- `script.js` — application logic
- `README.md` — project instructions

## Run locally
1. Extract the ZIP file.
2. Open the folder.
3. Double-click `index.html` to open it in a modern browser.
4. Add, edit, complete, delete, and filter tasks.
5. Refresh the page to confirm tasks remain saved.

No server, framework, database, or package installation is required.

## localStorage
Tasks are saved in the current browser under the key `taskflow_tasks_v1`. The app uses `JSON.stringify()` to save and `JSON.parse()` to load. Data stays on this browser/device; clearing browser site data will remove it.

## Task 3 requirement mapping
| Requirement | Implementation |
|---|---|
| Create | `addTask()` |
| Read | `render()` / `getVisibleTasks()` |
| Update | `updateTask()` / `toggleTask()` |
| Delete | `deleteTask()` |
| localStorage | `loadTasks()` / `saveTasks()` |
| Filters | `currentFilter` / `getVisibleTasks()` |
| Dynamic DOM | `createTaskElement()` |
| Event delegation | Click listener on `#task-list` |

## Before submitting
Test all CRUD operations, each filter, and persistence after refreshing. Take screenshots of the working application if the portal requests them, then submit this ZIP through Thiranex.
