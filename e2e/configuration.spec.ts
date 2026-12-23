import AxeBuilder from "@axe-core/playwright";
import { adminApi, expect, signIn, test } from "./fixtures";

const declaration = {
  format: "soaig/v1",
  services: [{ name: "orders", host: "orders.internal" }],
  routes: [{ name: "orders", service: "orders", paths: ["/orders"] }],
};

for (const colorScheme of ["light", "dark"] as const) {
  test(`finds the errors of the file before it is applied, ${colorScheme}`, async ({ page, workspace }) => {
    await adminApi("PUT", `/v1/workspaces/${workspace}/config`, { ...declaration, workspace });
    await page.emulateMedia({ colorScheme });
    await signIn(page);
    await page.goto(`w/${workspace}/+configuration`);
    const file = page.getByLabel("Declarative file");
    const review = page.getByRole("button", { name: "Review the changes" });
    const saved = await file.inputValue();

    await file.fill(saved.replace("host:", "host: a:"));
    await expect(page.getByText("Errors to fix: 1")).toBeVisible();
    await expect(review).toBeDisabled();

    await file.fill(saved.replace("service: orders", "service: nothing"));
    await expect(page.getByText("The service nothing does not exist.")).toBeVisible();
    const { violations } = await new AxeBuilder({ page }).analyze();
    expect(violations).toEqual([]);

    // The cursor is on the wrong line: what is typed there fixes it.
    const wrong = page.locator(".yaml-editor .wrong");
    await expect(wrong).toHaveText(/service: nothing/);
    await page.getByRole("button", { name: /^Line \d+$/ }).click();
    await page.keyboard.press("Shift+End");
    await page.keyboard.type("service: orders # fixed");
    await expect(page.getByText("No error found.")).toBeVisible();
    await expect(wrong).toHaveCount(0);
    await review.click();
    await expect(page.getByText("This file changes nothing.")).toBeVisible();
  });
}

test("keeps the letters under the cursor in a long file", async ({ page, workspace }) => {
  await signIn(page);
  await page.goto(`w/${workspace}/+configuration`);
  const file = page.getByLabel("Declarative file");
  const names = Array.from({ length: 200 }, (_, i) => `  - name: service-${i}\n    host: h`).join("\n");
  await file.fill(`services:\n${names}\n# ${"long ".repeat(60)}`);
  await file.press("Control+Home");
  await file.press("Control+End");
  // The field never scrolls by itself: its text stays above the one in color.
  const sizes = await file.evaluate(({ scrollTop, scrollLeft, scrollWidth, clientWidth }) => ({
    scrollTop,
    scrollLeft,
    hidden: scrollWidth - clientWidth,
  }));
  expect(sizes).toEqual({ scrollTop: 0, scrollLeft: 0, hidden: 0 });
  await expect(page.locator(".yaml-editor .line").last()).toBeInViewport();
});
