# studio-site

The studio's public website, published free with GitHub Pages at **https://allisonwhilden.github.io/studio-site/**.

The studio makes iPhone apps and web apps. This site is their home page. Every App Store app also needs a public privacy policy URL and support URL. They live here, and each app's Settings screen links to them. The site is plain Markdown: GitHub Pages turns it into web pages, with no code to maintain.

## Turn on GitHub Pages (once)

1. On github.com, open this repo, then **Settings**, then **Pages**.
2. Under **Build and deployment**, set Source to **Deploy from a branch**.
3. Pick branch **main** and folder **/ (root)**, then **Save**.
4. Wait a minute or two, then open https://allisonwhilden.github.io/studio-site/.

Keep this repo **public**: on the free GitHub plan, Pages only works for public repos.

## Add an app's pages

When `scripts/new-app.sh` runs in an app repo, it prints two paths, for example:

```
tide-timer/privacy/index.md   copy of store/privacy-policy.md
tide-timer/support/index.md   copy of store/support.md
```

1. Create those two files here, and paste in the whole content of the app repo's `store/privacy-policy.md` and `store/support.md`, including the `---` lines at the top.
2. Add the app to the top of `_data/apps.yml`. The notes at the top of that file say what each line means. For a web app, set `platform: Web` and put where it opens in `web:`. Its icon goes in `assets/icons/` when there is one.
3. Commit, wait a minute, and check that both pages open:
   - https://allisonwhilden.github.io/studio-site/tide-timer/privacy/
   - https://allisonwhilden.github.io/studio-site/tide-timer/support/
4. Do this before you submit the app. App Review opens these links.

A Claude session that has both the app repo and this repo can do steps 1 and 2 for you.

## Rules

- **Never move, rename or delete an app's pages.** Their addresses are built into apps that people have installed.
- **Don't rename this repo.** That changes every address.
- A custom domain is fine. Set it up before the first App Store release (Settings, Pages, Custom domain), then change `SITE_URL` in the template repo's `scripts/studio.conf`.
- No analytics, trackers or cookies. The studio collects no data, and that includes the website.
- Plain words and no em dashes, as in the apps.

## Placeholders to replace

- **Support email:** `support@yourstudio.example` in `support/index.md` and `privacy/index.md`.

Use the same values as `scripts/studio.conf` in the template repo.

## Files

| File | What it is |
| --- | --- |
| `_config.yml` | Site name, description and the promise |
| `index.md` | Home page headline and intro. A word between `*stars*` gets the pencil underline |
| `_data/apps.yml` | The apps shown on the home page |
| `about/index.md` | About the studio: its mission and what it stands for |
| `support/index.md` | Studio support page |
| `privacy/index.md` | Studio privacy page |
| `404.md` | Page for broken links |
| `assets/main.scss` | Styles: colors, type, layout and dark mode |
| `assets/plates.js` | Draws the picture above each app on the home page |
| `assets/fonts/` | The heading typeface, Besley, and its open license |
| `assets/mark.svg`, `assets/icons/` | The studio mark and the app icons |
| `assets/skein-co/` | Art for the Skein & Co. picture: the knitted pieces and the skein. Copied from the app repo, which is the source |
| `_layouts/`, `_includes/` | The page frame: top menu (Apps, About), home page layout and footer (About, Support, Privacy) |
| `<app-slug>/privacy/index.md`, `<app-slug>/support/index.md` | Each app's pages, copied from the app repo |
