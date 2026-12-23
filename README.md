# Question Bank

A standalone version of the **Question Bank** tool from AmazeCC
(Tools & Utilities → Question Bank), styled with the AmazeCC design system
(amazeui tokens, Geist / DM Sans, 24px tiles, accent palettes, light & dark).

**Live:** https://ramyacm23.github.io/amazecc_qb/

## Features

- **Courses** — real course names (from the FFCS catalogue), filters **All / Current Semester / Completed / Community / Starred**, search (`/` to focus), sort A–Z or by paper count, "Jump back in" recents.
- **My courses** — pick your current and completed courses once (autocomplete over 1,275 VIT courses); they power the semester filters and badges.
- **Upload Paper** — same form as AmazeCC (course, type, sem, year, title, link) with course autocomplete, an auto-generated title, live link checks, and a saved draft across sign-in. Submissions go to the same admin moderation queue.
- **Papers** — grouped by year, filter by exam type (CAT / FAT / Quiz / Assignment), colour-coded, open the PDF in one tap.
- **Practice** — every extracted question with LaTeX rendering:
  - MCQs mark right/wrong instantly; accuracy ring and progress bar per course
  - filter by MCQ / Descriptive / Unattempted / Got wrong / Bookmarked, by paper, by topic, or full-text search
  - shuffle, reveal/hide all descriptive answers, reset progress
- **Quiz mode** — one question at a time with a score at the end. Keys: `1–4`/`A–D` answer, `Space` reveal, `← →` move, `Esc` exit.
- **Saved** — bookmark questions from any course into one revision set.
- **Appearance** — Light / Dark / System, and the AmazeCC accent palettes (Indigo, Forest, Rose, Amber, Neon Pink).
- **Shareable links** — `?course=BACHY101&tab=practice`.

Progress, bookmarks, your course list and preferences stay in the browser (localStorage).

## Upload sign-in (one-time, needs an AmazeCC operator)

Uploading requires an Amaze ID session (OIDC + PKCE + DPoP, same as AmazeCC). This app
is its own public OAuth client, `amazecc-qbank`, and Amaze ID only accepts registered
redirect URIs — until it is registered, sign-in shows `invalid_client`. Register it in
the `amazecc-auth` D1 (see `amazecc-api/docs/01-authentication/amaze-id-migration.md`):

```sh
pnpm exec wrangler d1 execute amazecc-auth --remote --command "
INSERT INTO oauthClient (id, clientId, name, redirectUris, grantTypes, responseTypes,
  tokenEndpointAuthMethod, applicationType, requirePKCE, skipConsent, disabled, scopes,
  createdAt, updatedAt, clientDiscoveryId)
VALUES (lower(hex(randomblob(16))), 'amazecc-qbank', 'AmazeCC Question Bank',
  '[\"https://ramyacm23.github.io/amazecc_qb/\"]', '[\"authorization_code\",\"refresh_token\"]', '[\"code\"]',
  'none', 'web', 1, 1, 0, '[\"openid\",\"profile\",\"email\",\"offline_access\"]',
  (strftime('%Y-%m-%dT%H:%M:%fZ','now')), (strftime('%Y-%m-%dT%H:%M:%fZ','now')), null)"
```

Use `VITE_OIDC_CLIENT_ID` / `VITE_AUTH_URL` at build time to point at another client or IdP.

Data comes from the public AmazeCC QBank API (`https://hono.amazecc.com/api/qbank`);
override at build time with `VITE_QBANK_API=<url>`.

## Course catalogue

`src/data/courses.json` (code → title) is generated from the FFCS CSVs bundled with AmazeCC:

```bash
node scripts/build-catalogue.mjs ../AmazeCC/public/ffcs
```

Includes data from CodeChef VIT's FFCS-inator (MIT © 2025 CodeChef-VIT).

## Develop

```bash
npm install
npm run dev
```

## Deploy

Every push to `main` runs `.github/workflows/deploy.yml`, which builds and publishes
to GitHub Pages (Settings → Pages → Source: **GitHub Actions**).

## License

GPL-3.0-only. Question components are ported from AmazeCC (GPL-3.0-only); theme
tokens are adapted from `@amazecontinuityprojects/amazeui` (ISC).
