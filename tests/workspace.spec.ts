import { test, expect } from "@playwright/test";
test("learner journey and fault", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: "Catalogue" }).click();
  await page.getByLabel("Search labs").fill("database sharding");
  await page.getByText("Database sharding", { exact: true }).click();
  await page.getByRole("link", { name: "Open sharding lab" }).click();
  const start = page.getByRole("button", { name: "Run experiment" });
  await page.getByLabel("Duration (s)").fill("10");
  await start.click();
  await expect(page.getByRole("button", { name: "Cancel run" })).toBeVisible();
  await expect(start).toBeEnabled({ timeout: 20000 });
  await page.getByLabel("Shards", { exact: true }).selectOption("2");
  await page.getByLabel("Table partitioning").check();
  await page.getByLabel("Distributed cache").check();
  await start.click();
  await page.getByRole("button", { name: "Stop shard 0" }).click();
  await expect(page.getByText(/shard restored after/).first()).toBeVisible({
    timeout: 10000,
  });
  await expect(start).toBeEnabled({ timeout: 15000 });
  await page.getByRole("button", { name: "Challenge" }).click();
  await page.getByLabel("Learning stage").selectOption("2");
  await page.getByRole("button", { name: "Plain editor" }).click();
  await page
    .getByLabel("Routing code")
    .fill(
      "function route(customerId: bigint, shardCount: number): number {return Number(customerId % BigInt(shardCount));}",
    );
  await page.getByRole("button", { name: "Run tests" }).click();
  await expect(page.getByText(/Your router is selected/)).toBeVisible();
  await page.getByRole("link", { name: "History" }).click();
  await page.reload();
  await expect(page.getByText("Run A", { exact: false }).first()).toBeVisible();
  await expect(page.getByRole("link", { name: "CSV" }).first()).toHaveAttribute(
    "href",
    /export/,
  );
});
for (const width of [390, 1440])
  test("themes, focus and overflow " + width, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/");
    await page.getByRole("link", { name: "Open sharding lab" }).click();
    for (const theme of ["light", "dark"]) {
      const button = page.getByRole("button", {
        name: "Switch to " + theme + " theme",
      });
      await button.hover();
      await button.focus();
      await expect(button).toBeFocused();
      await button.press("Enter");
      await expect(page.locator(".shell")).toHaveAttribute("data-theme", theme);
      await expect(
        page.getByRole("button", { name: "Stop shard 0" }),
      ).toBeDisabled();
      await expect(
        page.getByRole("button", { name: "Architecture" }),
      ).toHaveAttribute("aria-pressed", "true");
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= window.innerWidth,
        ),
      ).toBe(true);
      await page.screenshot({
        path: test.info().outputPath(theme + ".png"),
        fullPage: true,
      });
    }
  });
