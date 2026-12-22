import { adminApi, expect, gatewaysUpToDate, signIn, test } from "./fixtures";

const GATEWAY = "http://localhost:8000";

const DOCUMENT = `
openapi: 3.1.0
info: { title: Health, version: 1.0.0 }
paths:
  /health:
    get:
      operationId: getHealth
      summary: Tells if the gateway works.
      responses: { "200": { description: Its state. } }
    delete:
      operationId: deleteHealth
      summary: Nobody should call it.
      responses: { "204": { description: Done. } }
`;

/** Calls a method of MCP, as an agent does once it knows the server. */
async function askMcp(url: string, method: string, params: object = {}) {
  const response = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json, text/event-stream",
      "MCP-Protocol-Version": "2025-11-25",
    },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }),
  });
  return response.ok ? (await response.json()).result : undefined;
}

test("offers an API to agents, from its OpenAPI document", async ({ page, workspace }) => {
  const url = `${GATEWAY}/${workspace}/mcp`;
  const objects = {
    format: "soaig/v1",
    workspace,
    // The gateway itself plays the API.
    services: [{ name: "health", host: "gateway", port: 8100 }],
    routes: [{ name: "health", service: "health", paths: [`/${workspace}`] }],
  };
  await adminApi("PUT", `/v1/workspaces/${workspace}/config`, objects);
  await signIn(page);

  await page.goto(`w/${workspace}/services/health`);
  await page.getByRole("link", { name: "Expose as MCP" }).click();
  const file = { name: "health.yaml", mimeType: "application/yaml", buffer: Buffer.from(DOCUMENT) };
  await page.getByLabel("OpenAPI file, in YAML or JSON").setInputFiles(file);
  await page.getByRole("button", { name: "Read the operations" }).click();
  await expect(page.getByRole("checkbox", { name: "getHealth", exact: true })).toBeChecked();
  await expect(page.getByRole("checkbox", { name: "deleteHealth", exact: true })).not.toBeChecked();
  await page.getByRole("checkbox", { name: "Interface of getHealth" }).check();
  await page.getByRole("button", { name: "Expose the selected tools (1)" }).click();
  await expect(page.getByText(`https://gateway.example.com/${workspace}/mcp`, { exact: true })).toBeVisible();

  const namesOfTheTools = async () =>
    (await askMcp(url, "tools/list"))?.tools.map(({ name }: { name: string }) => name);
  await expect.poll(namesOfTheTools, { timeout: 15_000 }).toEqual(["getHealth"]);
  await gatewaysUpToDate();
  expect(await askMcp(url, "tools/call", { name: "getHealth", arguments: {} })).toMatchObject({
    content: [{ type: "text" }],
  });

  const [resource] = (await askMcp(url, "resources/list")).resources;
  expect(resource).toMatchObject({ mimeType: "text/html;profile=mcp-app" });

  await page.getByRole("switch", { name: "Turn on health-mcp" }).click();
  await expect.poll(namesOfTheTools, { timeout: 15_000 }).toBeUndefined();
});
