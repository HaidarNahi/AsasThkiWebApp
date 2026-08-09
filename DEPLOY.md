# Deploying to asasthaki.dev

The build is a fully static bundle — HTML, hashed JS/CSS, fonts and images.
There is no server runtime, no database and no build-time API. Anything that
can serve files can host it.

```
npm ci
npm run build          # → dist/
```

`dist/` is the deliverable. Upload its **contents** (not the folder itself) to
the web root.

Use `npm run build:deploy` instead if your server can serve pre-compressed
files — it writes `.gz` and `.br` alongside each asset. Netlify, Vercel and
Cloudflare compress on their own, so plain `npm run build` is right there.

---

## Before the first deploy

1. **Contact endpoint.** Set `VITE_CONTACT_ENDPOINT` (see `.env.example`) in
   your host's environment settings, or leave it unset to use the mailto
   fallback. It is read at *build* time, so changing it needs a rebuild.
2. **Real logo.** The mark is a placeholder — see "The logo" in the README.
3. **Social links.** Update the `social` array in `src/data/content.ts`; the
   handles there are placeholders.
4. **Stats.** `descent.stats` in `src/data/content.ts` carries illustrative
   figures. Replace them with real numbers before going live.

---

## Option A — Netlify / Cloudflare Pages

`netlify.toml` and `public/_headers` are already in the repo.

- Build command: `npm run build`
- Publish directory: `dist`
- Node version: 22 (set in `netlify.toml`)

Connect the repo, then add the domain under **Domain settings**. Netlify issues
the certificate automatically. The `www → apex` redirect is in `netlify.toml`.

Cloudflare Pages reads `public/_headers` too — same settings, no `netlify.toml`
needed.

## Option B — Vercel

`vercel.json` covers the rewrite, caching and security headers.

- Framework preset: **Other**
- Build command: `npm run build`
- Output directory: `dist`

Add the domain under **Settings → Domains** and set the apex as primary so
`www` redirects to it.

## Option C — cPanel / shared Apache hosting

1. `npm run build` locally.
2. Upload everything inside `dist/` to `public_html/`.
3. `.htaccess` is already in there (it ships from `public/`) and handles HTTPS,
   the `www` redirect, SPA routing, compression, caching and security headers.

Requires `mod_rewrite`, `mod_deflate`, `mod_expires` and `mod_headers` — all
standard on cPanel. Confirm your host serves `.woff2` and `.webmanifest`; the
`.htaccess` adds the MIME types if not.

## Option D — Your own VPS (nginx)

```bash
npm run build:deploy
rsync -av --delete dist/ user@server:/var/www/asasthaki/
```

Copy `deploy/nginx.conf.example` to `/etc/nginx/sites-available/asasthaki.dev`,
adjust the paths, then:

```bash
ln -s /etc/nginx/sites-available/asasthaki.dev /etc/nginx/sites-enabled/
certbot --nginx -d asasthaki.dev -d www.asasthaki.dev
nginx -t && systemctl reload nginx
```

Uncomment `brotli_static on;` if you have the `ngx_brotli` module — the
`gzip_static` line works out of the box.

---

## DNS

For a platform host (Netlify/Vercel/Cloudflare), use the records that host
gives you. For your own server:

| Type | Name | Value |
| --- | --- | --- |
| A | `@` | your server IPv4 |
| AAAA | `@` | your server IPv6 (if any) |
| CNAME | `www` | `asasthaki.dev.` |

Keep the apex canonical — every config here redirects `www` to it, and the
`<link rel="canonical">` in `index.html` points at `https://asasthaki.dev/`.

---

## Post-deploy checklist

- [ ] `https://asasthaki.dev` loads and the intro counter reaches 100
- [ ] `http://` and `www.` both redirect to the canonical apex
- [ ] Both Enter buttons work; sound plays on the "with sound" path
- [ ] Scroll through all five acts — the capabilities rail pins and scrubs
- [ ] Contact form: submits to your endpoint, or opens a pre-filled mail client
- [ ] `/robots.txt` and `/sitemap.xml` resolve
- [ ] Paste the URL into Slack, WhatsApp or X — the OG card renders
- [ ] Real phone, not just a narrow desktop window
- [ ] `curl -sI https://asasthaki.dev | grep -i strict-transport` returns HSTS

If the site loads but the scene is missing, open the console: a blocked
`connect-src`/`script-src` in the CSP is the usual cause after adding an
external form endpoint.

---

## Updating content later

Copy lives in `src/data/content.ts`, identity in `src/lib/brand.ts`. Edit,
rebuild, redeploy — the shell is set to `must-revalidate`, so returning
visitors pick up a new build on their next load while the hashed assets stay
cached for a year.
