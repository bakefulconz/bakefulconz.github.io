import { defineConfig } from "@playwright/test";

// Run these with `npm run test:browser`, which uses the same browser image as the build pipeline.
// Text is drawn slightly differently on each operating system, so screenshots taken outside it won't match.
export default defineConfig({
  testDir: "tests/browser",
  outputDir: "test-results",
  snapshotPathTemplate: "{testDir}/screenshots/{projectName}/{arg}{ext}",
  forbidOnly: !!process.env.CI,
  fullyParallel: true,
  workers: 2,
  reporter: [["list"], ["html", { open: "never" }]],
  expect: {
    toHaveScreenshot: {
      animations: "disabled",
      // The page is drawn the same way every time, so this can be strict enough to notice a slightly different pink.
      threshold: 0.01,
      maxDiffPixels: 20,
    },
  },
  use: {
    baseURL: "http://localhost:4173",
    locale: "en-NZ",
    timezoneId: "Pacific/Auckland",
    trace: "retain-on-failure",
  },
  projects: [
    { name: "desktop", use: { viewport: { width: 1280, height: 900 } } },
    { name: "mobile", use: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true } },
  ],
  webServer: {
    // Serves the site that `npm run build` made, which is what gets deployed.
    command: "npx vite preview --port 4173 --strictPort",
    url: "http://localhost:4173",
  },
});
