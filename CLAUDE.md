# House rules: studio-site

This is the public website for Allison's one-person app studio, published with GitHub Pages from `main`. It holds the studio home page and each app's privacy and support pages. Allison works from her phone. Keep messages short.

## What lives here

- `index.md`: home page headline and intro.
- `_data/apps.yml`: the apps shown on the home page. Icons go in `assets/icons/`.
- The studio makes iPhone apps and web apps. The site's own words say "apps and games". Each app's entry says where it runs.
- `<app-slug>/privacy/index.md` and `<app-slug>/support/index.md`: copied unchanged from an app repo's `store/privacy-policy.md` and `store/support.md`. The app repo is the source. Edit the policy there first, then copy it here.
- `support/`, `privacy/`, `404.md`: studio-wide pages.
- `_layouts/`, `_includes/` and `assets/main.scss`: the site's own page frame and styles. Minima stays in `_config.yml` as a fallback and is not used.
- `assets/plates.js`: draws the picture above each app on the home page. Each app gets its own. Our own script, no libraries.
- `assets/<app-slug>/`: art an app's picture uses. `assets/skein-co/` holds copies of the Skein & Co. app art (knitted pieces, skein). The app repo is the source. Copy again from there when the art changes, and keep the file names.
- The studio's look is not about any one craft: paper, ink, Besley headings, typewriter labels and a red pencil. Subject matter belongs in an app's own picture.
- `assets/fonts/`: the heading typeface (Besley, open license), served from this site. Never load fonts from another site.
- `assets/main.scss` is built by GitHub's old Sass. Wrap mixed-unit math in `calc()`.

## Rules

- Never move, rename or delete an app's pages. Their URLs are built into shipped apps and App Store listings.
- Use relative links (no leading slash), or the `relative_url` filter, so links work under `/studio-site/`.
- No analytics, trackers, cookies or third-party scripts. The studio collects no data.
- No other plugins than the ones GitHub Pages supports. No build step.
- Plain words, short sentences, no em dashes.
- Branch and PR for every change. Never push to or force-push main.
- After a change merges, check the live page loads before telling Allison it's done.
