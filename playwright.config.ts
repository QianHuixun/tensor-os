import { defineConfig, devices } from '@playwright/test';

const localNoProxyHosts = '127.0.0.1,localhost';
const existingNoProxy = process.env.NO_PROXY || process.env.no_proxy;
const mergedNoProxy = existingNoProxy
  ? `${existingNoProxy},${localNoProxyHosts}`
  : localNoProxyHosts;
const isCI = !!process.env.CI;
const isUI = process.argv.includes('--ui');
const runAllBrowsers = isCI || process.env.PLAYWRIGHT_ALL_BROWSERS === 'true';
const useAuthBypass = process.env.PLAYWRIGHT_USE_AUTH_BYPASS === 'true';
const workerOverride = Number.parseInt(process.env.PLAYWRIGHT_WORKERS ?? '', 10);
const resolvedWorkers = Number.isFinite(workerOverride)
  ? workerOverride
  : isCI
    ? undefined
    : isUI
      ? 1
      : 2;
const playwrightDbScript = 'node scripts/playwright-db.mjs';
const playwrightDatabaseUrl = `$(${playwrightDbScript} --print-url)`;

process.env.NO_PROXY = mergedNoProxy;
process.env.no_proxy = mergedNoProxy;

/**
 * Read environment variables from file.
 * https://github.com/motdotla/dotenv
 */
// import dotenv from 'dotenv';
// import path from 'path';
// dotenv.config({ path: path.resolve(__dirname, '.env') });

/**
 * See https://playwright.dev/docs/test-configuration.
 */
export default defineConfig({
  testDir: './tests',
  /* Run tests in files in parallel */
  fullyParallel: isCI,
  /* Fail the build on CI if you accidentally left test.only in the source code. */
  forbidOnly: isCI,
  /* Retry on CI only */
  retries: isCI ? 2 : 0,
  /* Keep local runs stable, keep CI fast. */
  workers: resolvedWorkers,
  timeout: isCI ? 45 * 1000 : 60 * 1000,
  /* Reporter to use. See https://playwright.dev/docs/test-reporters */
  reporter: 'html',
  /* Shared settings for all the projects below. See https://playwright.dev/docs/api/class-testoptions. */
  use: {
    /* Base URL to use in actions like `await page.goto('')`. */
    baseURL: 'http://127.0.0.1:3100',

    /* Collect trace when retrying the failed test. See https://playwright.dev/docs/trace-viewer */
    trace: 'on-first-retry',
  },

  /* Configure projects for major browsers */
  projects: runAllBrowsers
    ? [
        {
          name: useAuthBypass ? 'chromium-smoke' : 'chromium-strict',
          use: { ...devices['Desktop Chrome'] },
        },
        {
          name: useAuthBypass ? 'firefox-smoke' : 'firefox-strict',
          use: { ...devices['Desktop Firefox'] },
        },
        {
          name: useAuthBypass ? 'webkit-smoke' : 'webkit-strict',
          use: { ...devices['Desktop Safari'] },
        },
      ]
    : [
        {
          name: useAuthBypass ? 'chromium-smoke' : 'chromium-strict',
          use: { ...devices['Desktop Chrome'] },
        },
      ],

  /* Run your local dev server before starting the tests */
  webServer: {
    command:
      `${playwrightDbScript} --reset && PLAYWRIGHT_TEST=true PLAYWRIGHT_BYPASS_AUTH=${useAuthBypass ? 'true' : 'false'} NEXT_PUBLIC_BASE_URL=http://127.0.0.1:3100 DATABASE_URL="${playwrightDatabaseUrl}" npm run dev -- --hostname 127.0.0.1 --port 3100`,
    url: 'http://127.0.0.1:3100/login',
    reuseExistingServer: false,
    timeout: 120 * 1000,
  },
});
