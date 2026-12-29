import { Route } from "@playwright/test";
import { getSettings } from "@/utilities/get-settings";
import { API, expect, expectFullSizePhoto, test, useTestMenu } from "./site";

test("the real menu loads, with every photo", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByText("Product Range")).toBeVisible();

  const images = page.locator("main img");
  expect(await images.count()).toBeGreaterThan(10);
  await expect.poll(() => images.evaluateAll(all => (all as Array<HTMLImageElement>)
    .filter(image => !image.complete || image.naturalWidth === 0)
    .map(image => image.getAttribute("src")))).toEqual([]);
});

test("the menu links open each page and section", async ({ page }) => {
  await useTestMenu(page);
  await page.goto("/");

  await page.getByRole("link", { name: "About", exact: true }).click();
  await expect(page.getByText("My name is Krystal")).toBeVisible();
  await expect(page).toHaveTitle("About | Bakeful");

  await page.getByRole("link", { name: "Custom", exact: true }).click();
  await expect(page.getByAltText("Custom Orders")).toBeVisible();
  await expect(page).toHaveTitle("Custom | Bakeful");

  await page.getByRole("link", { name: "Home", exact: true }).click();
  await expect(page.getByText("Welcome to Bakeful!")).toBeVisible();

  await page.getByRole("link", { name: "Contact", exact: true }).click();
  await expect(page.getByRole("button", { name: "Submit" })).toBeInViewport();
});

test("a photo opens full size, moves to the second photo, and closes", async ({ page }) => {
  await useTestMenu(page);
  await page.goto("/");
  const dialog = page.locator("#outsideModal");

  await page.getByAltText("Test Layer Cake").first().click();
  await expectFullSizePhoto(page, "/fixture-layer.jpg");

  await dialog.getByRole("button", { name: "Next Slide" }).click();
  await expectFullSizePhoto(page, "/fixture-layer-2.jpg");

  await page.mouse.click(5, 5);
  await expect(dialog).toHaveCount(0);
});

test("a customer can send an order", async ({ page }) => {
  await useTestMenu(page);
  let order: unknown;
  await page.route(API, async route => {
    order = route.request().postDataJSON();
    await route.fulfill({ json: { message: "ok" }, headers: { "access-control-allow-origin": "*" } });
  });
  await page.goto("/");

  await page.locator('input[type="text"]').first().fill("Ada");
  await page.locator('input[type="text"]').nth(1).fill("Baker");
  await page.locator('input[type="email"]').fill("ada@example.com");
  await page.locator("textarea").fill("A cake for Friday, please.");
  await page.getByLabel("Pick-up (Fairview Downs, Hamilton)").check();
  await page.getByLabel("2 layers").check();
  await page.getByRole("button", { name: "Submit" }).click();

  await expect(page.getByText("Thank you. Your message has been sent.")).toBeVisible();
  await expect(page.getByRole("button", { name: "Submit" })).toBeHidden();
  expect(order).toEqual({
    firstName: "Ada",
    lastName: "Baker",
    email: "ada@example.com",
    message: "A cake for Friday, please.",
    deliveryMethod: "Pick-up",
    requestedProducts: ["Test Layer Cake 2 layers"],
    recaptcha: `token for ${getSettings("localhost").recaptchaSiteKey}`,
  });
});

for (const [site, api] of [
  ["https://bakeful.co.nz", "https://api.bakeful.co.nz/contactus"],
  ["https://www.bakeful.co.nz", "https://api.bakeful.co.nz/contactus"],
  ["https://staging.bakeful.co.nz", "https://staging-api.bakeful.co.nz/contactus"],
]) {
  test(`an order from ${site} goes to ${new URL(api).host}, with the reCAPTCHA key for that API`, async ({ page, baseURL }) => {
    // Shows the built site at its real address. Nothing is loaded from the real one.
    await page.route(`${site}/**`, async route => {
      const { pathname } = new URL(route.request().url());
      await route.fulfill({ response: await route.fetch({ url: `${baseURL}${pathname}` }) });
    });
    await useTestMenu(page);

    let order: { recaptcha?: string } = {};
    // An order to any other API would fail the test, because nothing stands in for it here.
    await page.route(api, async route => {
      order = route.request().postDataJSON();
      await route.fulfill({ json: { message: "ok" }, headers: { "access-control-allow-origin": site } });
    });
    await page.goto(`${site}/`);

    await page.locator('input[type="text"]').first().fill("Ada");
    await page.locator('input[type="text"]').nth(1).fill("Baker");
    await page.locator('input[type="email"]').fill("ada@example.com");
    await page.locator("textarea").fill("A cake for Friday, please.");
    await page.getByLabel("Unknown").check();
    await page.getByRole("button", { name: "Submit" }).click();

    await expect(page.getByText("Thank you. Your message has been sent.")).toBeVisible();
    expect(order.recaptcha).toBe(`token for ${getSettings(new URL(site).hostname).recaptchaSiteKey}`);
  });
}

test("an order can't be sent until the required fields are filled in", async ({ page }) => {
  await useTestMenu(page);
  await page.goto("/");
  await page.getByRole("button", { name: "Submit" }).click();

  // Any request to the API would fail the test, because no test server stands in for it here.
  await expect(page.locator('input[type="text"]').first()).toBeFocused();
  await expect(page.getByRole("button", { name: "Submit" })).toBeEnabled();
});

for (const [problem, fail] of [
  ["the API answers with an error", route => route.fulfill({
    status: 500,
    json: { Reason: "Failed to send email" },
    headers: { "access-control-allow-origin": "*" },
  })],
  ["the API can't be reached", route => route.abort()],
] satisfies Array<[string, (route: Route) => Promise<void>]>) {
  test(`a customer is told when ${problem}, and can try again`, async ({ page }) => {
    await useTestMenu(page);
    await page.route(API, fail);
    await page.goto("/");
    await page.locator('input[type="text"]').first().fill("Ada");
    await page.locator('input[type="text"]').nth(1).fill("Baker");
    await page.locator('input[type="email"]').fill("ada@example.com");
    await page.locator("textarea").fill("A cake for Friday, please.");
    await page.getByLabel("Unknown").check();

    const warning = page.waitForEvent("dialog");
    // Not awaited, because the click only finishes once the warning is closed.
    const click = page.getByRole("button", { name: "Submit" }).click();
    const dialog = await warning;
    expect(dialog.message()).toContain("your message wasn't sent");
    await dialog.accept();
    await click;
    await expect(page.getByText("Thank you. Your message has been sent.")).toBeHidden();
    await expect(page.locator("textarea")).toHaveValue("A cake for Friday, please.");

    await page.route(API, route => route.fulfill({
      json: { Reason: "Successfully sent email" },
      headers: { "access-control-allow-origin": "*" },
    }));
    await page.getByRole("button", { name: "Submit" }).click();
    await expect(page.getByText("Thank you. Your message has been sent.")).toBeVisible();
  });
}
