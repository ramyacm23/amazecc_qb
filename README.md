# Question Bank

A standalone, read-only version of the **Question Bank** tool from AmazeCC
(Tools & Utilities → Question Bank). Browse previous years' CAT / FAT / quiz
papers and practise the extracted questions (MCQs with instant feedback,
descriptive questions with reveal-able answers, LaTeX rendering).

Data comes from the public AmazeCC QBank API (`https://hono.amazecc.com/api/qbank`).
Override it at build time with `VITE_QBANK_API=<url>`.

Paper uploads are not part of this app: they require an Amaze ID session, so
they stay in the main AmazeCC app.

## Develop

```bash
npm install
npm run dev
```

## Deploy

Pushing to `main` runs `.github/workflows/deploy.yml`, which builds and publishes
to GitHub Pages. One-time setup: **Settings → Pages → Source: GitHub Actions**.

`?course=CODE` links straight to a course, e.g. `…/?course=BACHY101`.

## License

GPL-3.0-only. Components are ported from AmazeCC (GPL-3.0-only).
