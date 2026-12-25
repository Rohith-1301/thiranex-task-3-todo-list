/*
 * TaskFlow — Thiranex Task 3
 * Demonstrates CRUD, DOM manipulation, event delegation,
 * localStorage persistence, and All / Active / Completed filters.
 */
"use strict";

const STORAGE_KEY = "taskflow_tasks_v1";
let tasks = loadTasks();
let currentFilter = "all";
let editingTaskId = null;
let toastTimer;

const taskForm = document.getElementById("task-form");
const taskInput = document.getElementById("task-input");
const taskList = document.getElementById("task-list");
const emptyState = document.getElementById("empty-state");
const editDialog = document.getElementById("edit-dialog");
const editForm = document.getElementById("edit-form");
const editInput = document.getElementById("edit-input");
const toast = document.getElementById("toast");

// READ saved data. A storage or JSON error safely falls back to an empty list.
function loadTasks() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    const parsed = saved ? JSON.parse(saved) : [];
    return Array.isArray(parsed) ? parsed.filter(task =>
      task && typeof task.id === "string" &&
      typeof task.text === "string" &&
      typeof task.completed === "boolean"
    ) : [];
  } catch (error) {
    console.error("Could not load tasks:", error);
    return [];
  }
}

// Persist the complete application state in the browser.
function saveTasks() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
  } catch (error) {
    console.error("Could not save tasks:", error);
    showToast("Could not save data in this browser.");
  }
}

function createTaskId() {
  return window.crypto?.randomUUID
    ? window.crypto.randomUUID()
    : `task-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

// CREATE
function addTask(value) {
  const text = value.trim();
  const hint = document.getElementById("form-hint");
  if (!text) {
    hint.textContent = "Please enter a task before adding it.";
    taskInput.focus();
    return;
  }
  tasks.unshift({ id: createTaskId(), text, completed: false, createdAt: new Date().toISOString() });
  saveTasks();
  render();
  taskForm.reset();
  taskInput.focus();
  hint.textContent = "Task added successfully.";
  showToast("Task added");
}

// Return tasks that match the current filter.
function getVisibleTasks() {
  if (currentFilter === "active") return tasks.filter(task => !task.completed);
  if (currentFilter === "completed") return tasks.filter(task => task.completed);
  return tasks;
}

function formatDate(value) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "recently" :
    new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric" }).format(date);
}

// Create each row with DOM methods; user text is inserted using textContent.
function createTaskElement(task) {
  const item = document.createElement("li");
  item.className = `task-item${task.completed ? " is-completed" : ""}`;

  const complete = document.createElement("button");
  complete.type = "button";
  complete.className = "complete-button";
  complete.dataset.action = "toggle";
  complete.dataset.id = task.id;
  complete.textContent = task.completed ? "✓" : "";
  complete.setAttribute("aria-label", task.completed ? `Mark ${task.text} active` : `Complete ${task.text}`);
  complete.setAttribute("aria-pressed", String(task.completed));

  const text = document.createElement("div");
  text.className = "task-text";
  text.textContent = task.text;
  const meta = document.createElement("span");
  meta.className = "task-meta";
  meta.textContent = `Added ${formatDate(task.createdAt)}`;
  text.appendChild(meta);

  const actions = document.createElement("div");
  actions.className = "task-actions";

  const edit = document.createElement("button");
  edit.type = "button";
  edit.className = "icon";
  edit.dataset.action = "edit";
  edit.dataset.id = task.id;
  edit.textContent = "✎";
  edit.title = "Edit task";
  edit.setAttribute("aria-label", `Edit ${task.text}`);

  const remove = document.createElement("button");
  remove.type = "button";
  remove.className = "icon delete-button";
  remove.dataset.action = "delete";
  remove.dataset.id = task.id;
  remove.textContent = "⌫";
  remove.title = "Delete task";
  remove.setAttribute("aria-label", `Delete ${task.text}`);

  actions.append(edit, remove);
  item.append(complete, text, actions);
  return item;
}

// READ / render the current state and refresh counters.
function render() {
  const visible = getVisibleTasks();
  const active = tasks.filter(task => !task.completed).length;
  const completed = tasks.length - active;
  taskList.replaceChildren(...visible.map(createTaskElement));

  document.getElementById("total-count").textContent = tasks.length;
  document.getElementById("active-count").textContent = active;
  document.getElementById("completed-count").textContent = completed;
  document.getElementById("all-filter-count").textContent = tasks.length;
  document.getElementById("active-filter-count").textContent = active;
  document.getElementById("completed-filter-count").textContent = completed;
  document.getElementById("visible-count").textContent = `${visible.length} ${visible.length === 1 ? "task" : "tasks"}`;

  document.querySelectorAll(".filter").forEach(button => {
    const selected = button.dataset.filter === currentFilter;
    button.classList.toggle("active", selected);
    button.setAttribute("aria-pressed", String(selected));
  });

  emptyState.hidden = visible.length > 0;
  if (!visible.length) {
    const title = document.getElementById("empty-title");
    const description = document.getElementById("empty-description");
    if (!tasks.length) {
      title.textContent = "Nothing on your list yet";
      description.textContent = "Add your first task above and make a little progress today.";
    } else if (currentFilter === "active") {
      title.textContent = "All caught up!";
      description.textContent = "There are no active tasks right now.";
    } else {
      title.textContent = "No completed tasks yet";
      description.textContent = "Completed tasks will appear here.";
    }
  }
}

// UPDATE: toggle completion state.
function toggleTask(id) {
  const task = tasks.find(item => item.id === id);
  if (!task) return;
  task.completed = !task.completed;
  saveTasks();
  render();
  showToast(task.completed ? "Task completed" : "Task moved to active");
}

// UPDATE: open the edit dialog.
function openEditDialog(id) {
  const task = tasks.find(item => item.id === id);
  if (!task) return;
  editingTaskId = id;
  editInput.value = task.text;
  editDialog.showModal();
  editInput.focus();
  editInput.select();
}

// UPDATE: apply edited text.
function updateTask(id, value) {
  const task = tasks.find(item => item.id === id);
  const text = value.trim();
  if (!task || !text) return false;
  task.text = text;
  saveTasks();
  render();
  showToast("Task updated");
  return true;
}

// DELETE
function deleteTask(id) {
  if (!tasks.some(task => task.id === id)) return;
  tasks = tasks.filter(task => task.id !== id);
  saveTasks();
  render();
  showToast("Task deleted");
}

function clearCompletedTasks() {
  const count = tasks.filter(task => task.completed).length;
  if (!count) return showToast("There are no completed tasks to clear");
  tasks = tasks.filter(task => !task.completed);
  saveTasks();
  render();
  showToast(`${count} completed ${count === 1 ? "task" : "tasks"} cleared`);
}

function showToast(message) {
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("show"), 2200);
}

function displayToday() {
  const now = new Date();
  document.getElementById("date-day").textContent =
    new Intl.DateTimeFormat(undefined, { day: "2-digit" }).format(now);
  document.getElementById("date-month").textContent =
    new Intl.DateTimeFormat(undefined, { month: "short" }).format(now);
  document.getElementById("today-label").textContent =
    new Intl.DateTimeFormat(undefined, { weekday: "long", month: "long", year: "numeric" })
      .format(now).toUpperCase();
}

// Form submission creates a task.
taskForm.addEventListener("submit", event => {
  event.preventDefault();
  addTask(taskInput.value);
});

// EVENT DELEGATION: one listener handles clicks on all dynamically-created task controls.
taskList.addEventListener("click", event => {
  const button = event.target.closest("button[data-action]");
  if (!button || !taskList.contains(button)) return;
  const { action, id } = button.dataset;
  if (action === "toggle") toggleTask(id);
  if (action === "edit") openEditDialog(id);
  if (action === "delete") deleteTask(id);
});

// Filter buttons share one delegated listener too.
document.querySelector(".filters").addEventListener("click", event => {
  const button = event.target.closest("button[data-filter]");
  if (!button) return;
  currentFilter = button.dataset.filter;
  render();
});

document.getElementById("clear-completed").addEventListener("click", clearCompletedTasks);

editForm.addEventListener("submit", event => {
  event.preventDefault();
  if (updateTask(editingTaskId, editInput.value)) {
    editDialog.close();
    editingTaskId = null;
  }
});

document.querySelectorAll(".close-dialog").forEach(button => {
  button.addEventListener("click", () => {
    editDialog.close();
    editingTaskId = null;
  });
});
editDialog.addEventListener("close", () => { editingTaskId = null; });

displayToday();
render();
