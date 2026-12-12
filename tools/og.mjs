#!/usr/bin/env node
// Draws the link-preview image (1200×630) for each language from its locale file.
//
//   node tools/og.mjs            every language
//   node tools/og.mjs id ja      only these
//
// Needs Playwright with Chromium, and these fonts installed: Bitstream Charter and Inter for Latin text,
// Noto Serif CJK JP and Noto Sans CJK JP for Japanese (Debian/Ubuntu: fonts-noto-cjk fonts-noto-cjk-extra).
// The headline is the page's "heading" message, so the image always says what the page says.
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = p => JSON.parse(readFileSync(join(ROOT, p), "utf8"));
const catalog = read("src/catalog.json");
const wanted = process.argv.slice(2).length ? process.argv.slice(2) : catalog.locales;
const { chromium } = createRequire(import.meta.url)("playwright");

const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const get = (obj, key) => key.split(".").reduce((o, k) => o?.[k], obj);

// Per-script type settings. Japanese has no italic, so emphasis is colour only, and lines need more air.
const TYPE = {
  latin: { serif: '"Bitstream Charter", Charter, serif', sans: 'Inter, sans-serif', size: 76, lineHeight: 80, emStyle: "italic", tracking: "-0.055em", emTracking: "inherit" },
  ja: { serif: '"Bitstream Charter", "Noto Serif CJK JP", serif', sans: 'Inter, "Noto Sans CJK JP", sans-serif', size: 64, lineHeight: 92, emStyle: "normal", tracking: "0", emTracking: "inherit" },
};

// The faint dial behind the headline: a ring with sixty ticks, longer every five.
const ticks = Array.from({ length: 60 }, (_, i) => {
  const major = i % 5 === 0, a = (i * 6 * Math.PI) / 180, r1 = 228, r2 = major ? 198 : 214;
  const p = r => `${(Math.cos(a) * r).toFixed(1)} ${(Math.sin(a) * r).toFixed(1)}`;
  return `<path d="M${p(r1)}L${p(r2)}" stroke-width="${major ? 8 : 4}"/>`;
}).join("");
const DIAL = `<svg class="dial" viewBox="-260 -260 520 520" width="520" height="520"><g fill="none" stroke="#e6e4dc" stroke-linecap="round"><circle r="244" stroke-width="20"/>${ticks}</g></svg>`;
const MARK = readFileSync(join(ROOT, "brand/mark.svg"), "utf8");
// Area colours from the light theme in the stylesheet, e.g. "--learn: #2f6b8f;".
const css = readFileSync(join(ROOT, "assets/site.css"), "utf8");
const colour = name => css.match(new RegExp(`${name}:\\s*(#[0-9a-f]{6})`, "i"))[1];

function html(lang) {
  const messages = read(`locales/${lang}.json`), en = read(`locales/${catalog.locales[0]}.json`);
  const m = key => get(messages, key) ?? get(en, key);
  const type = TYPE[lang] || TYPE.latin;
  const heading = esc(m("heading")).replace(/&lt;(\/?)em&gt;/g, "<$1em>");
  const chips = catalog.groups.map(g => `<span class="chip"><i style="background:${colour(g.color)}"></i>${esc(m(`groups.${g.id}.name`))}</span>`).join("");
  return `<!DOCTYPE html><html lang="${lang}"><head><meta charset="utf-8"><style>
    * { margin: 0; box-sizing: border-box; }
    body { width: 1200px; height: 630px; background: #f6f2ea; color: #1c1b18; position: relative; overflow: hidden; }
    .dial { position: absolute; left: ${1040 - 260}px; top: ${160 - 260}px; }
    .brand { position: absolute; left: 80px; top: 72px; display: flex; gap: 24px; align-items: flex-start; }
    .brand svg { width: 72px; height: 72px; }
    .name { font: 48px/1 "Bitstream Charter", Charter, serif; letter-spacing: 0; margin-top: 3px; }
    .by { font: 500 13px/1 Inter, sans-serif; letter-spacing: .12em; color: #6f6a60; margin-top: 6px; padding-left: 2px; }
    h1 { position: absolute; left: 80px; top: 207px; width: 1000px; font: 400 ${type.size}px/${type.lineHeight}px ${type.serif};
         letter-spacing: ${type.tracking}; word-break: auto-phrase; line-break: strict; }
    h1 em { font-style: ${type.emStyle}; color: #1f3a2e; letter-spacing: ${type.emTracking}; }
    .chips { position: absolute; left: 80px; top: 511px; display: flex; gap: 12px; flex-wrap: wrap; width: 1060px; }
    .chip { display: inline-flex; align-items: center; gap: 12px; height: 46px; padding: 0 20px; border: 1px solid #e3dccd;
            border-radius: 999px; background: #fffdf9; font: 400 21px/1 ${type.sans}; color: #57534b; }
    .chip i { width: 11px; height: 11px; border-radius: 50%; }
  </style></head><body>
    ${DIAL}
    <div class="brand">${MARK}<div><div class="name">Instruments</div><div class="by">BY BOWO PRASETYO</div></div></div>
    <h1>${heading}</h1>
    <div class="chips">${chips}</div>
  </body></html>`;
}

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });
for (const lang of wanted) {
  const meta = read(`locales/${lang}.json`)._meta;
  await page.setContent(html(lang));
  await page.evaluate(() => document.fonts.ready);
  const overflow = await page.evaluate(() => {
    // Longer area names (Indonesian, German...) get smaller type and padding so the row stays on one line.
    const chips = document.querySelector(".chips");
    for (let size = 21; size >= 15 && chips.getBoundingClientRect().height > 46; size--)
      chips.querySelectorAll(".chip").forEach(c => { c.style.fontSize = `${size}px`; c.style.padding = `0 ${size - 4}px`; c.style.gap = `${size - 10}px`; });
    const h = document.querySelector("h1").getBoundingClientRect(), c = chips.getBoundingClientRect();
    return h.bottom > c.top - 24 || c.height > 46;
  });
  if (overflow) console.warn(`warning: ${lang}: the headline or the areas don't fit; shorten "heading" or the group names`);
  const out = join(ROOT, meta.path, "og-image.png");
  await page.screenshot({ path: out });
  console.log(`wrote ${meta.path}og-image.png`);
}
await browser.close();
