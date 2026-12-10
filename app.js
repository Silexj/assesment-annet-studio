const storageKey = "assesment-annet-studio.tasks";
const form = document.querySelector("#task-form");
const input = document.querySelector("#task-input");
const list = document.querySelector("#task-list");
const emptyState = document.querySelector("#empty-state");
const storageStatus = document.querySelector("#storage-status");
const taskTemplate = document.querySelector("#task-template");
const tasks = loadTasks();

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

function updateEmptyState() {
  list.hidden = tasks.length === 0;
  emptyState.hidden = !list.hidden;
}

function appendTask(task) {
  const row = taskTemplate.content.firstElementChild.cloneNode(true);
  const checkbox = row.querySelector("input");
  const deleteButton = row.querySelector("button");

  row.querySelector(".task-text").textContent = task.text;
  checkbox.checked = task.completed;
  deleteButton.setAttribute("aria-label", `Удалить задачу «${task.text}»`);

  checkbox.addEventListener("change", () => {
    task.completed = checkbox.checked;
    saveTasks();
  });

  deleteButton.addEventListener("click", () => {
    const nextRow = row.nextElementSibling ?? row.previousElementSibling;
    tasks.splice(tasks.indexOf(task), 1);
    row.remove();
    updateEmptyState();
    saveTasks();
    (nextRow?.querySelector("button") ?? input).focus();
  });

  list.append(row);
}

form.addEventListener("submit", (event) => {
  event.preventDefault();
  const text = input.value.trim();
  input.value = "";
  input.focus();

  if (!text) {
    return;
  }

  const task = { text, completed: false };
  tasks.push(task);
  appendTask(task);
  updateEmptyState();
  saveTasks();
});

tasks.forEach(appendTask);
updateEmptyState();
