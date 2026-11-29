import { test, expect } from "@playwright/test";
test("calculates, preserves modes, hides columns, exports and clears", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("textbox", { name: "Хочет на руки" }).fill("10000000");
  await expect(page.getByText("10 213 198", { exact: false })).toBeVisible();
  await page.getByRole("button", { name: "Покупка", exact: true }).click();
  await expect(
    page.getByRole("textbox", { name: "Полный бюджет" }),
  ).toHaveValue("");
  await page.getByRole("textbox", { name: "Полный бюджет" }).fill("10000000");
  await page.reload();
  await expect(page.getByText("9 793 103", { exact: false })).toBeVisible();
  await page.getByRole("button", { name: "Столбцы" }).click();
  await page
    .getByRole("button", { name: "Для покупателя", exact: true })
    .click();
  await page.getByRole("button", { name: "Готово" }).click();
  await page
    .getByRole("button", { name: "Предпросмотр для клиента", exact: true })
    .click();
  await expect(page.locator(".client-report")).not.toContainText(
    "Комиссия продавца",
  );
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Сохранить PNG" }).click();
  expect((await download).suggestedFilename()).toBe("raschet-sdelki.png");
  page.on("dialog", (dialog) => dialog.accept());
  await page.getByRole("button", { name: "Очистить все данные" }).click();
  expect(
    await page.evaluate(() =>
      localStorage.getItem("real-estate-calculator-v1"),
    ),
  ).toBeNull();
});
for (const width of [320, 360, 375, 390, 414, 768, 1024, 1440]) {
  test(`responsive at ${width}`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/");
    await page
      .getByLabel("Имя клиента", { exact: false })
      .fill("ОченьДлинноеИмяБезПробелов".repeat(8));
    for (const mode of ["Продажа", "Покупка"]) {
      await page.getByRole("button", { name: mode, exact: true }).click();
      for (let i = 1; i < 10; i++)
        await page.getByRole("button", { name: "+ Добавить вариант" }).click();
      await expect(
        page.getByRole("button", { name: "+ Добавить вариант" }),
      ).toBeDisabled();
      for (const input of await page.locator(".money-field input").all())
        await input.fill(mode === "Продажа" ? "984939999,99" : "1015059999,99");
      await page
        .getByRole("button", { name: "Предпросмотр для клиента", exact: true })
        .click();
      await expect(page.locator(".client-report")).toBeVisible();
      await page.waitForTimeout(100);
      const overflow = await page
        .locator("body, #root, #root *:not(.sr-only)")
        .evaluateAll((nodes) =>
          nodes
            .filter(
              (n) => n.clientWidth > 0 && n.scrollWidth > n.clientWidth + 1,
            )
            .map((n) => n.tagName + "." + n.className),
        );
      expect(overflow).toEqual([]);
      await page.screenshot({
        path: `test-results/${width}-${mode}.png`,
        fullPage: true,
      });
      await page.getByRole("button", { name: "Столбцы" }).click();
      const boxes = page.locator(".settings-panel input[type=checkbox]");
      for (let i = 0; i < 7; i++) if (i !== 2) await boxes.nth(i).uncheck();
      await expect(boxes.nth(2)).toBeDisabled();
      await page.getByRole("button", { name: "Готово" }).click();
      await expect(page.locator(".editor")).toBeVisible();
      expect(
        await page
          .locator("body, #root, #root *:not(.sr-only)")
          .evaluateAll(
            (nodes) =>
              nodes.filter(
                (n) => n.clientWidth > 0 && n.scrollWidth > n.clientWidth + 1,
              ).length,
          ),
      ).toBe(0);
      await page.getByRole("button", { name: "Закрыть предпросмотр" }).click();
    }
  });
}

