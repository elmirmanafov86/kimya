# My Pages — a gallery for HTML pages

Drop an `.html` file into the `pages` folder and it shows up on the gallery homepage automatically, with search, categories and a "Copy link" button.

## One-time setup (about 10 minutes)

1. **Create the GitHub repo**
   - On github.com click **New repository**, name it e.g. `my-pages`, keep it Public or Private, click **Create**.
   - On the empty repo page click **uploading an existing file**, then drag in *everything* from this folder (`build.js`, `netlify.toml`, `.gitignore`, `README.md` and the `pages` folder). Click **Commit changes**.
   - Tip: `.gitignore` is a hidden file on Mac/Windows. If you can't see it, skip it; it's optional.

2. **Connect Netlify**
   - In Netlify: **Add new site → Import an existing project → GitHub**, pick `my-pages`.
   - The settings fill in automatically from `netlify.toml` (build command `node build.js`, publish directory `dist`). Click **Deploy**.
   - Under **Site configuration → Change site name** choose a nice address, e.g. `elmir-pages.netlify.app`.

3. **Optional: your own domain**
   - Netlify → **Domain management → Add a domain**, e.g. `pages.olympiadlist.com`, then add the CNAME record it shows you in Namecheap.

## Adding a new page (every time)

1. Save the HTML page Claude made (download it as `.html`).
2. Give it a clean file name: `r3-1-proton-transfer-quiz.html` (lowercase, hyphens, no spaces).
3. On GitHub open the `pages` folder → choose a category folder (or the `pages` folder itself) → **Add file → Upload files** → drag the file in → **Commit changes**.
4. Netlify rebuilds in under a minute. The page is now on the homepage.

Share link format: `https://YOUR-SITE.netlify.app/pages/chemistry/r3-1-proton-transfer-quiz.html`

## How the gallery reads your pages

| What you see | Where it comes from |
|---|---|
| Card title | the page's `<title>` tag (otherwise the file name) |
| Card description | `<meta name="description" content="...">` (optional) |
| Category | the folder inside `pages/` — e.g. `pages/chemistry/` → "Chemistry". Files directly in `pages/` → "General" |
| Date | when you last committed the file; newest first |

- **New category:** when uploading on GitHub, type `newfolder/` before the file name, e.g. `myp-science/` — GitHub creates the folder.
- **Remove a page:** delete the file on GitHub. It disappears after the rebuild.
- **Pages with images or extra files:** put them in their own folder, e.g. `pages/chemistry/titration-lab/index.html` plus its images in the same folder.
- **Change the site name/subtitle:** edit the two lines at the top of `build.js` (`SITE_TITLE`, `SITE_SUBTITLE`).
- **Delete the two sample pages** once you've added your own.

## Keeping something private

Everything in this site is public to anyone with the link. For pages that should stay internal (student data, marks), don't put them here. Netlify's password protection requires a paid plan.
