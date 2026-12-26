import { expect, signIn, test } from "./fixtures";

test("the theme chosen in the portal wins over the one of the system", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "light" });
  await signIn(page);
  const backgrounds = () =>
    page.evaluate(() =>
      [":root", ".top-bar", ".sidebar"].map(
        (part) => getComputedStyle(document.querySelector(part) as Element).backgroundColor,
      ),
    );
  const light = await backgrounds();
  await page.getByLabel("Theme").selectOption("dark");
  const dark = await backgrounds();
  for (const [part, color] of light.entries()) {
    expect(dark[part]).not.toBe(color);
  }
});
