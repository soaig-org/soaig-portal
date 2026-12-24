import manifest from "../package.json" with { type: "json" };
import { expect, test } from "./fixtures";

test("the build comes with the licenses of its libraries and fonts", async ({ request }) => {
  const response = await request.get("/portal/licenses.md");
  const licenses = await response.text();
  for (const name of Object.keys(manifest.dependencies)) expect(licenses).toContain(`## ${name} - `);
  expect(licenses).toContain("SIL OPEN FONT LICENSE");
});
