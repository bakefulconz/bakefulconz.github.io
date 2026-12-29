export interface Settings {
  apiUrl: string;
  // Public, unlike the secret that goes with it, which only the API has.
  recaptchaSiteKey: string;
}

const production: Settings = {
  apiUrl: "https://api.bakeful.co.nz/contactus",
  recaptchaSiteKey: "6LcDJR8rAAAAAKrmMiQgNgvTUv1WDveDboRQRRpw",
};

const staging: Settings = {
  apiUrl: "https://staging-api.bakeful.co.nz/contactus",
  recaptchaSiteKey: "6Lc5WlMuAAAAAJEkLDUzXn97yI83dhIah9lUY1my",
};

const productionHosts = ["bakeful.co.nz", "www.bakeful.co.nz"];

// Production gets the same build that was tested on staging, so the site looks at its own address to tell which one it is.
// Anywhere that isn't production, such as a developer's computer, counts as staging, so it can't send a real order.
export const getSettings = (hostname = window.location.hostname): Settings =>
  productionHosts.includes(hostname) ? production : staging;
