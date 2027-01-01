import { execFileSync } from "node:child_process";
import { createPrivateKey, X509Certificate } from "node:crypto";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import AxeBuilder from "@axe-core/playwright";
import type { Page } from "@playwright/test";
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

/** The revocation list of an authority that revoked nothing yet. */
function revocations(certificate: string, privateKey: string) {
  const folder = mkdtempSync(join(tmpdir(), "soaig-"));
  const settings =
    "[ca]\ndefault_ca=a\n[a]\ndatabase=index\ncrlnumber=number\ndefault_md=sha256\ndefault_crl_days=1\n";
  try {
    for (const [name, content] of Object.entries({
      settings,
      index: "",
      number: "01\n",
      certificate,
      privateKey,
    }))
      writeFileSync(join(folder, name), content);
    const files = ["-config", "settings", "-cert", "certificate", "-keyfile", "privateKey"];
    return execFileSync("openssl", ["ca", "-gencrl", ...files], {
      cwd: folder,
      encoding: "utf8",
      stdio: "pipe",
    });
  } finally {
    rmSync(folder, { recursive: true });
  }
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
  const list = revocations(certificate, privateKey);
  await page.getByRole("textbox", { name: "Revoked certificates" }).fill(list);
  await page.getByRole("button", { name: "Save" }).last().click();
  await expect(page.getByText(`The certificates of ${workspace} are saved.`)).toBeVisible();
  const saved = await adminApi("GET", "/v1/workspaces");
  const { client_authorities, client_revocations } = saved.items.find(
    ({ name }: { name: string }) => name === workspace,
  );
  expect(client_authorities).toBe(certificate);
  expect(client_revocations).toBe(list);
});

async function checkAccessibility(page: Page) {
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations).toEqual([]);
}

test("signs the certificate of a client, asks for it, then revokes it", async ({ page, workspace }) => {
  await adminApi("PUT", `/v1/workspaces/${workspace}`, { hosts: [`${workspace}.example.com`] });
  await signIn(page);
  await page.goto(`workspaces/${workspace}?tab=certificates`);
  await page.getByRole("button", { name: "Create the authority", exact: true }).click();
  await page.getByRole("button", { name: "Create a certificate for a client" }).click();
  await page.getByRole("dialog").getByLabel("Name").fill("partner");
  await page.getByRole("dialog").getByRole("button", { name: "Create", exact: true }).click();
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Download partner.pem" }).click();
  const content = readFileSync(await (await download).path(), "utf8");
  expect(new X509Certificate(content).checkPrivateKey(createPrivateKey(content))).toBe(true);
  await checkAccessibility(page);
  await page.getByRole("button", { name: "I have saved it" }).click();

  await page.getByRole("button", { name: "Ask for a certificate" }).click();
  await expect(page.getByText("The gateways do not ask for these certificates yet.")).toBeHidden();
  await expect(page.getByLabel("Only the clients that have a certificate")).toBeChecked();
  await page.getByRole("button", { name: /^Revoke partner/ }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Revoke" }).click();
  await expect(page.getByText(/^Revoked on/)).toBeVisible();
  await checkAccessibility(page);

  // Every certificate goes with the authority that signed it.
  await page.getByRole("button", { name: "Replace the authority" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Replace" }).click();
  await expect(page.getByText(/^Revoked on/)).toBeHidden();
  await expect(page.getByLabel("Only the clients that have a certificate")).toBeChecked();
});

test("signs the certificate of a server, and lets it renew the next ones", async ({ page, workspace }) => {
  const service = `/v1/workspaces/${workspace}/services/orders`;
  await adminApi("PUT", service, { name: "orders", host: "orders.internal" });
  await signIn(page);
  await page.goto(`workspaces/${workspace}?tab=certificates`);
  await page.getByRole("button", { name: "Create the authority of the servers" }).click();
  const dialog = page.getByRole("dialog");

  await page.getByRole("button", { name: "Create a certificate for a server" }).click();
  await dialog.getByRole("button", { name: "Create", exact: true }).click();
  const download = page.waitForEvent("download");
  await dialog.getByRole("button", { name: "Download orders.pem" }).click();
  const content = readFileSync(await (await download).path(), "utf8");
  const certificate = new X509Certificate(content);
  expect(certificate.checkPrivateKey(createPrivateKey(content))).toBe(true);
  expect(certificate.checkHost("orders.internal")).toBe("orders.internal");
  await checkAccessibility(page);
  await dialog.getByRole("button", { name: "I have saved it" }).click();

  await page.getByRole("button", { name: "Renew automatically" }).click();
  await dialog.getByRole("button", { name: "Create the access" }).click();
  const path = `/acme/${workspace}/orders/directory`;
  await expect(dialog.getByRole("definition").first()).toContainText(path);
  // The address leads to the ACME server of the control plane.
  expect(await adminApi("GET", path)).toMatchObject({ meta: { externalAccountRequired: true } });
  await checkAccessibility(page);
  await dialog.getByRole("button", { name: "I have copied it" }).click();

  await page.getByRole("link", { name: "orders", exact: true }).click();
  await page.getByLabel("Protocol").selectOption("https");
  await page.getByRole("checkbox", { name: "Workspace authority" }).check();
  await page.getByRole("button", { name: "Save" }).click();
  await expect.poll(async () => (await adminApi("GET", service)).workspace_authority).toBe(true);

  await page.goto(`workspaces/${workspace}?tab=certificates`);
  await page.getByRole("button", { name: /^Revoke orders/ }).click();
  await dialog.getByRole("button", { name: "Revoke" }).click();
  await expect(page.getByText(/^Revoked on/)).toBeVisible();
  await expect(page.getByText("These services do not accept")).toBeHidden();
  await checkAccessibility(page);
});
