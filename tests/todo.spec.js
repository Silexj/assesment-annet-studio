const { expect, test } = require("@playwright/test");

async function addTask(page, title) {
  await page.getByRole("textbox", { name: "Новая задача" }).fill(title);
  await page.getByRole("button", { name: "Добавить", exact: true }).click();
}

test.beforeEach(async ({ page }) => {
  await page.goto("./");
});

test("добавление, отметка и удаление сохраняются после перезагрузки", async ({ page }) => {
  const input = page.getByRole("textbox", { name: "Новая задача" });
  await input.fill("  Прочитать ТЗ  ");
  await input.press("Enter");
  await addTask(page, "Подготовить демо");

  const first = page.getByRole("checkbox", { name: "Прочитать ТЗ", exact: true });
  const second = page.getByRole("checkbox", { name: "Подготовить демо", exact: true });
  await first.check();
  await page.reload();

  await expect(page.getByRole("listitem")).toHaveCount(2);
  await expect(page.getByRole("checkbox").first()).toHaveAccessibleName("Прочитать ТЗ");
  await expect(first).toBeChecked();
  await expect(second).toBeVisible();
  await expect(second).not.toBeChecked();

  await first.uncheck();
  await page.getByRole("button", { name: "Удалить задачу «Подготовить демо»" }).click();
  await page.reload();
  await expect(first).toBeVisible();
  await expect(first).not.toBeChecked();
  await expect(second).toHaveCount(0);
});

test("пустое и пробельное названия не создают задачу", async ({ page }) => {
  const input = page.getByRole("textbox", { name: "Новая задача" });
  await input.press("Enter");
  await addTask(page, "   ");

  await expect(page.getByText("Пока нет задач")).toBeVisible();
  await expect(page.getByRole("listitem")).toHaveCount(0);
});

test("редактирование сохраняет статус и название, Escape отменяет правку", async ({ page }) => {
  await addTask(page, "Проверить");
  await page.getByRole("checkbox", { name: "Проверить" }).check();
  await page.getByRole("button", { name: "Изменить задачу «Проверить»" }).click();

  const dialog = page.getByRole("dialog", { name: "Изменить задачу" });
  const title = dialog.getByRole("textbox", { name: "Название задачи" });
  await expect(title).toBeFocused();
  await title.fill("   ");
  await title.press("Enter");
  await expect(dialog).toBeVisible();

  await title.fill("Проверить демо");
  await title.press("Enter");
  await expect(dialog).toBeHidden();
  await page.reload();
  const edited = page.getByRole("checkbox", { name: "Проверить демо" });
  await expect(edited).toBeChecked();

  await page.getByRole("button", { name: "Изменить задачу «Проверить демо»" }).click();
  await title.fill("Черновик");
  await title.press("Escape");
  await expect(dialog).toBeHidden();
  await expect(edited).toBeChecked();

  await page.getByRole("button", { name: "Изменить задачу «Проверить демо»" }).click();
  await title.fill("Другой черновик");
  await dialog.getByRole("button", { name: "Отмена" }).click();
  await expect(dialog).toBeHidden();
  await expect(edited).toBeChecked();
});

test("фильтры и счётчик отражают статус задач", async ({ page }) => {
  await addTask(page, "Прочитать ТЗ");
  await addTask(page, "Проверить демо");
  await page.getByRole("checkbox", { name: "Прочитать ТЗ" }).check();

  await page.getByRole("button", { name: "Активные", exact: true }).click();
  await expect(page.getByRole("listitem")).toHaveCount(1);
  await expect(page.getByRole("checkbox", { name: "Проверить демо" })).toBeVisible();

  await page.getByRole("button", { name: "Готовые", exact: true }).click();
  await expect(page.getByRole("listitem")).toHaveCount(1);
  await expect(page.getByRole("checkbox", { name: "Прочитать ТЗ" })).toBeChecked();

  await addTask(page, "Отправить ссылку");
  await expect(page.getByRole("button", { name: "Активные", exact: true })).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByRole("checkbox", { name: "Отправить ссылку" })).toBeVisible();
  await expect(page.getByText("Выполнено 1 из 3")).toBeVisible();

  await page.getByRole("button", { name: "Все", exact: true }).click();
  await expect(page.getByRole("listitem")).toHaveCount(3);
});

test("при работе с клавиатуры фокус остаётся в списке или возвращается к вводу", async ({ page }) => {
  await addTask(page, "Первая");
  await addTask(page, "Вторая");
  await page.getByRole("button", { name: "Активные", exact: true }).click();

  await page.getByRole("checkbox", { name: "Первая" }).press("Space");
  await expect(page.getByRole("checkbox", { name: "Вторая" })).toBeFocused();

  await page.getByRole("button", { name: "Удалить задачу «Вторая»" }).press("Enter");
  await expect(page.getByRole("textbox", { name: "Новая задача" })).toBeFocused();
  await expect(page.getByText("Нет активных задач")).toBeVisible();
});

test("длинная задача помещается на узком экране", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 720 });
  const title = "ДлинноеНазвание".repeat(12);
  await addTask(page, title);

  await expect(page.getByRole("checkbox", { name: title })).toBeVisible();
  await expect(page.getByRole("button", { name: `Удалить задачу «${title}»` })).toBeInViewport();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
});

test("задачи первой версии загружаются, а повреждённое хранилище восстанавливается", async ({ page }) => {
  const storageKey = "assesment-annet-studio.tasks";
  await page.evaluate((key) => {
    localStorage.setItem(key, JSON.stringify([{ text: "Старая задача", completed: true }]));
  }, storageKey);
  await page.reload();
  await expect(page.getByRole("checkbox", { name: "Старая задача" })).toBeChecked();

  await page.evaluate((key) => localStorage.setItem(key, "{bad json"), storageKey);
  await page.reload();
  await expect(page.getByText("Пока нет задач")).toBeVisible();
  await addTask(page, "Новая задача после ошибки");
  await page.reload();
  await expect(page.getByRole("checkbox", { name: "Новая задача после ошибки" })).toBeVisible();
});
