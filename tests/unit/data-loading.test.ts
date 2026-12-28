import { describe, expect, it, vi } from "vitest";
import { getFaqs } from "@/utilities/get-faqs";
import { getProducts } from "@/utilities/get-products";
import { testCategories, testFaqs } from "../support/fixtures";

describe.each([
  { name: "getProducts", load: getProducts, url: "/products.json", data: testCategories, error: "Failed to load products (503)." },
  { name: "getFaqs", load: getFaqs, url: "/faqs.json", data: testFaqs, error: "Failed to load FAQs (503)." },
])("$name", ({ load, url, data, error }) => {
  it(`returns the contents of ${url}`, async () => {
    const fetchMock = vi.fn(async () => Response.json(data));
    vi.stubGlobal("fetch", fetchMock);

    await expect(load()).resolves.toEqual(data);
    expect(fetchMock).toHaveBeenCalledExactlyOnceWith(url);
  });

  it("reports the status when the file can't be loaded", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response("", { status: 503 })));

    await expect(load()).rejects.toThrow(error);
  });
});
