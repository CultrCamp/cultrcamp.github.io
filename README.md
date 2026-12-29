# Business website

Dependency-free static website with a homepage, three service pages, a project process and FAQ page, and a consultation form.

## Development

Requires Node.js 20 or later. No package installation is needed.

```sh
npm run build
npm run dev
```

Open the local preview address printed by the server. Run `npm test` for request handling and generated-page checks.

## Editing and deployment

- Edit page content and shared navigation in `scripts/build.mjs`, then run `npm run build`.
- Edit styles in `assets/css/site.css`, and browser behavior in `assets/js/site.js`.
- Commit the generated HTML alongside the source so static hosting can serve it without a build step.
- Existing deployment, domain and advertising files remain in place. No remote font, analytics or AI service is loaded by the new pages.
- A destination hostname is not inferred for canonical URLs or a sitemap. Configure the approved production URL before adding these.

## Brand assets

The supplied CI image is stored at `assets/brand/logo.png` and displayed at its original aspect ratio. The primary brand color is `#004C8E`; lighter blue accents support text on dark backgrounds. Shared logo markup is generated in `scripts/build.mjs`, and color tokens live in `assets/css/site.css`.

The build embeds the same logo in a self-contained SVG favicon, preserving the supplied artwork without redrawing it. After replacing the PNG, run `npm run build` to update image dimensions and the favicon.

## Consultation form

The form validates input, offers a review screen, and calls the request API only after explicit submission and a fresh Turnstile response. Copy and text-file export are available before submission. Input is not written to browser storage or a URL. Native submission is disabled without JavaScript.

Turnstile uses the supplied existing widget and loads Cloudflare's official script only at the review step. Tokens are submitted in `cf-turnstile-response` and are excluded from inquiry summaries and exports. The existing API must validate them using Siteverify, including the expected `contact` action and approved frontend hostname. See [the Turnstile integration contract and pending server validation](docs/turnstile.md). No secret has been retrieved, stored or exposed by this project.

The receiving API must implement [the request contract](docs/request-api.md), including cross-origin responses and server-side idempotency. The frontend is ready for that contract; the backend is a separate deployment. A successful local test does not verify the production receiver.

Before publishing, confirm the request service and its data handling, then perform an authorized end-to-end acceptance check. No fabricated portfolio, testimonial, delivery deadline or performance metric is included.
