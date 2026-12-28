import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import ContactForm from "@/components/contact-form";
import { testCategories } from "../support/fixtures";

const recaptcha = vi.hoisted(() => ({ reset: vi.fn(), executeAsync: vi.fn() }));

vi.mock("react-google-recaptcha", async () => {
  const { useImperativeHandle } = await import("react");
  return {
    default: function FakeRecaptcha({ ref }: { ref: React.Ref<typeof recaptcha> }) {
      useImperativeHandle(ref, () => recaptcha);
      return null;
    },
  };
});

const fetchMock = vi.fn<typeof fetch>();
const alertMock = vi.fn();

beforeEach(() => {
  recaptcha.reset.mockReset();
  recaptcha.executeAsync.mockReset().mockResolvedValue("captcha-token");
  fetchMock.mockReset().mockImplementation(async () => Response.json({ message: "ok" }));
  alertMock.mockReset();
  vi.stubGlobal("fetch", fetchMock);
  vi.stubGlobal("alert", alertMock);
  vi.spyOn(console, "log").mockImplementation(() => {});
});

function renderForm() {
  const { container } = render(<ContactForm productCategories={testCategories} />);
  const [firstName, lastName] = container.querySelectorAll<HTMLInputElement>('input[type="text"]');
  return {
    form: container.querySelector("form")!,
    firstName,
    lastName,
    email: container.querySelector<HTMLInputElement>('input[type="email"]')!,
    message: container.querySelector("textarea")!,
    thanks: screen.getByText("Thank you. Your message has been sent."),
  };
}

type Fields = Partial<Record<"firstName" | "lastName" | "email" | "message", string>>;

function fillIn(form: ReturnType<typeof renderForm>, fields: Fields = {}) {
  const values = { firstName: "Ada", lastName: "Baker", email: "ada@example.com", message: "A cake for Friday, please.", ...fields };
  for (const [name, value] of Object.entries(values)) {
    fireEvent.change(form[name as keyof Fields], { target: { value } });
  }
}

const sentOrder = () => JSON.parse(fetchMock.mock.calls[0][1]!.body as string);

describe("ContactForm", () => {
  it("sends the order, with the chosen products and delivery method, to the Bakeful API", async () => {
    const user = userEvent.setup();
    const form = renderForm();
    fillIn(form);
    await user.click(screen.getByLabelText("Delivery Hamilton East ($10)"));
    await user.click(screen.getByLabelText("Test Special Cake"));
    await user.click(screen.getByLabelText("3 layers"));
    await user.click(screen.getByRole("button", { name: "Submit" }));

    await waitFor(() => expect(form.thanks).not.toHaveClass("hidden"));
    expect(form.form).toHaveClass("hidden");
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock.mock.calls[0][0]).toBe("https://api.bakeful.co.nz/contactus");
    expect(fetchMock.mock.calls[0][1]).toMatchObject({ method: "POST", mode: "cors" });
    expect(sentOrder()).toEqual({
      firstName: "Ada",
      lastName: "Baker",
      email: "ada@example.com",
      message: "A cake for Friday, please.",
      deliveryMethod: "Delivery Hamilton East",
      requestedProducts: ["Test Special Cake", "Test Layer Cake 3 layers"],
      recaptcha: "captcha-token",
    });
  });

  it("offers each named size of a product, and one box for a product with one price", () => {
    renderForm();

    expect(screen.getAllByRole("checkbox").map(box => box.id)).toEqual([
      "Test Special Cake",
      "Test Layer Cake 2 layers",
      "Test Layer Cake 3 layers",
      "Test Plain Cake Dark Ganache",
      "Test Plain Cake Milk Ganache",
      "Test Biscuits",
    ]);
  });

  it("leaves out a product that was ticked and then unticked", async () => {
    const user = userEvent.setup();
    const form = renderForm();
    fillIn(form);
    await user.click(screen.getByLabelText("Test Special Cake"));
    await user.click(screen.getByLabelText("Test Biscuits"));
    await user.click(screen.getByLabelText("Test Special Cake"));
    fireEvent.submit(form.form);

    await waitFor(() => expect(fetchMock).toHaveBeenCalled());
    expect(sentOrder().requestedProducts).toEqual(["Test Biscuits"]);
  });

  it.each([
    ["Delivery Hamilton West ($15)", "Delivery Hamilton West"],
    ["Delivery Hamilton East ($10)", "Delivery Hamilton East"],
    ["Pick-up (Fairview Downs, Hamilton)", "Pick-up"],
    ["Unknown", "Unknown"],
  ])("sends the delivery option %s", async (label, value) => {
    const user = userEvent.setup();
    const form = renderForm();
    fillIn(form);
    await user.click(screen.getByLabelText(label));
    fireEvent.submit(form.form);

    await waitFor(() => expect(fetchMock).toHaveBeenCalled());
    expect(sentOrder().deliveryMethod).toBe(value);
  });

  it("makes the browser insist on every field that an order needs", () => {
    const form = renderForm();

    for (const field of [form.firstName, form.lastName, form.email, form.message, ...screen.getAllByRole("radio")]) {
      expect(field).toBeRequired();
    }
    for (const box of screen.getAllByRole("checkbox")) {
      expect(box).not.toBeRequired();
    }
  });

  it.each<[string, Fields, RegExp]>([
    ["no first name", { firstName: "" }, /First Name/],
    ["a first name that is too long", { firstName: "a".repeat(257) }, /First Name/],
    ["no last name", { lastName: "" }, /Last Name/],
    ["a last name that is too long", { lastName: "a".repeat(257) }, /Last Name/],
    ["no email", { email: "" }, /Email Address/],
    ["an email with no domain", { email: "ada@example" }, /Email Address/],
    ["no message", { message: "" }, /Message/],
    ["a message over 1024 characters", { message: "a".repeat(1025) }, /Message/],
  ])("doesn't send an order with %s", async (_, fields, warning) => {
    const form = renderForm();
    fillIn(form, fields);
    fireEvent.submit(form.form);

    await waitFor(() => expect(screen.getByRole("button", { name: "Submit" })).toBeEnabled());
    expect(alertMock).toHaveBeenCalledExactlyOnceWith(expect.stringMatching(warning));
    expect(fetchMock).not.toHaveBeenCalled();
    expect(form.thanks).toHaveClass("hidden");
  });

  it("accepts a message of exactly 1024 characters", async () => {
    const form = renderForm();
    fillIn(form, { message: "a".repeat(1024) });
    fireEvent.submit(form.form);

    await waitFor(() => expect(fetchMock).toHaveBeenCalled());
  });

  it.each([
    ["fails", () => recaptcha.executeAsync.mockRejectedValue(new Error("blocked"))],
    ["gives no token", () => recaptcha.executeAsync.mockResolvedValue(null)],
  ])("doesn't send an order when reCAPTCHA %s", async (_, breakRecaptcha) => {
    breakRecaptcha();
    const form = renderForm();
    fillIn(form);
    fireEvent.submit(form.form);

    await waitFor(() => expect(screen.getByRole("button", { name: "Submit" })).toBeEnabled());
    expect(fetchMock).not.toHaveBeenCalled();
    expect(form.thanks).toHaveClass("hidden");
  });

  it("stops a second click while the order is being sent", async () => {
    let finish!: (response: Response) => void;
    fetchMock.mockImplementation(() => new Promise(resolve => { finish = resolve; }));
    const form = renderForm();
    fillIn(form);
    fireEvent.submit(form.form);

    expect(await screen.findByRole("button", { name: /^Sending/ })).toBeDisabled();
    await waitFor(() => expect(fetchMock).toHaveBeenCalled());
    finish(Response.json({}));
    await waitFor(() => expect(form.thanks).not.toHaveClass("hidden"));
  });

  // These two describe how the form should behave. See "Known gaps" in the README.
  it.todo("tells the customer when the API answers with an error status");
  it.todo("tells the customer when reCAPTCHA stops the order");
});
