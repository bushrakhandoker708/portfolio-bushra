# Bushra Khandoker: portfolio

Personal and academic portfolio for a Computer Science undergraduate at Swansea University. It presents software projects, an ongoing independent study with small language models, education, achievements, experience and artwork.

## Development

Requires Node.js 20 or newer.

```bash
npm ci
npm run dev
npm run build
npm run preview
```

The site uses React, React Router and Vite. The build prerenders each public route with its own metadata and generates redirects, a sitemap and a 404 page. Vercel serves `dist/` using `vercel.json`.

## Content

- `src/data/`: project descriptions, research results, profile, education and achievements.
- `src/universe/`: the homepage, a page of its own. Its 3D models come from `blender/`.
- `src/relevia/`: the Relevia case study at `/research/relevia`, a page of its own. Its figures come from `src/data/relevia/manifest.json`, which `scripts/relevia-evidence.mjs` makes from the two repositories.
- `src/diffusion/`: the diffusion study at `/research/diffusion`. `scripts/diffusion-evidence.mjs` collects its measurements.
- `src/wayletter/`: the WayLetter project page at `/projects/wayletter`, with recordings made on Android emulators using local test data.
- `src/pages/`: the other public pages, including the wine-classification project at `/projects/wine-quality`.
- `src/assets/img/`: optimised screenshots and artwork.
- `src/tests/` and `e2e/`: data consistency, route, accessibility and navigation checks.

Personal study notes are not part of the public site. The former ML Lab URLs redirect to Projects. Original assets, the old CV and working documents stay local and are excluded from publication.

Keep descriptions grounded in the linked source code. State the author's contribution and distinguish implemented functionality, measured results and planned work. Keep personal working documents out of public links. Research figures should include the evaluation conditions and limitations.

## Verification

```bash
npm test
npm run test:e2e  # after npm run build
node scripts/check-universe.mjs  # homepage, with node scripts/serve.mjs running
node scripts/check-relevia.mjs
node scripts/check-studies.mjs  # diffusion and wayletter
```

The browser tests cover desktop and mobile layouts, direct route loading, metadata, accessibility, redirects and navigation.

## Contact

[bushrakhandoker2@gmail.com](mailto:bushrakhandoker2@gmail.com) · [GitHub](https://github.com/bushrakhandoker708)

## Master's application edition · 18 December 2026

Serve the built site over HTTP at the domain root; opening index.html from disk will not resolve asset URLs. The contact form requires the server function and mail settings described in .env.example. Keep secrets outside source control. Static hosting supports the email link.

Edit academic-cv.html after installing the fonts via npm ci. Print it to A4 without browser headers or footers and replace public/cv/Bushra-Khandoker-CV.pdf. Rebuild the site. Check the degree wording, dates, marks and current modules against university records before submitting. Confirm your personal HEXALOCK work and permissions for coursework screenshots. Only use public summaries of assessed work until release is permitted. The BRFSS material is a proposed comparison. No results are claimed.

## Adding a credential

Put the original PDF in `public/credentials`, take its artwork out with `scripts/credential-art.py`, add an entry to `src/data/credentials.js`, then make its still with `scripts/credential-still.mjs` against a running build. The academic overview and CV page pick it up from there. A journey milestone is added in `src/data/journey.js`, the PDF CV in `academic-cv.html`, and the new PDF must be approved in `src/tests/content-safety.test.js`.
