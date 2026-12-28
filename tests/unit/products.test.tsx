import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import ProductsComponent from "@/components/products-component";
import { testCategories } from "../support/fixtures";

// The real gallery needs a browser to lay out. tests/browser opens the real one.
vi.mock("react-image-gallery", () => ({
  default: ({ items, startIndex }: { items: Array<{ original: string }>; startIndex: number }) => (
    <img data-testid="gallery" src={items[startIndex].original} alt="" />
  ),
}));

const headingFor = (productName: string) =>
  screen.getByText((_, element) =>
    element?.tagName === "DIV" && element.classList.contains("font-bold") && element.textContent!.startsWith(productName));

describe("ProductsComponent", () => {
  it("lists every category and product", () => {
    render(<ProductsComponent productCategories={testCategories} />);

    for (const category of testCategories) {
      expect(screen.getByText(category.name)).toBeInTheDocument();
      for (const product of category.items) {
        expect(headingFor(product.name)).toBeInTheDocument();
        expect(screen.getByText((_, element) =>
          element?.classList.contains("whitespace-pre-wrap") === true && element.textContent === product.description,
        )).toBeInTheDocument();
      }
    }
  });

  it("gives each category the id that the page's links jump to", () => {
    render(<ProductsComponent productCategories={testCategories} />);

    expect(screen.getByText("Cakes")).toHaveAttribute("id", "cakes");
    expect(screen.getByText("Special Releases")).toHaveAttribute("id", "specialreleases");
  });

  it.each([
    ["one price", "Test Special Cake", "Test Special Cake $70"],
    ["one named size", "Test Biscuits", "Test Biscuits [15pk $30]"],
    ["several sizes", "Test Layer Cake", "Test Layer Cake [2 layers $60/3 layers $75]"],
    ["a base price with named options", "Test Plain Cake", "Test Plain Cake $45"],
  ])("shows the price of a product with %s", (_, name, expected) => {
    render(<ProductsComponent productCategories={testCategories} />);

    expect(headingFor(name).textContent!.replace(/\s+/g, " ").trim()).toBe(expected);
  });

  it("shows small versions of both photos", () => {
    render(<ProductsComponent productCategories={testCategories} />);

    expect(screen.getAllByAltText("Test Layer Cake").map(image => image.getAttribute("src")))
      .toEqual(["/thumbs/fixture-layer.jpg", "/thumbs/fixture-layer-2.jpg"]);
  });

  it.each([[0, "/fixture-layer.jpg"], [1, "/fixture-layer-2.jpg"]])(
    "opens photo %i full size when it is clicked", async (index, fullSize) => {
      const user = userEvent.setup();
      render(<ProductsComponent productCategories={testCategories} />);
      expect(screen.queryByTestId("gallery")).not.toBeInTheDocument();

      await user.click(screen.getAllByAltText("Test Layer Cake")[index]);

      expect(screen.getByTestId("gallery")).toHaveAttribute("src", fullSize);
    });

  it("closes the full size photo on a click outside it, and not on a click inside", async () => {
    const user = userEvent.setup();
    const { container } = render(<ProductsComponent productCategories={testCategories} />);
    await user.click(screen.getAllByAltText("Test Layer Cake")[0]);
    const backdrop = container.querySelector<HTMLElement>("#outsideModal")!;

    await user.click(within(backdrop).getByTestId("gallery"));
    expect(screen.getByTestId("gallery")).toBeInTheDocument();

    await user.click(backdrop);
    expect(screen.queryByTestId("gallery")).not.toBeInTheDocument();
  });
});
