import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

const adminApi = process.env.SOAIG_ADMIN_URL ?? "http://localhost:8001";
const proxy = { "/v1": adminApi, "/schemas": adminApi };

/** The one of the control plane, so that the end-to-end tests run under it. */
const contentSecurityPolicy =
  "default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' data:; font-src 'self'; " +
  "connect-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'";

export default defineConfig({
  // The control plane serves the portal under this path.
  base: "/portal/",
  plugins: [react()],
  build: {
    // The licenses of the fonts and of the libraries go with each copy of them.
    license: { fileName: "licenses.md" },
    // Fonts and images stay files: the Content-Security-Policy only allows data: URLs for images.
    assetsInlineLimit: 0,
    // The first browsers with light-dark(). For older ones, the build would replace it by rules
    // that ignore the theme chosen in the portal.
    cssTarget: ["chrome123", "firefox120", "safari17.5"],
  },
  server: { port: 8002, strictPort: true, proxy },
  preview: {
    port: 8002,
    strictPort: true,
    proxy,
    headers: { "Content-Security-Policy": contentSecurityPolicy },
  },
  test: {
    environment: "jsdom",
    env: { BASE_URL: "/portal/" }, // Vitest ignores base.
    environmentOptions: { jsdom: { url: "http://localhost/portal/" } },
    include: ["src/**/*.test.{ts,tsx}"],
    setupFiles: ["src/testing/setup.ts"],
    restoreMocks: true,
    coverage: {
      include: ["src/**/*.{ts,tsx}"],
      // The entry point is covered by the end-to-end tests.
      exclude: ["src/main.tsx", "src/testing/**", "src/**/*.test.{ts,tsx}"],
      thresholds: { lines: 95, statements: 95, functions: 95, branches: 90 },
    },
  },
});
