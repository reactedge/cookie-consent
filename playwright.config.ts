import {defineConfig} from "@playwright/test";

const executablePath = process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH;

export default defineConfig({
    testDir: "./tests",
    testMatch: "*.spec.ts",
    workers: 1,
    timeout: 20000,
    expect: {timeout: 5000},
    use: {
        baseURL: "http://127.0.0.1:4173",
        launchOptions: executablePath ? {executablePath} : {},
    },
    projects: [{name: "local", use: {browserName: "chromium"}}],
    webServer: {
        command: "next dev tests/fixture --webpack --hostname 127.0.0.1 --port 4173",
        url: "http://127.0.0.1:4173",
        timeout: 120000,
        env: {NEXT_TELEMETRY_DISABLED: "1"},
    },
});
