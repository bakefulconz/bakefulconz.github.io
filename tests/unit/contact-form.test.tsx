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

const NOT_SENT = "Sorry, your message wasn't sent. Please check your details and try again. "
  + "If it keeps happening, contact me on Instagram or Facebook (links at the bottom of this page).";

const sentOrder = () => JSON.parse(fetchMock.mock.calls[0][1]!.body as string);

describe("ContactForm", () => {
  it("sends the order, with the chosen products and delivery method, to the API", async () => {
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
    expect(fetchMock.mock.calls[0][0]).toBe("https://staging-api.bakeful.co.nz/contactus");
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
  ])("doesn't send an order when reCAPTCHA %s, and tells the customer", async (_, breakRecaptcha) => {
    breakRecaptcha();
    const form = renderForm();
    fillIn(form);
    fireEvent.submit(form.form);

    await waitFor(() => expect(screen.getByRole("button", { name: "Submit" })).toBeEnabled());
    expect(alertMock).toHaveBeenCalledExactlyOnceWith(NOT_SENT);
    expect(fetchMock).not.toHaveBeenCalled();
    expect(form.thanks).toHaveClass("hidden");
  });

  // The API's own answers, then the ones that AWS gives when the API crashes, is too busy or can't be reached.
  it.each<[string, () => Promise<Response>]>([
    ["refuses the details", async () => Response.json({ Reason: "Email was not provided" }, { status: 400 })],
    ["fails the reCAPTCHA check", async () => Response.json({ Reason: "Failed recaptcha check" }, { status: 500 })],
    ["can't email the order", async () => Response.json({ Reason: "Failed to send email" }, { status: 500 })],
    ["crashes or times out", async () => Response.json({ message: "Internal Server Error" }, { status: 500 })],
    ["is too busy", async () => Response.json({ message: "Too Many Requests" }, { status: 429 })],
    ["gives an error that isn't JSON", async () => new Response("<h1>Bad Gateway</h1>", { status: 502 })],
    ["can't be reached", async () => { throw new TypeError("Failed to fetch"); }],
  ])("tells the customer when the API %s, and lets them try again", async (_, answer) => {
    fetchMock.mockImplementationOnce(answer);
    const user = userEvent.setup();
    const form = renderForm();
    fillIn(form);
    await user.click(screen.getByLabelText("Unknown"));
    await user.click(screen.getByLabelText("Test Biscuits"));
    await user.click(screen.getByRole("button", { name: "Submit" }));

    await waitFor(() => expect(alertMock).toHaveBeenCalledExactlyOnceWith(NOT_SENT));
    await waitFor(() => expect(screen.getByRole("button", { name: "Submit" })).toBeEnabled());
    expect(form.thanks).toHaveClass("hidden");
    expect(form.form).not.toHaveClass("hidden");
    expect(form.firstName).toHaveValue("Ada");
    expect(form.message).toHaveValue("A cake for Friday, please.");
    expect(screen.getByLabelText("Unknown")).toBeChecked();
    expect(screen.getByLabelText("Test Biscuits")).toBeChecked();

    await user.click(screen.getByRole("button", { name: "Submit" }));

    await waitFor(() => expect(form.thanks).not.toHaveClass("hidden"));
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(fetchMock.mock.calls[1][1]!.body).toBe(fetchMock.mock.calls[0][1]!.body);
    expect(alertMock).toHaveBeenCalledTimes(1);
  });

  it("thanks the customer when the order was accepted, even if the rest of the answer can't be read", async () => {
    fetchMock.mockResolvedValue(new Response("not JSON"));
    const form = renderForm();
    fillIn(form);
    fireEvent.submit(form.form);

    await waitFor(() => expect(form.thanks).not.toHaveClass("hidden"));
    expect(alertMock).not.toHaveBeenCalled();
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
});
