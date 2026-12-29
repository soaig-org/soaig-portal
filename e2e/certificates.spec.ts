import { execFileSync } from "node:child_process";
import { adminApi, expect, signIn, test } from "./fixtures";

/** A certificate that signs itself, and its private key. */
function selfSigned(host: string) {
  const options = [
    "-x509",
    "-nodes",
    "-days",
    "30",
    "-subj",
    "/CN=Test CA",
    "-addext",
    `subjectAltName=DNS:${host}`,
  ];
  const key = ["-newkey", "ec", "-pkeyopt", "ec_paramgen_curve:P-256", "-keyout", "-", "-out", "-"];
  const pem = execFileSync("openssl", ["req", ...options, ...key], { encoding: "utf8", stdio: "pipe" });
  const start = pem.indexOf("-----BEGIN CERTIFICATE");
  return { privateKey: pem.slice(0, start), certificate: pem.slice(start) };
}

test("gives a certificate to a workspace", async ({ page, workspace }) => {
  const host = `${workspace}.example.com`;
  await adminApi("PUT", `/v1/workspaces/${workspace}`, { hosts: [host] });
  await signIn(page);
  await page.goto(`workspaces/${workspace}`);
  await page.getByRole("link", { name: "Certificates" }).click();
  await page.getByRole("button", { name: "Add a certificate" }).click();
  const { certificate, privateKey } = selfSigned(host);
  await page.getByLabel("Name", { exact: true }).fill("main");
  await page.getByLabel("Certificate file").setInputFiles({
    name: "shop.crt",
    mimeType: "application/x-pem-file",
    buffer: Buffer.from(certificate),
  });
  await page.getByRole("textbox", { name: "Private key" }).fill("wrong");
  await page.getByRole("dialog").getByRole("button", { name: "Save" }).click();
  await expect(page.getByRole("alert")).toContainText("must be a private key in PEM");
  await page.getByRole("textbox", { name: "Private key" }).fill(privateKey);
  await page.getByRole("dialog").getByRole("button", { name: "Save" }).click();
  await expect(page.getByRole("row", { name: new RegExp(`main ${host} Test CA`) })).toBeVisible();

  // Nothing is left for the automatic ones: the authority is not asked.
  await page.getByLabel("Obtain and renew them automatically").check();
  await page.getByRole("button", { name: "Save" }).first().click();
  await expect(page.getByText(`The certificates of ${workspace} are saved.`)).toBeVisible();

  await page.getByRole("button", { name: "Delete main" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Delete" }).click();
  await expect(page.getByText("None yet.")).toBeVisible();
});

test("asks for a certificate on both sides of the gateways", async ({ page, workspace }) => {
  const host = `${workspace}.example.com`;
  const { certificate, privateKey } = selfSigned("gateway.example.com");
  await adminApi("PUT", `/v1/workspaces/${workspace}`, { hosts: [host] });
  await signIn(page);

  // The one that the gateways show.
  await page.goto(`workspaces/${workspace}?tab=certificates`);
  await page.getByRole("button", { name: "Add a certificate" }).click();
  await page.getByLabel("Name", { exact: true }).fill("partner");
  await page.getByLabel("The services that check their clients").check();
  await page.getByRole("textbox", { name: "Certificate" }).fill(certificate);
  await page.getByRole("textbox", { name: "Private key" }).fill(privateKey);
  await page.getByRole("dialog").getByRole("button", { name: "Save" }).click();
  await expect(page.getByRole("row", { name: /^partner Services Test CA/ })).toBeVisible();
  await page.goto(`w/${workspace}/services/+new`);
  await page.getByLabel("Name", { exact: true }).fill("bank");
  await page.getByLabel("Protocol").selectOption("https");
  await page.getByLabel(/^Host/).fill("bank.example.com");
  await page.getByLabel(/^Client certificate/).fill("partner");
  await page.getByLabel(/^Authorities/).fill(certificate);
  await page.getByRole("button", { name: "Create" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "bank" })).toBeVisible();

  // The ones that they ask for.
  await page.goto(`workspaces/${workspace}?tab=certificates`);
  await page.getByRole("button", { name: "Delete partner" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Delete" }).click();
  await expect(page.getByRole("alert")).toContainText("A service of the workspace shows this certificate");
  await page.getByRole("dialog").getByRole("button", { name: "Cancel" }).click();
  await page.getByLabel("Only the clients that have a certificate").check();
  await page.getByRole("textbox", { name: "Authorities of the clients" }).fill(certificate);
  await page.getByRole("button", { name: "Save" }).last().click();
  await expect(page.getByText(`The certificates of ${workspace} are saved.`)).toBeVisible();
  const saved = await adminApi("GET", "/v1/workspaces");
  const { client_authorities } = saved.items.find(({ name }: { name: string }) => name === workspace);
  expect(client_authorities).toBe(certificate);
});
