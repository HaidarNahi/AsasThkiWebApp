# asasthaki.dev

The website of Asas Thaki (أساس ذكي). It's built with Astro. Arabic is at `/` and English is at `/en/`.

```bash
npm install
npm run dev          # local development (the CSP only applies to built pages)
npm run build:site   # type checks, then the build
npm run preview      # serves the built site, with its CSP
```

- **Text:** `src/i18n/`. Both languages must have the same entries, or the build fails.
- **Facts that change over time:** `src/config/facts.ts`.
- **Hero wall:** `src/islands/wall/wall.json` sets the lettering, colours and camera for both the live wall and the Blender images.
- **Never redirect `/?lang=ar` to `/`.** See `public/_redirects`.
- Any build without `SITE_ENV=production` is marked `noindex`.

`main` is the live site. Please make changes in a branch and open a pull request.
