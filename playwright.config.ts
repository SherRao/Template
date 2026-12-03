import { defineConfig, devices } from "@playwright/test";

// No DATABASE_URL, so the server runs on an in-memory database (see src/db/client.ts) and the tests need none.
const env = { DATABASE_URL: "" };

// Runs against the production build so caching, headers and metadata behave like the real site.
export default defineConfig({
    testDir: "tests/e2e",
    fullyParallel: true,
    retries: process.env.CI ? 2 : 0,
    reporter: "list",
    webServer: {
        command: "pnpm start --port 3400",
        url: "http://localhost:3400",
        reuseExistingServer: !process.env.CI,
        timeout: 120_000,
        env,
    },
    use: { baseURL: "http://localhost:3400" },
    projects: [
        {
            name: "chromium",
            use: { ...devices["Desktop Chrome"], viewport: { width: 1440, height: 900 } },
        },
        {
            name: "mobile",
            use: { ...devices["Pixel 7"] },
        },
    ],
});
