const { defineConfig } = require("@playwright/test");

const baseURL = "http://127.0.0.1:4173/assesment-annet-studio/";

module.exports = defineConfig({
  testDir: "./tests",
  use: {
    baseURL,
    trace: "retain-on-failure",
  },
  webServer: {
    command: "npm start",
    url: baseURL,
    reuseExistingServer: !process.env.CI,
  },
});
