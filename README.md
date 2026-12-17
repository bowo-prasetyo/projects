<img src="brand/logo.png" alt="Instruments by Bowo Prasetyo" height="64">

# Instruments by Bowo Prasetyo

Open-source software that runs in your browser and keeps your work yours.

Live at <https://bowo-prasetyo.github.io/projects/>.

One page that brings all my browser apps together: [`index.html`](index.html). Research and other projects that aren't browser apps are on [my GitHub profile](https://github.com/bowo-prasetyo).

It is a static site with no external fonts and no analytics. To publish it, turn on GitHub Pages for this repository (Settings → Pages → Deploy from a branch → `main`, `/ (root)`).

## Languages

The page is in English at [`/projects/`](https://bowo-prasetyo.github.io/projects/), Indonesian at [`/projects/id/`](https://bowo-prasetyo.github.io/projects/id/) and Japanese at [`/projects/ja/`](https://bowo-prasetyo.github.io/projects/ja/). Each is a complete HTML page with its own title, description, preview image and `hreflang` links, so search engines and visitors without JavaScript get it in their language. A language menu in the header links them.

| What | Where |
|---|---|
| Every word on the page, per language | `locales/en.json`, `locales/id.json`, `locales/ja.json` |
| Names, links, icons, tech tags (never translated) | `src/catalog.json` |
| Styles and behaviour, shared by all languages | `assets/site.css`, `assets/site.js` |
| The pages, generated: don't edit | `index.html`, `id/index.html`, `ja/index.html` and their `site.webmanifest` |

After changing any of the first three, rebuild the pages (Node 18 or later, no dependencies) and commit the result:

```bash
node tools/build.mjs
```

`node tools/build.mjs --check` writes nothing; it fails if a page is out of date, a translation key is missing or unknown, a placeholder or rich-text tag differs, a plural form is missing, localized metadata is incomplete, or search keywords are not localized. Missing translations fail CI unless the exact key is explicitly listed in `tools/i18n-fallbacks.json`; approved fallbacks remain visibly marked `lang="en"`. Keep that allowlist empty unless a temporary fallback is intentional. Shared Indonesian/Japanese terminology decisions live in `tools/i18n-glossary.json.

**To add a project:** add it to `projects` in `src/catalog.json`, add its `tag`, `desc` and `keys` under the same id in each `locales/*.json`, then build. Search covers the visitor's language and the English keywords, so "pdf" works everywhere.

**To add a language:** copy `locales/en.json` to `locales/<code>.json`, fill in `_meta` (for right-to-left scripts set `"dir": "rtl"`; the CSS uses logical properties, so the layout mirrors), translate, add the code to `locales` in `src/catalog.json`, then run `node tools/og.mjs <code>` for its preview image and `node tools/build.mjs`. Plurals follow the [CLDR categories](https://www.unicode.org/cldr/charts/latest/supplemental/language_plural_rules.html) for the language: give exactly the forms it uses. In messages, `{name}` is a placeholder, `<em>` marks emphasis, and `<link>` marks the linked words; keep them, but move them wherever the sentence needs them.

`tools/og.mjs` draws the 1200×630 preview image from the language's headline and area names. It needs Playwright and the fonts listed at the top of the file. The English `og-image.png` is the original artwork, which the script reproduces closely but not pixel for pixel; regenerate it only when the English headline changes. When only the areas change, keep each image's headline and replace just the row of area chips (everything below y = 490) with the freshly drawn one, so the artwork stays as it was.

The logo, icons, colours and type are described in the [brand guide](brand/BRAND.md).
