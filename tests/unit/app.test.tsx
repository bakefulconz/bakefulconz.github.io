import { act, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { testCategories, testFaqs } from "../support/fixtures";

vi.mock("react-google-recaptcha", () => ({ default: () => null }));

const fetchMock = vi.fn<typeof fetch>();
let unmount = () => {};

beforeEach(() => {
  fetchMock.mockReset().mockImplementation(async url =>
    Response.json(String(url) === "/products.json" ? testCategories : testFaqs));
  vi.stubGlobal("fetch", fetchMock);
});

afterEach(() => {
  act(() => unmount());
  document.body.innerHTML = "";
});

// main.tsx starts the app as soon as it is imported, as it does on the real page.
async function openSite(path: string) {
  window.history.replaceState(null, "", path);
  document.body.innerHTML = '<div id="root"></div>';
  vi.resetModules();
  vi.doMock("react-dom/client", async importOriginal => {
    const original = await importOriginal<typeof import("react-dom/client")>();
    return {
      ...original,
      createRoot: (...args: Parameters<typeof original.createRoot>) => {
        const root = original.createRoot(...args);
        unmount = () => root.unmount();
        return root;
      },
    };
  });
  await act(async () => { await import("@/main"); });
}

describe("the site", () => {
  it("shows the products, FAQs and contact form on the home page", async () => {
    await openSite("/");

    expect(await screen.findByText("Product Range")).toBeInTheDocument();
    expect(screen.getAllByAltText("Test Layer Cake")).toHaveLength(2);
    expect(screen.getByText("Can you deliver?")).toBeInTheDocument();
    expect(screen.getByText("Yes, inside the city boundary.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Submit" })).toBeInTheDocument();
  });

  it("lists the order steps in order, as text", async () => {
    await openSite("/");

    const steps = within(await screen.findByRole("list", { name: "How ordering works" })).getAllByRole("listitem");
    expect(steps.map(step => step.textContent)).toEqual([
      "01Place orderOrder via website or send me a message",
      "02Order confirmedDetails confirmed, payment received",
      "03Goods bakedOrder is freshly made, just for you",
      "04Pick up or deliveryOrder ready for pick up or delivery",
    ]);
  });

  it.each([
    ["/about/", /My name is Krystal/],
    ["/about", /My name is Krystal/],
    ["/custom/", /custom orders that I've had the privilege to create/],
    ["/no-such-page", /404 - Page Not Found/],
  ])("shows the right page at %s, without loading the menu", async (path, text) => {
    await openSite(path);

    expect(await screen.findByText(text)).toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("says that it is loading until the menu arrives", async () => {
    fetchMock.mockImplementation(() => new Promise(() => {}));
    await openSite("/");

    expect(await screen.findByText("Loading site content...")).toBeInTheDocument();
  });

  it("says so when the menu can't be loaded", async () => {
    fetchMock.mockImplementation(async () => new Response("", { status: 500 }));
    await openSite("/");

    expect(await screen.findByRole("alert")).toHaveTextContent("Unable to load the site content: Failed to load products (500).");
  });

  it("has a menu whose links lead to places that exist", async () => {
    await openSite("/");
    await screen.findByText("Product Range");

    const links = within(screen.getByRole("main")).getAllByRole("link");
    const menu = Object.fromEntries(links.map(link => [link.textContent, link.getAttribute("href")]));
    expect(menu).toMatchObject({
      Home: "/", Products: "/#products", FAQ: "/#faq", Contact: "/#contact", Custom: "/custom/", About: "/about/",
    });
    for (const id of ["products", "faq", "contact"]) {
      await waitFor(() => expect(document.getElementById(id)).not.toBeNull());
    }
  });
});
