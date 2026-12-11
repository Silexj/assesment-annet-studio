const storageKey = "assesment-annet-studio.tasks";
const form = document.querySelector("#task-form");
const input = document.querySelector("#task-input");
const list = document.querySelector("#task-list");
const filters = document.querySelectorAll("[data-filter]");
const summary = document.querySelector("#task-summary");
const emptyState = document.querySelector("#empty-state");
const storageStatus = document.querySelector("#storage-status");
const taskTemplate = document.querySelector("#task-template");
const editDialog = document.querySelector("#edit-dialog");
const editForm = document.querySelector("#edit-form");
const editInput = document.querySelector("#edit-input");
const tasks = loadTasks();
let activeFilter = "all";
let editingTask;

const emptyMessages = {
  all: "Пока нет задач",
  active: "Нет активных задач",
  completed: "Нет выполненных задач",
};

function loadTasks() {
  try {
    const savedTasks = JSON.parse(localStorage.getItem(storageKey));
    if (Array.isArray(savedTasks)) {
      return savedTasks.filter((task) => (
        typeof task?.text === "string" && typeof task.completed === "boolean"
      ));
    }
  } catch {
    return [];
  }

  return [];
}

function saveTasks() {
  try {
    localStorage.setItem(storageKey, JSON.stringify(tasks));
    storageStatus.textContent = "";
  } catch {
    storageStatus.textContent = "Не удалось сохранить задачи в браузере.";
  }
}

function updateList() {
  let visibleCount = 0;
  let completedCount = 0;

  // Rows follow the same order as the tasks array, including filtered rows.
  tasks.forEach((task, index) => {
    const visible = activeFilter === "all" || task.completed === (activeFilter === "completed");
    list.children[index].hidden = !visible;
    if (visible) visibleCount += 1;
    if (task.completed) completedCount += 1;
  });

  list.hidden = visibleCount === 0;
  emptyState.hidden = !list.hidden;
  emptyState.textContent = tasks.length ? emptyMessages[activeFilter] : emptyMessages.all;
  summary.textContent = `Выполнено ${completedCount} из ${tasks.length}`;
}

function selectFilter(filter) {
  activeFilter = filter;
  for (const button of filters) {
    button.setAttribute("aria-pressed", String(button.dataset.filter === filter));
  }
  updateList();
}

function readTaskText(field) {
  const text = field.value.trim();
  if (!text) {
    field.setCustomValidity("Введите название задачи.");
    field.reportValidity();
  }
  return text;
}

function updateTaskText(row, text) {
  row.querySelector(".task-text").textContent = text;
  row.querySelector(".edit-button").setAttribute("aria-label", `Изменить задачу «${text}»`);
  row.querySelector(".delete-button").setAttribute("aria-label", `Удалить задачу «${text}»`);
}

function focusNearby(row, selector) {
  const visibleRows = [...list.children].filter((item) => item === row || !item.hidden);
  const index = visibleRows.indexOf(row);
  const nextRow = visibleRows[index + 1] ?? visibleRows[index - 1];
  (nextRow?.querySelector(selector) ?? input).focus();
}

function appendTask(task) {
  const row = taskTemplate.content.firstElementChild.cloneNode(true);
  const checkbox = row.querySelector("input");

  updateTaskText(row, task.text);
  checkbox.checked = task.completed;

  checkbox.addEventListener("change", () => {
    task.completed = checkbox.checked;
    updateList();
    if (row.hidden) focusNearby(row, "input");
    saveTasks();
  });

  row.querySelector(".edit-button").addEventListener("click", () => {
    editingTask = { task, row };
    editInput.value = task.text;
    editInput.setCustomValidity("");
    editDialog.showModal();
    editInput.select();
  });

  row.querySelector(".delete-button").addEventListener("click", () => {
    focusNearby(row, ".delete-button");
    tasks.splice(tasks.indexOf(task), 1);
    row.remove();
    updateList();
    saveTasks();
  });

  list.append(row);
}

for (const button of filters) {
  button.addEventListener("click", () => selectFilter(button.dataset.filter));
}

for (const field of [input, editInput]) {
  field.addEventListener("input", () => field.setCustomValidity(""));
}

form.addEventListener("submit", (event) => {
  event.preventDefault();
  const text = readTaskText(input);
  if (!text) return;

  const task = { text, completed: false };
  tasks.push(task);
  appendTask(task);
  selectFilter(activeFilter === "completed" ? "active" : activeFilter);
  saveTasks();
  input.value = "";
  input.focus();
});

editForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const text = readTaskText(editInput);
  if (!text) return;

  editingTask.task.text = text;
  updateTaskText(editingTask.row, text);
  saveTasks();
  editDialog.close();
});

document.querySelector("#cancel-edit").addEventListener("click", () => editDialog.close());
editDialog.addEventListener("close", () => {
  editingTask = undefined;
});

tasks.forEach(appendTask);
updateList();
