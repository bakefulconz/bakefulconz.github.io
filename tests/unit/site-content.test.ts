// Checks the real menu, FAQs and pages that are published, so that a typo in them stops the deploy.
import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { Category } from "@/interfaces/category";
import { Faq } from "@/interfaces/faq";

const read = (path: string) => readFileSync(path, "utf8");
const categories = JSON.parse(read("public/products.json")) as Array<Category>;
const faqs = JSON.parse(read("public/faqs.json")) as Array<Faq>;
const products = categories.flatMap(category => category.items);

const duplicates = (values: Array<string>) => values.filter((value, index) => values.indexOf(value) !== index);

describe("products.json", () => {
  it.each(products.map(product => [product.name, product] as const))("%s is complete", (name, product) => {
    expect(name.trim()).not.toBe("");
    expect(product.description.trim()).not.toBe("");
    expect(product.prices.length).toBeGreaterThan(0);
    for (const [size, price] of product.prices) {
      expect(size).toBeTypeOf("string");
      expect(price).toBeTypeOf("number");
      expect(price).toBeGreaterThan(0);
    }
    expect(duplicates(product.prices.map(([size]) => size))).toEqual([]);
    for (const image of [product.image, product.image2]) {
      expect(image).toMatch(/^\//);
      expect(existsSync(`public${image}`), `public${image} is missing`).toBe(true);
      expect(existsSync(`public/thumbs${image}`), `public/thumbs${image} is missing`).toBe(true);
    }
  });

  it("uses each name once, because the order form tells products apart by name", () => {
    expect(duplicates(products.map(product => product.name))).toEqual([]);
    expect(duplicates(categories.map(category => category.name))).toEqual([]);
  });

  it("has a category for each quick link on the home page", () => {
    const ids = categories.map(category => category.name.replace(/\s/g, "").toLowerCase());
    for (const id of ["cakes", "cheesecakes", "brownies", "biscuits"]) {
      expect(read("src/app/page.tsx")).toContain(`href="/#${id}"`);
      expect(ids).toContain(id);
    }
  });
});

describe("faqs.json", () => {
  it("has a question and an answer in every entry, and no question twice", () => {
    expect(faqs.length).toBeGreaterThan(0);
    for (const faq of faqs) {
      expect(faq.question.trim()).not.toBe("");
      expect(faq.answer.trim()).not.toBe("");
    }
    expect(duplicates(faqs.map(faq => faq.question))).toEqual([]);
  });
});

describe.each(["index.html", "about/index.html", "custom/index.html"])("%s", path => {
  const page = new DOMParser().parseFromString(read(path), "text/html");

  it("has a title, a description and somewhere for the app to start", () => {
    expect(page.title).toContain("Bakeful");
    expect(page.querySelector('meta[name="description"]')?.getAttribute("content")).toBeTruthy();
    expect(page.querySelector("#root")).not.toBeNull();
    expect(page.querySelector('script[src="/src/main.tsx"]')).not.toBeNull();
  });

  it("only uses share images that exist", () => {
    for (const tag of page.querySelectorAll('meta[property="og:image"], meta[name="twitter:image"]')) {
      const { pathname } = new URL(tag.getAttribute("content")!);
      expect(existsSync(`public${pathname}`), `public${pathname} is missing`).toBe(true);
    }
  });
});

describe("the home page's main picture, which search engines are asked to show", () => {
  const page = new DOMParser().parseFromString(read("index.html"), "text/html");
  const structuredData = JSON.parse(page.querySelector('script[type="application/ld+json"]')!.textContent!);

  it("is the same in the structured data as in the share tags", () => {
    const share = (property: string) => page.querySelector(`meta[property="${property}"]`)?.getAttribute("content");
    expect(structuredData.url).toBe(share("og:url"));
    expect(structuredData.primaryImageOfPage).toMatchObject({
      url: share("og:image"),
      width: Number(share("og:image:width")),
      height: Number(share("og:image:height")),
    });
  });
});
