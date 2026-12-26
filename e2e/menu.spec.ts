import { expect, signIn, test } from "./fixtures";

test("the menu shows the entry of the current page, however low the window is", async ({ page }) => {
  await signIn(page);
  const last = page.getByRole("link", { name: "Audit log" });
  const version = page.locator(".version");
  await expect(version).toBeVisible();
  // The version covers the end of a menu that is higher than the window.
  const covered = async () => {
    const [entry, footer] = [await last.boundingBox(), await version.boundingBox()];
    return !entry || !footer || entry.y + entry.height > footer.y + 1;
  };

  await page.setViewportSize({ width: 1280, height: 800 });
  await expect.poll(covered).toBe(false);

  await page.setViewportSize({ width: 1280, height: 600 });
  await expect.poll(covered).toBe(true);
  await page.goto("audit");
  await expect.poll(covered).toBe(false);
});

test("the menu shrinks to its icons and leaves its room to the page", async ({ page }) => {
  await signIn(page);
  const width = async () => (await page.getByRole("main").boundingBox())?.width ?? 0;
  const before = await width();
  await page.getByRole("button", { name: "Reduce the menu" }).click();
  await expect.poll(width).toBeGreaterThan(before + 150);

  await page.reload();
  await page.getByRole("link", { name: "Audit log" }).click();
  await expect(page.getByRole("heading", { name: "Audit log" })).toBeVisible();
  await page.getByLabel("Workspace", { exact: true }).first().selectOption("default");
  await expect(page.getByRole("heading", { name: "Services" })).toBeVisible();
  await page.getByRole("button", { name: "Widen the menu" }).click();
  await expect.poll(width).toBe(before);
});

test("the portal goes full screen from the header", async ({ page }) => {
  await signIn(page);
  const isFull = () => page.evaluate(() => document.fullscreenElement === document.documentElement);
  await page.getByRole("button", { name: "Full screen" }).click();
  await expect.poll(isFull).toBe(true);
  await page.getByRole("button", { name: "Leave the full screen" }).click();
  await expect.poll(isFull).toBe(false);
});
