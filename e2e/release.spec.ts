import AxeBuilder from "@axe-core/playwright";
import { expect, signIn, test } from "./fixtures";

test("a newer release is announced until it is closed", async ({ page }) => {
  // The control plane of the tests is a development version, that never looks for a release.
  await page.route("**/v1/data-planes", async (route) => {
    const response = await route.fetch();
    const newer_release = { version: "9.0.0", url: "https://github.com/soaig-org/soaig-core/releases" };
    await route.fulfill({ response, json: { ...(await response.json()), newer_release } });
  });
  await signIn(page);
  const banner = page.getByRole("complementary", { name: "New version" });
  for (const colorScheme of ["light", "dark"] as const) {
    await page.emulateMedia({ colorScheme });
    await expect(banner).toBeVisible();
    const { violations } = await new AxeBuilder({ page }).include(".release-banner").analyze();
    expect(violations).toEqual([]);
  }
  await banner.getByRole("button", { name: "Close" }).click();
  await expect(banner).toBeHidden();
  await page.reload();
  await expect(page.getByText("Control plane").first()).toBeVisible();
  await expect(banner).toBeHidden();
});
