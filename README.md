## Summary

This is the source code for the website bakeful.co.nz

## Development

- `npm run dev` starts the Vite development server.
- `npm run build` type-checks the application and creates the static site in `out/`.
- `npm run preview` serves the production build locally.
- `npm test` runs the unit tests. `npm run test:watch` re-runs them as you edit.
- `npm run test:browser` builds the site, then runs the browser and visual tests. It needs [Docker](https://docs.docker.com/get-docker/).
- `npm run test:browser:update` does the same, and approves how the site looks now.

## Tests

The build pipeline runs every test before it deploys, on pull requests and on pushes to `main`. If one fails, nothing is deployed.

- **Unit tests** (`tests/unit`) cover the product list, the order form, page routing and loading errors. They also check the real `products.json` and `faqs.json`, for example that every photo and its thumbnail exist.
- **Browser tests** (`tests/browser/journeys.spec.ts`) use the built site as a customer would, on a desktop and a mobile screen size.
- **Visual tests** (`tests/browser/styling.spec.ts`) compare each page with an approved picture in `tests/browser/screenshots`.

No test contacts the order API, reCAPTCHA or Google Analytics. The visual tests use a made-up menu, so changing a product or a price doesn't affect them.

### When a visual test fails

1. Open the failed run on GitHub and download **browser-test-report**. Open its `index.html` to see the approved picture, the new one and the difference.
2. If you didn't mean to change how the site looks, fix the change.
3. If you did, run `npm run test:browser:update`, check the new pictures in `tests/browser/screenshots`, and commit them with your change.

Always update the pictures with that command, because text is drawn slightly differently outside its Docker image. A new version of `@playwright/test` brings a new browser, so it can need new pictures too.

### Known gaps

- The order form thanks the customer even when the API answers with an error status, as long as the answer is JSON.
- The order form says nothing when reCAPTCHA stops an order.

Both are listed as `todo` in `tests/unit/contact-form.test.tsx`. The tests don't cover the 404 page as GitHub Pages serves it, or browsers other than Chromium.
