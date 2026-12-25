```javascript
/*
 * TaskFlow — Thiranex Task 3
 * Features:
 * CRUD Operations
 * DOM Manipulation
 * Event Delegation
 * LocalStorage Persistence
 * All / Active / Completed Filters
 */

"use strict";

// Application state
const STORAGE_KEY = "taskflow_tasks_v1";

let tasks = loadTasks();
let currentFilter = "all";
let editingTaskId = null;
let toastTimer = null;

// DOM Elements
const taskForm = document.getElementById("task-form");
const taskInput = document.getElementById("task-input");
const taskList = document.getElementById("task-list");
const emptyState = document.getElementById("empty-state");

const editDialog = document.getElementById("edit-dialog");
const editForm = document.getElementById("edit-form");
const editInput = document.getElementById("edit-input");

const toast = document.getElementById("toast");

// Check required HTML elements
if (
    !taskForm ||
    !taskInput ||
    !taskList ||
    !emptyState ||
    !editDialog ||
    !editForm ||
    !editInput ||
    !toast
) {
    throw new Error("TaskFlow: Required HTML elements are missing.");
}

// LOAD TASKS FROM LOCAL STORAGE
function loadTasks() {
    try {
        const savedTasks = localStorage.getItem(STORAGE_KEY);

        if (!savedTasks) {
            return [];
        }

        const parsedTasks = JSON.parse(savedTasks);

        if (!Array.isArray(parsedTasks)) {
            return [];
        }

        return parsedTasks.filter(task =>
            task &&
            typeof task.id === "string" &&
            typeof task.text === "string" &&
            typeof task.completed === "boolean"
        );

    } catch (error) {
        console.error("Error loading tasks:", error);
        return [];
    }
}

// SAVE TASKS TO LOCAL STORAGE
function saveTasks() {
    try {
        localStorage.setItem(
            STORAGE_KEY,
            JSON.stringify(tasks)
        );

        return true;

    } catch (error) {
        console.error("Error saving tasks:", error);
        showToast("Unable to save tasks. Check browser storage.");
        return false;
    }
}

// GENERATE UNIQUE TASK ID
function createTaskId() {
    if (window.crypto && window.crypto.randomUUID) {
        return window.crypto.randomUUID();
    }

    return `task-${Date.now()}-${Math.random()
        .toString(16).slice(2)}`;
}

// CREATE TASK
function addTask(value) {
    const text = value.trim();
    const hint = document.getElementById("form-hint");

    if (!text) {
        if (hint) {
            hint.textContent = "Please enter a task.";
        }

        taskInput.focus();
        return;
    }

    const newTask = {
        id: createTaskId(),
        text: text,
        completed: false,
        createdAt: new Date().toISOString()
    };

    tasks.unshift(newTask);

    saveTasks();
    render();

    taskForm.reset();
    taskInput.focus();

    if (hint) {
        hint.textContent = "Task added successfully!";
    }

    showToast("Task added successfully");
}

// GET TASKS BASED ON FILTER
function getVisibleTasks() {
    if (currentFilter === "active") {
        return tasks.filter(task => !task.completed);
    }

    if (currentFilter === "completed") {
        return tasks.filter(task => task.completed);
    }

    return tasks;
}

// FORMAT TASK DATE
function formatDate(value) {
    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
        return "recently";
    }

    return new Intl.DateTimeFormat(undefined, {
        month: "short",
        day: "numeric"
    }).format(date);
}

// CREATE TASK ELEMENT DYNAMICALLY
function createTaskElement(task) {
    const item = document.createElement("li");

    item.className = `task-item ${
        task.completed ? "is-completed" : ""
    }`;

    // Completion Button
    const completeButton = document.createElement("button");

    completeButton.type = "button";
    completeButton.className = "complete-button";
    completeButton.dataset.action = "toggle";
    completeButton.dataset.id = task.id;

    completeButton.textContent = task.completed ? "✓" : "";

    completeButton.setAttribute(
        "aria-label",
        task.completed
            ? `Mark ${task.text} active`
            : `Complete ${task.text}`
    );

    completeButton.setAttribute(
        "aria-pressed",
        String(task.completed)
    );

    // Task Text
    const textContainer = document.createElement("div");
    textContainer.className = "task-text";

    textContainer.textContent = task.text;

    const meta = document.createElement("span");

    meta.className = "task-meta";
    meta.textContent = `Added ${formatDate(task.createdAt)}`;

    textContainer.appendChild(meta);

    // Task Actions
    const actions = document.createElement("div");
    actions.className = "task-actions";

    // Edit Button
    const editButton = document.createElement("button");

    editButton.type = "button";
    editButton.className = "icon";
    editButton.dataset.action = "edit";
    editButton.dataset.id = task.id;
    editButton.textContent = "✎";
    editButton.title = "Edit task";

    editButton.setAttribute(
        "aria-label",
        `Edit ${task.text}`
    );

    // Delete Button
    const deleteButton = document.createElement("button");

    deleteButton.type = "button";
    deleteButton.className = "icon delete-button";
    deleteButton.dataset.action = "delete";
    deleteButton.dataset.id = task.id;
    deleteButton.textContent = "⌫";
    deleteButton.title = "Delete task";

    deleteButton.setAttribute(
        "aria-label",
        `Delete ${task.text}`
    );

    actions.append(editButton, deleteButton);

    item.append(
        completeButton,
        textContainer,
        actions
    );

    return item;
}

// UPDATE STATISTICS
function updateStatistics(visible, active, completed) {
    document.getElementById("total-count").textContent =
        tasks.length;

    document.getElementById("active-count").textContent =
        active;

    document.getElementById("completed-count").textContent =
        completed;

    document.getElementById("all-filter-count").textContent =
        tasks.length;

    document.getElementById("active-filter-count").textContent =
        active;

    document.getElementById("completed-filter-count").textContent =
        completed;

    document.getElementById("visible-count").textContent =
        `${visible.length} ${
            visible.length === 1 ? "task" : "tasks"
        }`;
}

// UPDATE EMPTY STATE
function updateEmptyState(visible) {
    emptyState.hidden = visible.length > 0;

    if (visible.length > 0) {
        return;
    }

    const title = document.getElementById("empty-title");
    const description = document.getElementById("empty-description");

    if (!tasks.length) {
        title.textContent = "Nothing on your list yet";

        description.textContent =
            "Add your first task above and make a little progress today.";

    } else if (currentFilter === "active") {
        title.textContent = "All caught up!";

        description.textContent =
            "There are no active tasks right now.";

    } else {
        title.textContent = "No completed tasks yet";

        description.textContent =
            "Completed tasks will appear here.";
    }
}

// READ AND DISPLAY TASKS
function render() {
    const visible = getVisibleTasks();

    const active = tasks.filter(
        task => !task.completed
    ).length;

    const completed = tasks.length - active;

    taskList.replaceChildren(
        ...visible.map(createTaskElement)
    );

    updateStatistics(visible, active, completed);

    // Update active filter button
    document.querySelectorAll(".filter").forEach(button => {
        const selected =
            button.dataset.filter === currentFilter;

        button.classList.toggle("active", selected);

        button.setAttribute(
            "aria-pressed",
            String(selected)
        );
    });

    updateEmptyState(visible);
}

// UPDATE TASK COMPLETION
function toggleTask(id) {
    const task = tasks.find(
        item => item.id === id
    );

    if (!task) {
        return;
    }

    task.completed = !task.completed;

    saveTasks();
    render();

    showToast(
        task.completed
            ? "Task completed!"
            : "Task moved to active"
    );
}

// OPEN EDIT DIALOG
function openEditDialog(id) {
    const task = tasks.find(
        item => item.id === id
    );

    if (!task) {
        return;
    }

    editingTaskId = id;

    editInput.value = task.text;

    editDialog.showModal();

    editInput.focus();
    editInput.select();
}

// UPDATE TASK TEXT
function updateTask(id, value) {
    const task = tasks.find(
        item => item.id === id
    );

    const text = value.trim();

    if (!task || !text) {
        showToast("Please enter a valid task name.");
        return false;
    }

    task.text = text;

    saveTasks();
    render();

    showToast("Task updated successfully");

    return true;
}

// DELETE TASK
function deleteTask(id) {
    const exists = tasks.some(
        task => task.id === id
    );

    if (!exists) {
        return;
    }

    tasks = tasks.filter(
        task => task.id !== id
    );

    saveTasks();
    render();

    showToast("Task deleted successfully");
}

// CLEAR COMPLETED TASKS
function clearCompletedTasks() {
    const completedCount = tasks.filter(
        task => task.completed
    ).length;

    if (completedCount === 0) {
        showToast("No completed tasks to clear");
        return;
    }

    tasks = tasks.filter(
        task => !task.completed
    );

    saveTasks();
    render();

    showToast(
        `${completedCount} completed ${
            completedCount === 1 ? "task" : "tasks"
        } cleared`
    );
}

// DISPLAY TOAST NOTIFICATION
function showToast(message) {
    toast.textContent = message;

    toast.classList.add("show");

    clearTimeout(toastTimer);

    toastTimer = setTimeout(() => {
        toast.classList.remove("show");
    }, 2200);
}

// DISPLAY CURRENT DATE
function displayToday() {
    const now = new Date();

    document.getElementById("date-day").textContent =
        new Intl.DateTimeFormat(undefined, {
            day: "2-digit"
        }).format(now);

    document.getElementById("date-month").textContent =
        new Intl.DateTimeFormat(undefined, {
            month: "short"
        }).format(now);

    document.getElementById("today-label").textContent =
        new Intl.DateTimeFormat(undefined, {
            weekday: "long",
            month: "long",
            year: "numeric"
        }).format(now).toUpperCase();
}

// ADD TASK EVENT
taskForm.addEventListener("submit", event => {
    event.preventDefault();

    addTask(taskInput.value);
});

// EVENT DELEGATION FOR TASK ACTIONS
taskList.addEventListener("click", event => {
    const button = event.target.closest(
        "button[data-action]"
    );

    if (!button || !taskList.contains(button)) {
        return;
    }

    const action = button.dataset.action;
    const id = button.dataset.id;

    if (action === "toggle") {
        toggleTask(id);
    }

    if (action === "edit") {
        openEditDialog(id);
    }

    if (action === "delete") {
        deleteTask(id);
    }
});

// EVENT DELEGATION FOR FILTERS
document.querySelector(".filters").addEventListener(
    "click",
    event => {
        const button = event.target.closest(
            "button[data-filter]"
        );

        if (!button) {
            return;
        }

        currentFilter = button.dataset.filter;

        render();
    }
);

// CLEAR COMPLETED EVENT
document.getElementById("clear-completed").addEventListener(
    "click",
    clearCompletedTasks
);

// EDIT TASK FORM SUBMISSION
editForm.addEventListener("submit", event => {
    event.preventDefault();

    if (updateTask(editingTaskId, editInput.value)) {
        editDialog.close();
        editingTaskId = null;
    }
});

// CLOSE EDIT DIALOG
document.querySelectorAll(".close-dialog").forEach(button => {
    button.addEventListener("click", () => {
        editDialog.close();
        editingTaskId = null;
    });
});

// RESET EDITING STATE WHEN DIALOG CLOSES
editDialog.addEventListener("close", () => {
    editingTaskId = null;
});

// INITIALIZE APPLICATION
displayToday();
render();
```
