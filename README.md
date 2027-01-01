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
- Edit portfolio projects in `assets/portpolio.json`. The page loads the file in the browser, and each project's `description` is rendered as Markdown (headings, lists, emphasis, links, images, code and quotes; raw HTML is escaped). A project's `url` (http/https only, otherwise ignored) is shown as a link in the project detail dialog.
- Edit styles in `assets/css/site.css`, and browser behavior in `assets/js/site.js`.
- Commit the generated HTML alongside the source so static hosting can serve it without a build step.
- Existing deployment, domain and advertising files remain in place. No remote font, analytics or AI service is loaded by the new pages.
- A destination hostname is not inferred for canonical URLs or a sitemap. Configure the approved production URL before adding these.

## Brand assets

The supplied CI image is stored at `assets/brand/logo.png` and displayed at its original aspect ratio. The primary brand color is `#004C8E`; lighter blue accents support text on dark backgrounds. Shared logo markup is generated in `scripts/build.mjs`, and color tokens live in `assets/css/site.css`.

The build embeds the same logo in a self-contained SVG favicon, preserving the supplied artwork without redrawing it. After replacing the PNG, run `npm run build` to update image dimensions and the favicon.

## Consultation form

The form validates input, offers a review screen, and opens the visitor's mail app with a prepared message when the final send button is pressed. The recipient address is not written as a complete address in the page or scripts; it is assembled from separate parts only at that click, to make automated email collection harder. Copy and text-file export are available before submission. Input is not written to browser storage or a URL. Native submission is disabled without JavaScript.

The earlier request API (`POST https://work.cultr.camp/request`) and Cloudflare Turnstile integration remain in `assets/js/inquiry.mjs`, `assets/js/turnstile.mjs` and [docs/turnstile.md](docs/turnstile.md), but the current contact page does not load or call them. Mail delivery depends on the visitor's mail app; the page cannot confirm that a message was sent.

Before publishing, confirm the recipient mailbox and its data handling, then perform an authorized end-to-end check from a real mail app. No fabricated portfolio, testimonial, delivery deadline or performance metric is included.
