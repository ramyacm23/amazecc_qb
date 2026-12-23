# Question Bank

A standalone version of the **Question Bank** tool from AmazeCC
(Tools & Utilities → Question Bank), styled with the AmazeCC design system
(amazeui tokens, Geist / DM Sans, 24px tiles, accent palettes, light & dark).

**Live:** https://ramyacm23.github.io/amazecc_qb/

## Features

- **Courses** — every course with approved papers; search (`/` to focus), sort A–Z or by paper count, star courses, "Jump back in" recents.
- **Papers** — grouped by year, filter by exam type (CAT / FAT / Quiz / Assignment), colour-coded, open the PDF in one tap.
- **Practice** — every extracted question with LaTeX rendering:
  - MCQs mark right/wrong instantly; accuracy ring and progress bar per course
  - filter by MCQ / Descriptive / Unattempted / Got wrong / Bookmarked, by paper, by topic, or full-text search
  - shuffle, reveal/hide all descriptive answers, reset progress
- **Quiz mode** — one question at a time with a score at the end. Keys: `1–4`/`A–D` answer, `Space` reveal, `← →` move, `Esc` exit.
- **Saved** — bookmark questions from any course into one revision set.
- **Appearance** — Light / Dark / System, and the AmazeCC accent palettes (Indigo, Forest, Rose, Amber, Neon Pink).
- **Shareable links** — `?course=BACHY101&tab=practice`.

Progress, bookmarks and preferences stay in the browser (localStorage). Paper
uploads need an Amaze ID session, so they stay in the main AmazeCC app.

Data comes from the public AmazeCC QBank API (`https://hono.amazecc.com/api/qbank`);
override at build time with `VITE_QBANK_API=<url>`.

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
