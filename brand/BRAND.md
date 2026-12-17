# Instruments: brand guide

![Instruments by Bowo Prasetyo](logo.png)

**Instruments by Bowo Prasetyo** is the name for this collection of open-source apps.
Tagline: *Open-source software that runs in your browser and keeps your work yours.*

## The idea

An instrument is something you can trust because you can check it. Several projects are named after one (Plumb, Assay, Tenbin 天秤), and all of them show their working: Assay verifies proof of work, Kovrune checks every quote, Intact changes nothing you didn't touch, and the labs ask learners to predict before they see the evidence.

The quiet practices (Engawa, Tsugite, Ishizue, Tsumugi and Shikii) are a different register. They measure nothing, and their names come from the Japanese house and its crafts rather than from instruments. They keep the same promises, though: no accounts, nothing uploaded, and what you write stays on your device.

The colours come from old laboratory instruments: dark green enamel, brass fittings and paper scales.

## The mark

A dial in an enamel-green tile: a ring, four ticks for the quarters and a brass needle taking a reading.

| File | Use |
|---|---|
| `mark.svg` | The mark on its own: avatars, small spaces |
| `logo.svg` | Mark with wordmark, on light backgrounds |
| `logo-dark.svg` | Mark with wordmark, on dark backgrounds |
| `logo.png` | Raster logo for places that don't take SVG (this file, READMEs) |
| `../favicon.svg`, `../favicon.ico` | Browser tab. Drops the ticks so it stays clear at 16 px |
| `../apple-touch-icon.png`, `../icon-192.png`, `../icon-512.png` | Home-screen icons: a square tile with the dial inside the safe zone, so systems can round or mask the corners |
| `../og-image.png` | Preview image when a link to the site is shared |

Keep clear space around the mark of at least a quarter of its width. Don't recolour, rotate or stretch it, and don't put it on a busy photo. The mark stays enamel green and brass in both light and dark themes.

## Type

- **Wordmark and headings:** Charter (Bitstream Charter), a serif drawn for clarity at any size. In the SVG logos the wordmark is converted to outlines, so it looks the same everywhere. On the page it falls back to Iowan Old Style, Palatino or Georgia where Charter isn't installed.
- **Byline and body text:** the system sans-serif. In the logos the byline is Inter Medium in capitals with wide spacing.
- **Labels and code:** the system monospace.

## Colour

| Name | Light theme | Dark theme | Use |
|---|---|---|---|
| Enamel | `#1f3a2e` | (mark only) | The mark tile; accent and italic emphasis in light theme |
| Brass | `#f2c879` | `#f2c879` | The needle; accent in dark theme |
| Brass text | `#8f6619` | `#f2c879` | Small labels such as the eyebrow |
| Paper | `#f6f2ea` | `#14130f` | Page background |
| Card | `#fffdf9` | `#1e1d18` | Cards and panels |
| Line | `#e3dccd` | `#2e2c25` | Borders and rules |
| Ink | `#1c1b18` | `#f1ece1` | Main text |
| Ink 2 | `#57534b` | `#bdb6a7` | Secondary text |
| Ink 3 | `#6f6a60` | `#8c8576` | Captions and tags |

Each area of the site has its own colour:

| Area | Light theme | Dark theme |
|---|---|---|
| Learn science | `#2f6b8f` | `#7ab8dd` |
| AI on your machine | `#8a4fb0` | `#c79ae6` |
| Private everyday tools | `#a64a26` | `#ee9a73` |
| Explore and build | `#3d7a4a` | `#8fcf9b` |
| Quiet practices | `#a3456c` | `#eb98b8` |

Every text colour above passes WCAG AA (4.5:1) on both the paper and card backgrounds of its theme.

## Linking back from an app

Every app links back to this page, so someone who finds one app can find the rest. The link is the same everywhere:

- **Address:** the page in the app's language, with no tracking or query parameters:

  | App language | Address |
  |---|---|
  | Indonesian | `https://bowo-prasetyo.github.io/projects/id/` |
  | Japanese | `https://bowo-prasetyo.github.io/projects/ja/` |
  | English, or any language the page isn't in yet | `https://bowo-prasetyo.github.io/projects/` |

  An app that switches language at runtime switches the link too.
- **Text:** the name, then what the page is. It follows the app's language and never translates the name:

  | Language | Text |
  |---|---|
  | English | Instruments, all apps by Bowo Prasetyo |
  | Indonesian | Instruments, semua aplikasi Bowo Prasetyo |
  | Japanese | Instruments：Bowo Prasetyo のアプリ一覧 |

  An app in other languages follows the same pattern, such as "Instruments, alle Apps von Bowo Prasetyo". An app shown in one language only uses that language.
- **Mark:** a small dial before the text, drawn in the text colour so it suits the app's own theme. It is decoration, hidden from screen readers, and the link keeps its name from the text:

  ```html
  <svg class="instruments-mark" viewBox="0 0 24 24" width="14" height="14" aria-hidden="true" focusable="false"><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="2" /><path d="M12 12 17 6.5" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" /><circle cx="12" cy="12" r="2" fill="currentColor" /></svg>
  ```

  ```css
  .instruments a { white-space: nowrap; }
  .instruments-mark { display: inline-block; vertical-align: -0.15em; margin-right: 0.3em; }
  ```

- **Place:** where the app already credits itself or names its licence, usually the footer, otherwise the About, Help or Settings page. It is quiet: the app's own link style and size, never a banner or a button.

## In other languages

The page is in English, Indonesian and Japanese (see the [README](../README.md#languages)).

- **Never translated:** the name *Instruments*, the app names (Tenbin keeps its 天秤), licences, tech tags and "GitHub". The header lockup *Instruments by Bowo Prasetyo* stays in English, as in the logo; in running text the byline is translated ("Instruments karya Bowo Prasetyo", "Instruments 制作：Bowo Prasetyo").
- **Emphasis:** the italic enamel-green phrases of the headline. Japanese has no italic, so there the same phrases are only coloured, and each stays on one line.
- **Type:** Latin text keeps Charter and the system sans in every language. Japanese falls through to Hiragino Mincho, Yu Mincho or Noto Serif JP for headings, and to Hiragino Sans, Yu Gothic or Noto Sans JP for text. Japanese headings have no negative tracking.
- **Voice:** Indonesian uses *Anda* and "browser" rather than "peramban", as most Indonesian software does. Japanese uses polite です／ます in sentences and plain noun phrases in headings.
- **Preview images:** each language has its own `og-image.png`, drawn by `tools/og.mjs`.
