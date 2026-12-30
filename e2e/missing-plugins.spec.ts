import AxeBuilder from "@axe-core/playwright";
import { expect, signIn, test } from "./fixtures";

test("the missing plugins are announced on every page, then in the marketplace", async ({ page }) => {
  // The control plane refuses to lose a plugin that is used: only an update of Soaig does it.
  await page.route("**/v1/installed-plugins", async (route) => {
    const response = await route.fetch();
    await route.fulfill({ response, json: { ...(await response.json()), missing: ["mock", "absent"] } });
  });
  await signIn(page);
  await expect(page.getByText("Plugins are missing: mock, absent.")).toBeVisible();
  const expectAccessible = async () => {
    for (const colorScheme of ["light", "dark"] as const) {
      await page.emulateMedia({ colorScheme });
      const { violations } = await new AxeBuilder({ page }).include("main .notice").analyze();
      expect(violations).toEqual([]);
    }
  };
  await expectAccessible();
  await page.getByRole("link", { name: "Install them" }).click();
  await expect(page.getByText("not in the marketplace, send it as a file")).toBeVisible();
  await expect(page.getByRole("button", { name: "Install them" })).toBeVisible();
  await expectAccessible();
});
