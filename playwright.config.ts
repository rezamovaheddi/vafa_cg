import { defineConfig } from "@playwright/test";
const baseURL = "http://127.0.0.1:3100";
export default defineConfig({
  testDir: "./tests",
  workers: 2,
  timeout: 45000,
  use: {
    baseURL,
    launchOptions: { executablePath: process.env.CHROMIUM_PATH },
    trace: "retain-on-failure",
  },
  webServer: {
    command: "npm run start -- -p 3100 -H 127.0.0.1",
    url: baseURL + "/en",
    timeout: 60000,
  },
});
