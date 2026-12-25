"use strict";

const STORAGE_KEY = "taskflow.tasks.v1";

const $ = selector => document.querySelector(selector);

const taskForm = $("#task-form");
const taskInput = $("#task-input");
const taskDate = $("#task-date");
const taskList = $("#task-list");

const editDialog = $("#edit-dialog");
const editForm = $("#edit-form");
const editInput = $("#edit-input");
const editDate = $("#edit-date");

let currentFilter = "all";
let editingId = null;
let tasks = loadTasks();

let toastTimer;


// CREATE SAMPLE TASKS

function getSampleTasks() {
    const today = new Date();

    function dateAfter(days) {
        const date = new Date(today);
        date.setDate(date.getDate() + days);

        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, "0");
        const day = String(date.getDate()).padStart(2, "0");

        return `${year}-${month}-${day}`;
    }

    return [
        {
            id: makeId(),
            text: "Complete Thiranex internship Task 3",
            dueDate: dateAfter(1),
            completed: false,
            createdAt: today.toISOString()
        },
        {
            id: makeId(),
            text: "Practice JavaScript DOM manipulation",
            dueDate: dateAfter(2),
            completed: false,
            createdAt: today.toISOString()
        },
        {
            id: makeId(),
            text: "Review HTML and CSS fundamentals",
            dueDate: dateAfter(3),
            completed: true,
            createdAt: today.toISOString()
        },
        {
            id: makeId(),
            text: "Learn localStorage and JSON",
            dueDate: dateAfter(4),
            completed: false,
            createdAt: today.toISOString()
        },
        {
            id: makeId(),
            text: "Upload project to GitHub",
            dueDate: dateAfter(5),
            completed: false,
            createdAt: today.toISOString()
        }
    ];
}


// GENERATE UNIQUE ID

function makeId() {
    if (window.crypto && crypto.randomUUID) {
        return crypto.randomUUID();
    }

    return Date.now() + "-" + Math.random().toString(16).slice(2);
}


// LOAD TASKS

function loadTasks() {
    try {
        const saved = localStorage.getItem(STORAGE_KEY);

        if (saved !== null) {
            const parsed = JSON.parse(saved);

            if (Array.isArray(parsed)) {
                return parsed.filter(task =>
                    task &&
                    typeof task.id === "string" &&
                    typeof task.text === "string" &&
                    typeof task.completed === "boolean"
                );
            }
        }

        const samples = getSampleTasks();
        localStorage.setItem(STORAGE_KEY, JSON.stringify(samples));

        return samples;

    } catch (error) {
        console.error("Could not load tasks:", error);
        return getSampleTasks();
    }
}


// SAVE TASKS

function saveTasks() {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
    } catch (error) {
        console.error("Could not save tasks:", error);
        showToast("Could not save tasks in this browser.");
    }
}


// DISPLAY DATE

function updateTodayDate() {
    const today = new Date();

    $("#today-day").textContent = today.getDate();

    $("#today-month").textContent =
        today.toLocaleDateString(undefined, { month: "short" });
}


// FORMAT DUE DATE

function formatDate(value) {
    if (!value) return "";

    const date = new Date(value + "T00:00:00");

    if (Number.isNaN(date.getTime())) return "";

    return date.toLocaleDateString(undefined, {
        day: "numeric",
        month: "short",
        year: "numeric"
    });
}


// CHECK OVERDUE

function isOverdue(task) {
    if (!task.dueDate || task.completed) return false;

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    return new Date(task.dueDate + "T00:00:00") < today;
}


// NOTIFICATION

function showToast(message) {
    const toast = $("#toast");

    toast.textContent = message;
    toast.classList.add("show");

    clearTimeout(toastTimer);

    toastTimer = setTimeout(() => {
        toast.classList.remove("show");
    }, 2200);
}


// CREATE TASK HTML ELEMENT

function createTaskElement(task) {
    const item = document.createElement("li");

    item.className = "task-item" +
        (task.completed ? " is-completed" : "");

    item.dataset.id = task.id;

    const completeButton = document.createElement("button");
    completeButton.type = "button";
    completeButton.className = "complete-button";
    completeButton.dataset.action = "toggle";
    completeButton.textContent = task.completed ? "✓" : "";
    completeButton.setAttribute("aria-label", "Toggle task completion");

    const content = document.createElement("div");
    content.className = "task-content";

    const text = document.createElement("div");
    text.className = "task-text";
    text.textContent = task.text;

    content.appendChild(text);

    if (task.dueDate) {
        const meta = document.createElement("small");

        meta.className = "task-meta" +
            (isOverdue(task) ? " overdue" : "");

        meta.textContent =
            (isOverdue(task) ? "Overdue · " : "Due · ") +
            formatDate(task.dueDate);

        content.appendChild(meta);
    }

    const actions = document.createElement("div");
    actions.className = "task-actions";

    const editButton = document.createElement("button");
    editButton.type = "button";
    editButton.className = "icon";
    editButton.dataset.action = "edit";
    editButton.textContent = "✎";
    editButton.setAttribute("aria-label", "Edit task");

    const deleteButton = document.createElement("button");
    deleteButton.type = "button";
    deleteButton.className = "icon delete-button";
    deleteButton.dataset.action = "delete";
    deleteButton.textContent = "×";
    deleteButton.setAttribute("aria-label", "Delete task");

    actions.append(editButton, deleteButton);

    item.append(completeButton, content, actions);

    return item;
}


// RENDER APPLICATION

function render() {
    const total = tasks.length;
    const completed = tasks.filter(task => task.completed).length;
    const active = total - completed;

    $("#total-count").textContent = total;
    $("#active-count").textContent = active;
    $("#completed-count").textContent = completed;

    $("#task-summary").textContent =
        total + (total === 1 ? " task" : " tasks");

    $("#all-count").textContent = total;
    $("#filter-active-count").textContent = active;
    $("#filter-completed-count").textContent = completed;

    $("#clear-completed").disabled = completed === 0;

    document.querySelectorAll(".filter").forEach(button => {
        const selected = button.dataset.filter === currentFilter;

        button.classList.toggle("active", selected);
        button.setAttribute("aria-pressed", String(selected));
    });

    const visibleTasks = tasks.filter(task => {
        if (currentFilter === "active") return !task.completed;
        if (currentFilter === "completed") return task.completed;
        return true;
    });

    taskList.replaceChildren();

    visibleTasks.forEach(task => {
        taskList.appendChild(createTaskElement(task));
    });

    const empty = $("#empty-state");
    empty.hidden = visibleTasks.length !== 0;

    if (total === 0) {
        empty.querySelector("h3").textContent = "Your list is clear";
        empty.querySelector("p").textContent =
            "Add your first task above to get started.";
    } else if (visibleTasks.length === 0) {
        empty.querySelector("h3").textContent = "No tasks in this view";
        empty.querySelector("p").textContent =
            "Try another filter to see your tasks.";
    }
}


// ADD TASK

taskForm.addEventListener("submit", event => {
    event.preventDefault();

    const text = taskInput.value.trim();

    if (!text) {
        taskInput.focus();
        return;
    }

    tasks.unshift({
        id: makeId(),
        text,
        dueDate: taskDate.value,
        completed: false,
        createdAt: new Date().toISOString()
    });

    saveTasks();

    taskForm.reset();
    currentFilter = "all";

    render();
    taskInput.focus();

    showToast("Task added successfully!");
});


// TASK EVENT DELEGATION

taskList.addEventListener("click", event => {
    const button = event.target.closest("button[data-action]");

    if (!button) return;

    const item = button.closest(".task-item");
    if (!item) return;

    const task = tasks.find(t => t.id === item.dataset.id);
    if (!task) return;

    const action = button.dataset.action;

    if (action === "toggle") {
        task.completed = !task.completed;
        saveTasks();
        render();
    }

    if (action === "delete") {
        tasks = tasks.filter(t => t.id !== task.id);

        saveTasks();
        render();

        showToast("Task deleted.");
    }

    if (action === "edit") {
        editingId = task.id;

        editInput.value = task.text;
        editDate.value = task.dueDate || "";

        editDialog.showModal();
        editInput.focus();
    }
});


// FILTER TASKS

document.querySelectorAll(".filter").forEach(button => {
    button.addEventListener("click", () => {
        currentFilter = button.dataset.filter;
        render();
    });
});


// CLEAR COMPLETED TASKS

$("#clear-completed").addEventListener("click", () => {
    const count = tasks.filter(t => t.completed).length;

    if (!count) return;

    tasks = tasks.filter(t => !t.completed);

    saveTasks();
    render();

    showToast("Completed tasks cleared.");
});


// EDIT TASK

editForm.addEventListener("submit", event => {
    event.preventDefault();

    const text = editInput.value.trim();

    if (!text || !editingId) return;

    const task = tasks.find(t => t.id === editingId);

    if (task) {
        task.text = text;
        task.dueDate = editDate.value;

        saveTasks();
        render();

        showToast("Task updated.");
    }

    editDialog.close();
    editingId = null;
});


// CLOSE EDIT DIALOG

function closeDialog() {
    editDialog.close();
    editingId = null;
}

$("#cancel-edit").addEventListener("click", closeDialog);

editDialog.addEventListener("click", event => {
    if (event.target === editDialog) {
        closeDialog();
    }
});


// INITIALIZE

updateTodayDate();
render();
