import { defineConfig } from "@playwright/test";

/** Needs the stack of tools/stack.sh and a build of the portal. */
export default defineConfig({
  testDir: "e2e",
  // One control plane for everyone: tests follow each other.
  workers: 1,
  forbidOnly: Boolean(process.env.CI),
  use: { baseURL: "http://localhost:8002/portal/", trace: "retain-on-failure" },
  webServer: {
    command: "npx vite preview",
    url: "http://localhost:8002/portal/",
    reuseExistingServer: !process.env.CI,
  },
});
