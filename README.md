# yadallest

Personal studio site on Cloudflare Workers. Canvas art, a game, a JS library catalog, and a security Lab.

## Layout
- `index.html`, `play.html`, `effects.html`: original pages
- `about.html`: profile and projects
- `lab/index.html` + `js/lab/*.js`: four browser-side security tools (no server code)
- `gallery.html`, `projects/`, `writing/`, `contact.html`: new pages and `css/gallery.css`, `js/graphics/*`
- `_headers`: security headers for every page, strict CSP on `/lab/*` and `/about.html`
- `.well-known/security.txt`, `robots.txt`, `sitemap.xml`, `404.html`

## Deploy
    npx wrangler deploy

## Before deploying
1. Replace the YOUR-EMAIL and YOUR-HANDLE placeholders in `about.html` and `.well-known/security.txt`.
2. Add a Floor plan link (/gallery.html) to the nav in `index.html`, `play.html` and `effects.html`.
3. Run `curl -sI https://yadallest.com` after deploy and paste it into the Lab header grader.

## Notes
- `effects.html` loads Pixi and A-Frame, which need `unsafe-eval`, so it has no CSP.
- Moving the site into a `public/` folder and pointing `assets.directory` there is cleaner than the ignore list.
