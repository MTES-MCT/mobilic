// @ts-check
const { defineConfig, devices } = require("@playwright/test");

// L'API Mobilic doit tourner (avec les seeds) avant de lancer les tests.
// Par défaut on la cherche sur http://localhost:5000.
const API_HOST = process.env.E2E_API_HOST || "http://localhost:5000";
const BASE_URL = process.env.E2E_BASE_URL || "http://localhost:3000";

module.exports = defineConfig({
  testDir: "./e2e",
  timeout: 60_000,
  expect: { timeout: 15_000 },
  fullyParallel: false,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: [["list"], ["html", { open: "never" }]],
  use: {
    baseURL: BASE_URL,
    locale: "fr-FR",
    timezoneId: "Europe/Paris",
    screenshot: "on",
    video: "retain-on-failure",
    trace: "retain-on-failure",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  // Lance le serveur de dev du front, qui proxifie /api vers l'API locale.
  // Si un front tourne déjà sur BASE_URL (hors CI), il est réutilisé.
  webServer: {
    command: "pnpm start",
    url: BASE_URL,
    timeout: 300_000,
    reuseExistingServer: !process.env.CI,
    env: {
      REACT_APP_API_HOST: API_HOST,
      BROWSER: "none",
    },
  },
});
