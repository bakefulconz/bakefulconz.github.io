## Summary

This is the source code for the website bakeful.co.nz

## Development

- `npm run dev` starts the Vite development server on http://localhost:3000.
- `npm run build` type-checks the application and creates the static site in `out/`.
- `npm run preview` serves the built site locally, at the same address.
- `npm test` runs the unit tests. `npm run test:watch` re-runs them as you edit.
- `npm run test:browser` builds the site, then runs the browser and visual tests. It needs [Docker](https://docs.docker.com/get-docker/).
- `npm run test:browser:update` does the same, and approves how the site looks now.

## Staging and production

The build pipeline puts the same build on staging, then on production once that is approved. The site looks at its own address to choose which order API and reCAPTCHA key to use:

| Address | Order API | reCAPTCHA key |
| --- | --- | --- |
| `bakeful.co.nz`, `www.bakeful.co.nz` | `api.bakeful.co.nz` | Production's |
| `staging.bakeful.co.nz`, `localhost` and anywhere else | `staging-api.bakeful.co.nz` | Staging's |

Both are set in `src/utilities/get-settings.ts`. The site keys there are public. Their secrets belong to the API and must never be in this repository.

From your own computer, use the order form at `http://localhost:3000`. From any other local address it reports a failure even if the order was sent, because the browser won't let the page read the staging API's answer. Orders from your own computer or from staging are emailed to the staging inbox.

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

The tests don't cover the 404 page as GitHub Pages serves it, or browsers other than Chromium.
