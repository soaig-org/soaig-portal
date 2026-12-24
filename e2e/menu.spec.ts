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
