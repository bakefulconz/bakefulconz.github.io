// Compares each page with an approved picture of it in tests/browser/screenshots.
// To approve an intended change, run `npm run test:browser:update` and commit the new pictures.
import { Page } from "@playwright/test";
import { expect, expectFullSizePhoto, test, useTestMenu } from "./site";

test.beforeEach(async ({ page }) => {
  // The footer shows the current year.
  await page.clock.setFixedTime(new Date("2026-06-15T10:00:00+12:00"));
  await useTestMenu(page);
});

async function open(page: Page, path: string, text: string) {
  await page.goto(path);
  await expect(page.getByText(text).first()).toBeVisible();
  await page.evaluate(async () => {
    await document.fonts.ready;
    await Promise.all(Array.from(document.images, image => image.decode()));
  });
  // Without this, a missing font would only show up as a confusing difference in every picture.
  expect(await page.evaluate(() => document.fonts.check("16px Inter"))).toBe(true);
}

test("home page", async ({ page }) => {
  await open(page, "/", "Product Range");
  await expect(page).toHaveScreenshot("home.png", { fullPage: true });
});

test("about page", async ({ page }) => {
  await open(page, "/about/", "My name is Krystal");
  await expect(page).toHaveScreenshot("about.png", { fullPage: true });
});

test("custom orders page", async ({ page }) => {
  await open(page, "/custom/", "custom orders");
  await expect(page).toHaveScreenshot("custom.png", { fullPage: true });
});

test("full size photo", async ({ page }) => {
  await open(page, "/", "Product Range");
  await page.getByAltText("Test Layer Cake").first().click();
  await expectFullSizePhoto(page, "/fixture-layer.jpg");
  await expect(page).toHaveScreenshot("photo.png");
});

test("filled in order form", async ({ page }) => {
  await open(page, "/", "Product Range");
  await page.locator('input[type="text"]').first().fill("Ada");
  await page.locator("textarea").fill("A cake for Friday, please.");
  await page.getByLabel("Pick-up (Fairview Downs, Hamilton)").check();
  await page.getByLabel("2 layers").check();
  await page.locator("textarea").blur();
  await expect(page.locator("form")).toHaveScreenshot("order-form.png");
});
