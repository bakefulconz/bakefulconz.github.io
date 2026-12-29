import { readFileSync } from "node:fs";
import { test as base, expect, Page } from "@playwright/test";
import { getSettings } from "@/utilities/get-settings";
import { testCategories, testFaqs } from "../support/fixtures";

const interFont = readFileSync("node_modules/@fontsource-variable/inter/files/inter-latin-wght-normal.woff2");

const fontCss = `@font-face {
  font-family: Inter; font-style: normal; font-weight: 100 900; font-display: block;
  src: url(https://fonts.gstatic.com/inter.woff2) format("woff2");
}`;

// Stands in for Google's script: it approves every order without a puzzle.
// Its token names the site key, so that a test can tell which key an order was made with.
const recaptchaScript = `
  let options;
  window.grecaptcha = {
    render: (container, renderOptions) => { options = renderOptions; return 0; },
    reset: () => {},
    execute: () => setTimeout(() => options.callback("token for " + options.sitekey)),
  };
  // Like the real script, this says it is ready only after it has finished loading.
  const ready = new URL(document.currentScript.src).searchParams.get("onload");
  document.currentScript.addEventListener("load", () => window[ready]());
`;

// The tests open the site on localhost, which uses the staging API.
export const API = getSettings("localhost").apiUrl;

// Every test starts with the outside world replaced. Nothing here can reach the real order API,
// Google Analytics or reCAPTCHA, and a request to anywhere unexpected fails the test.
export const test = base.extend<{ page: Page }>({
  page: async ({ page, baseURL }, run) => {
    const problems: Array<string> = [];
    page.on("pageerror", error => problems.push(`Error on the page: ${error.message}`));

    await page.route(url => url.origin !== baseURL, route => {
      const url = new URL(route.request().url());
      if (url.host === "fonts.googleapis.com") {
        return route.fulfill({ contentType: "text/css", body: fontCss });
      }
      if (url.host === "fonts.gstatic.com") {
        return route.fulfill({ contentType: "font/woff2", body: interFont, headers: { "access-control-allow-origin": "*" } });
      }
      if (url.host === "www.google.com" && url.pathname.startsWith("/recaptcha/")) {
        return route.fulfill({ contentType: "text/javascript", body: recaptchaScript });
      }
      if (url.host === "www.googletagmanager.com") {
        return route.fulfill({ contentType: "text/javascript", body: "" });
      }
      problems.push(`Unexpected request to ${url.href}`);
      return route.abort();
    });

    await run(page);
    expect(problems).toEqual([]);
  },
});

// Swaps the menu and its photos for made-up ones, so that a new cake or price isn't a "visual change".
export async function useTestMenu(page: Page) {
  await page.route("**/products.json", route => route.fulfill({ json: testCategories }));
  await page.route("**/faqs.json", route => route.fulfill({ json: testFaqs }));
  await page.route(/\/fixture-[^/]+\.jpg$/, route => {
    const colour = route.request().url().endsWith("-2.jpg") ? "#b5838d" : "#e5989b";
    return route.fulfill({
      contentType: "image/svg+xml",
      body: `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="600"><rect width="600" height="600" fill="${colour}"/><circle cx="300" cy="300" r="180" fill="#ffcdb2"/></svg>`,
    });
  });
}

// The gallery keeps extra copies of each photo off screen, so this finds the ones that a customer can see.
export async function expectFullSizePhoto(page: Page, src: string) {
  await expect.poll(() => page.locator("#outsideModal img").evaluateAll(images => images
    .filter(image => {
      const { left, width } = image.getBoundingClientRect();
      const middle = left + width / 2;
      return middle > 0 && middle < window.innerWidth;
    })
    .map(image => image.getAttribute("src")))).toEqual([src]);
}

export { expect };
