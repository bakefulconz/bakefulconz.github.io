import { describe, expect, it } from "vitest";
import { getSettings } from "@/utilities/get-settings";

// Written out again here, so that swapping or mistyping a value by accident fails a test.
const production = {
  apiUrl: "https://api.bakeful.co.nz/contactus",
  recaptchaSiteKey: "6LcDJR8rAAAAAKrmMiQgNgvTUv1WDveDboRQRRpw",
};
const staging = {
  apiUrl: "https://staging-api.bakeful.co.nz/contactus",
  recaptchaSiteKey: "6Lc5WlMuAAAAAJEkLDUzXn97yI83dhIah9lUY1my",
};

describe("getSettings", () => {
  it.each(["bakeful.co.nz", "www.bakeful.co.nz"])("uses the live API and key on %s", hostname => {
    expect(getSettings(hostname)).toEqual(production);
  });

  it.each([
    "staging.bakeful.co.nz",
    "localhost",
    "192.168.1.20",
    "bakefulconz.github.io",
    "bakeful.co.nz.example.com",
    "notbakeful.co.nz",
    "",
  ])("uses the staging API and key on '%s'", hostname => {
    expect(getSettings(hostname)).toEqual(staging);
  });

  it("goes by the address of the page", () => {
    expect(window.location.hostname).toBe("localhost");
    expect(getSettings()).toEqual(staging);
  });
});
