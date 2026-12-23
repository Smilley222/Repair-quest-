import { defineConfig } from "@playwright/test";

declare const process: { env: Record<string, string | undefined> };

const port = 4173;

export default defineConfig({
  testDir: "e2e",
  fullyParallel: true,
  use: {
    baseURL: `http://localhost:${port}`,
    // Set CHROMIUM_PATH to use a browser that is already installed.
    launchOptions: process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {},
  },
  projects: [
    { name: "phone", use: { viewport: { width: 375, height: 740 }, hasTouch: true } },
    { name: "tablet", use: { viewport: { width: 820, height: 1100 } } },
    { name: "desktop", use: { viewport: { width: 1280, height: 800 } } },
  ],
  webServer: {
    command: `npx vite build && npx vite preview --port ${port} --strictPort`,
    url: `http://localhost:${port}`,
    reuseExistingServer: false,
  },
});
