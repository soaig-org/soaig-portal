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
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByText(`The certificates of ${workspace} are saved.`)).toBeVisible();

  await page.getByRole("button", { name: "Delete main" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Delete" }).click();
  await expect(page.getByText("None yet.")).toBeVisible();
});
