# Akash Jain — personal site

Static site built with [Astro](https://astro.build) and TypeScript, deployed to GitHub Pages at
<https://ajcode404.github.io/>. The only JavaScript shipped is the "One payment, three worlds" demo on the home page.

## Run, test, build

Requires Node 26 or later.

```sh
npm install
npm run dev                  # http://localhost:4321/, drafts are visible here
npm test                     # Vitest unit tests (demo data, player state machine, content helpers, profile)
npx astro check              # type-check .astro and .ts files
npm run build                # static output in dist/, drafts excluded
npm run check:confidential   # scan dist/ for things that must never be published (see below)
npm run preview              # serve dist/ locally at http://localhost:4321/
npm run og                   # regenerate public/og.png (commit the result)
```

## Where things live

| What | Where |
| --- | --- |
| Name, links, experience timeline, skills | `src/data/profile.ts` (single source) |
| Home page sections | `src/components/{Hero,Pillars,LatestWriting}.astro`, `src/pages/index.astro` |
| Payment demo | `src/demo/flows.ts` (data), `player.ts` (state machine), `render.ts` (SVG), `src/components/PaymentDemo.astro` |
| Posts | `src/content/writing/*.mdx` |
| Case studies / projects (not linked yet) | `src/content/caseStudies/`, `src/content/projects/` |
| Colours and type | `src/styles/global.css` |
| Site origin and base path | `site.config.mjs` (used by `astro.config.mjs` and the confidentiality check) |
| Base-aware links | `src/lib/url.ts`: use `href("/about/")` for every internal link and asset, `absoluteUrl()` for canonical/OG/RSS |

## Publishing a draft

Every entry in `src/content/writing/` has a `draft` flag in its frontmatter, and it defaults to `true`.
Drafts show (with a "Draft" badge) in `npm run dev`, but are left out of production builds: no page,
no listing, no RSS item, no sitemap entry.

To publish a post:

1. Finish the text and remove the `{/* DRAFT ... */}` comment at the top.
2. Set `draft: false` and update `date` to the publish date.
3. Run `npm run build && npm run check:confidential`, then commit and push to `main`.

Before publishing a specific post:

- **Idempotency post**: before setting `draft: false`, fix the snippet: honour `expires_at`, handle a missing
  row, and add a lease/owner token that `complete()` and `release()` check.

The home page's "Latest writing" section and the `/writing` list appear automatically once one post is published.

## Deploying

`.github/workflows/deploy.yml` has two jobs:

- **ci** runs on every push to any branch, every pull request and manual runs: `npm ci`, `npm test`,
  `npx astro check`, `npm run build`, `npm run check:confidential`.
- **deploy** runs only for pushes to `main` and manual runs on `main`, after `ci` passes, and publishes
  `dist/` to GitHub Pages. It is the only job with `pages: write` / `id-token: write`; the rest of the
  workflow is `contents: read`.

If any step fails, nothing is deployed. In the repository settings, set **Pages → Source** to **GitHub Actions**,
and add the repository secret `CONFIDENTIAL_TERMS` (see below).

The repository is `ajcode404.github.io`, so the site is served from the root (`BASE = "/"` in `site.config.mjs`).
Use `href()` from `src/lib/url.ts` for every internal link and asset, so moving under a sub-path later stays a
one-line change.

## Adding a custom domain

1. In `site.config.mjs`, set `SITE` to the new origin, e.g. `https://example.com`. Canonical URLs, the sitemap,
   RSS and the OG image URL follow.
2. Add a file `public/CNAME` containing only the domain, e.g. `example.com`.
3. DNS: for an apex domain add `A` records to `185.199.108.153`, `185.199.109.153`, `185.199.110.153`,
   `185.199.111.153` (and `AAAA` records for IPv6 if wanted); for a `www` subdomain add a `CNAME` to
   `ajcode404.github.io`.
4. In **Settings → Pages**, enter the domain, wait for the certificate, then tick **Enforce HTTPS**.

## Content rules

The site is about skills and systems, not about employers' internals:

- Employer names appear **only** in the Experience timeline on `/about`. Posts, case studies and the demo are
  anonymised ("a marketplace", "a point-of-sale platform").
- No specific figures about past work: no volumes, uptime numbers or percentage improvements.
- Contact is email, LinkedIn and GitHub only. No phone number. Location is only "Amsterdam".
- Public technologies and protocols (UPI, card schemes, Pulsar, ...) may be named; never say which employer
  built or uses what.

`scripts/check-confidentiality.mjs` enforces the checkable parts on the built output (`dist/**/*.html`, `*.xml`
including the sitemap and RSS, and the shipped `*.js`). It fails, naming the file and the term, on:

- any **private blocked term**. The list is not stored in this repo: it comes from the `CONFIDENTIAL_TERMS`
  environment variable (a GitHub Actions secret in CI) or a git-ignored `.confidential-terms` file locally, one
  term per line. Matching ignores case, allows a space before `%`/`x`/`M`, and doesn't match inside longer
  numbers. The check refuses to run with an empty list;
- `+31` or anything shaped like a Dutch mobile number;
- an employer name (taken from `src/data/profile.ts`) in any file other than `dist/about/index.html`;
- any page or link for a post whose frontmatter is not `draft: false`;
- a root-relative `href="/..."` or `src="/..."` that escapes the base path (only active when `BASE` isn't `/`).

Set or update the secret with `gh secret set CONFIDENTIAL_TERMS < .confidential-terms`.
