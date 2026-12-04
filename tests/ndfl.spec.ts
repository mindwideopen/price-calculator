import { test, expect } from "@playwright/test";
test("tax examples, duplicates, exempt and original calculator preserved", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("textbox", { name: "Хочет на руки" }).fill("10000000");
  await page
    .getByRole("button", { name: "НДФЛ при продаже", exact: true })
    .click();
  await page.getByLabel("Цена покупки, ₽", { exact: true }).fill("5000000");
  await page
    .getByLabel("Кадастровая стоимость, ₽", { exact: true })
    .fill("6000000");
  await page
    .getByLabel("Вариант 1 · Цена продажи, ₽", { exact: true })
    .fill("8000000");
  await expect(page.locator(".tax-feature .price").first()).toContainText(
    "402 000",
  );
  await page
    .getByRole("button", { name: "Дублировать вариант 1", exact: true })
    .click();
  await expect(
    page.getByLabel("Вариант 2 · Цена продажи, ₽", { exact: true }),
  ).toHaveValue("8 000 000");
  await page
    .getByLabel("Вариант 2 · Цена продажи, ₽", { exact: true })
    .fill("5000000");
  await expect(page.locator(".tax-feature")).toContainText("130 000");
  await page.getByRole("button", { name: "Отчёт НДФЛ для клиента" }).click();
  await expect(page.locator(".tax-report input")).toHaveCount(0);
  await expect(page.locator(".tax-report")).toContainText("402 000");
  await page.getByRole("button", { name: "Да", exact: true }).click();
  for (const node of await page.locator(".tax-report .price").all())
    await expect(node).toContainText("0 ₽");
  await page
    .getByRole("button", { name: "Стоимость сделки", exact: true })
    .click();
  await expect(
    page.getByRole("textbox", { name: "Хочет на руки" }),
  ).toHaveValue("10 000 000");
});
for (const width of [320, 360, 375, 390, 414, 768, 1024, 1440])
  test(`tax responsive ${width}`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/");
    await page
      .getByRole("button", { name: "НДФЛ при продаже", exact: true })
      .click();
    await page.getByLabel("Цена покупки, ₽", { exact: true }).fill("5000000");
    await page
      .getByLabel("Вариант 1 · Цена продажи, ₽", { exact: true })
      .fill("10000000");
    await expect(page.locator(".tax-feature")).toContainText(
      "Неизвестная стоимость не считается нулевой",
    );
    await page
      .getByLabel("Кадастровая стоимость, ₽", { exact: true })
      .fill("6000000");
    for (let i = 1; i < 10; i++)
      await page
        .getByRole("button", { name: "Дублировать вариант 1", exact: true })
        .click();
    await expect(
      page.getByRole("button", { name: "+ Добавить вариант НДФЛ" }),
    ).toBeDisabled();
    await page.getByText("Столбцы НДФЛ", { exact: true }).click();
    await page
      .locator(".tax-settings")
      .getByRole("button", { name: "Показать все", exact: true })
      .click();
    await page.getByText("Столбцы НДФЛ", { exact: true }).click();
    await page.getByRole("button", { name: "Отчёт НДФЛ для клиента" }).click();
    await expect(page.locator(".tax-report")).toContainText("702 000");
    await page.waitForTimeout(150);
    expect(
      await page
        .locator("body, #root, #root *:not(.sr-only)")
        .evaluateAll((nodes) =>
          nodes
            .filter(
              (n) => n.clientWidth > 0 && n.scrollWidth > n.clientWidth + 1,
            )
            .map((n) => n.tagName + "." + n.className),
        ),
    ).toEqual([]);
    await page.screenshot({
      path: `test-results/tax-${width}.png`,
      fullPage: true,
    });
    await page.getByText("Столбцы НДФЛ", { exact: true }).click();
    const boxes = page.locator(".tax-settings input");
    for (let i = 0; i < 12; i++) if (i !== 9) await boxes.nth(i).uncheck();
    await expect(boxes.nth(9)).toBeDisabled();
    await expect(page.locator(".tax-report")).not.toContainText(
      "Эффективная ставка",
    );
    await page
      .getByRole("button", { name: "Удалить вариант 1", exact: true })
      .click();
    await expect(
      page.getByRole("button", { name: "+ Добавить вариант НДФЛ" }),
    ).toBeEnabled();
  });
