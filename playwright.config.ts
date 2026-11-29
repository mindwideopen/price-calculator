import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "./tests",
  workers: 1,
  use: { baseURL: "http://127.0.0.1:5180", channel: "msedge" },
  webServer: {
    command: "npm run dev -- --host 127.0.0.1 --port 5180 --bypass-lock",
    url: "http://127.0.0.1:5180",
    reuseExistingServer: true,
  },
});
