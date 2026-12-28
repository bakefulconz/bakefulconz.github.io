// Runs the Playwright tests against out/ in Microsoft's Playwright image, here and in the build pipeline alike,
// so that every computer draws the pages the same way. Needs Docker. Extra arguments go to Playwright.
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";

if (!existsSync("out/index.html")) {
  console.error("There is no built site in out/. Run `npm run build` first.");
  process.exit(1);
}

// The image has to be the same version as the package, so it follows package.json.
const version = JSON.parse(readFileSync("package.json", "utf8")).devDependencies["@playwright/test"];

const { status, error } = spawnSync("docker", [
  "run", "--rm", "--init", "--ipc=host", "--platform=linux/amd64",
  "-e", "CI",
  "-v", `${process.cwd()}:/site`,
  // Keeps the Linux packages apart from this computer's own node_modules.
  "-v", "/site/node_modules",
  "-w", "/site",
  `mcr.microsoft.com/playwright:v${version}-noble`,
  "sh", "-c", 'npm ci --no-audit --no-fund && npx playwright test "$@"', "sh",
  ...process.argv.slice(2),
], { stdio: "inherit" });

if (error) {
  console.error(`Couldn't start Docker: ${error.message}`);
}
process.exit(status ?? 1);
