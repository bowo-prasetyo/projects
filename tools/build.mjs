#!/usr/bin/env node
// Builds the Instruments page in every language, and checks the translations.
//
//   node tools/build.mjs           write index.html, id/index.html, ja/index.html and their manifests
//   node tools/build.mjs --check   write nothing; fail if a page is out of date or a translation is broken
//
// Sources: src/catalog.json (names, links, icons: never translated) and locales/<lang>.json (all text).
// No dependencies: plain Node 18 or later, which ships the full ICU data used for plurals and numbers.
import { readFileSync, writeFileSync, existsSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const CHECK = process.argv.includes("--check");
const read = p => JSON.parse(readFileSync(join(ROOT, p), "utf8"));

const catalog = read("src/catalog.json");
const locales = Object.fromEntries(catalog.locales.map(l => [l, read(`locales/${l}.json`)]));
const SOURCE = catalog.locales[0];
const source = locales[SOURCE];

const errors = [];
const warnings = [];
const fallbackPolicy = read("tools/i18n-fallbacks.json");
const glossary = read("tools/i18n-glossary.json");

// ---------- Checks ----------

const CATEGORIES = ["zero", "one", "two", "few", "many", "other"];
// A plural message is an object keyed by CLDR plural categories, e.g. { "one": "app", "other": "apps" }.
const isPlural = v => v && typeof v === "object" && Object.keys(v).length > 0 && Object.keys(v).every(k => CATEGORIES.includes(k));
// Flattens a catalog into { "groups.learn.name": "...", "statApps": { one, other } }.
function flatten(obj, prefix = "", out = {}) {
  for (const [k, v] of Object.entries(obj)) {
    if (k === "_meta") continue;
    const key = prefix + k;
    if (typeof v === "string" || isPlural(v)) out[key] = v;
    else if (v && typeof v === "object") flatten(v, key + ".", out);
    else errors.push(`${key}: expected text or a plural object`);
  }
  return out;
}
const placeholders = s => [...s.matchAll(/\{(\w+)\}/g)].map(m => m[1]).sort().join(",");
const tags = s => [...s.matchAll(/<\/?(\w+)>/g)].map(m => m[0]).sort().join(",");
const variants = v => typeof v === "string" ? [v] : Object.values(v);

const sourceFlat = flatten(source);
if (new Set(catalog.locales).size !== catalog.locales.length) errors.push("catalog.locales contains duplicate language codes");
if (SOURCE !== "en") errors.push("The first catalog locale must remain the English source locale");
for (const [lang, messages] of Object.entries(locales)) {
  const meta = messages._meta || {};
  const expectedPath = lang === SOURCE ? "" : lang + "/";
  if (meta.path !== expectedPath) errors.push(lang + ': _meta.path must be "' + expectedPath + '"');
  for (const key of ["tagline", "metaDescription", "ogTitle", "ogImageAlt"])
    if (typeof messages[key] !== "string" || !messages[key].trim()) errors.push(lang + ": " + key + " is required for localized metadata");
}
for (const lang of catalog.locales)
  if (!Array.isArray(fallbackPolicy[lang])) errors.push(lang + ": tools/i18n-fallbacks.json must define an array");
for (const lang of Object.keys(fallbackPolicy))
  if (!catalog.locales.includes(lang)) errors.push('Fallback policy references unknown locale "' + lang + '" ');
if (!Array.isArray(glossary.terms)) errors.push("Glossary must contain a terms array");
const glossarySources = new Set();
for (const [i, term] of (glossary.terms || []).entries()) {
  if (!term.source || !term.id || !term.ja || !term.note) errors.push("Glossary term " + (i + 1) + ": source, id, ja and note are required");
  if (glossarySources.has(term.source)) errors.push('Glossary: duplicate source term "' + term.source + '" ');
  glossarySources.add(term.source);
}
for (const g of catalog.groups) for (const f of ["nav", "name", "blurb"])
  if (!sourceFlat[`groups.${g.id}.${f}`]) errors.push(`${SOURCE}: missing groups.${g.id}.${f}`);
for (const p of catalog.projects) for (const f of ["tag", "desc", "keys"])
  if (!sourceFlat[`projects.${p.id}.${f}`]) errors.push(`${SOURCE}: missing projects.${p.id}.${f}`);

for (const [lang, messages] of Object.entries(locales)) {
  const meta = messages._meta || {};
  for (const f of ["lang", "dir", "nativeName", "short", "ogLocale", "path"])
    if (typeof meta[f] !== "string") errors.push(`${lang}: _meta.${f} is missing`);
  if (meta.lang !== lang) errors.push(`${lang}: _meta.lang is "${meta.lang}"`);
  if (!["ltr", "rtl"].includes(meta.dir)) errors.push(`${lang}: _meta.dir must be ltr or rtl`);
  const flat = flatten(messages);
  const categories = new Intl.PluralRules(lang).resolvedOptions().pluralCategories;
  for (const [key, value] of Object.entries(flat)) {
    const ref = sourceFlat[key];
    if (ref === undefined) { errors.push(`${lang}: "${key}" is not in ${SOURCE}.json`); continue; }
    if (isPlural(ref) !== isPlural(value)) { errors.push(`${lang}: "${key}" must be ${isPlural(ref) ? "a plural object" : "text"}`); continue; }
    if (isPlural(value)) {
      if (!("other" in value)) errors.push(`${lang}: "${key}" needs the "other" plural form`);
      for (const c of categories) if (c !== "other" && !(c in value)) errors.push(`${lang}: "${key}" needs the "${c}" plural form`);
      for (const c of Object.keys(value)) if (!categories.includes(c)) warnings.push(`${lang}: "${key}" has "${c}", which ${lang} never uses`);
    }
    const refText = variants(ref)[0];
    for (const v of variants(value)) {
      if (!v.trim()) errors.push(`${lang}: "${key}" is empty`);
      if (placeholders(v) !== placeholders(refText)) errors.push(`${lang}: "${key}" must use the placeholders {${placeholders(refText)}}`);
      if (tags(v) !== tags(refText)) errors.push(`${lang}: "${key}" must use the same tags as ${SOURCE}: ${tags(refText) || "none"}`);
    }
  }
  for (const key of Object.keys(sourceFlat)) {
    if (key in flat) continue;
    if ((fallbackPolicy[lang] || []).includes(key)) warnings.push(lang + ': "' + key + '" uses an explicitly approved ' + SOURCE + ' fallback');
    else errors.push(lang + ': "' + key + '" is missing; translate it or explicitly approve its fallback in tools/i18n-fallbacks.json');
  }
  for (const key of (fallbackPolicy[lang] || []))
    if (!(key in sourceFlat)) errors.push(lang + ': fallback policy contains unknown key "' + key + '" ');
  for (const p of catalog.projects) {
    const key = "projects." + p.id + ".keys";
    const terms = flat[key];
    if (typeof terms !== "string" || terms.trim().split(/\\s+/).length < 2) errors.push(lang + ': "' + key + '" needs at least two searchable terms');
    if (lang !== SOURCE && terms === sourceFlat[key]) errors.push(lang + ': "' + key + '" duplicates the English search keywords; add localized synonyms');
  }
}

// ---------- Rendering ----------

const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const svg = (paths, extra = "") =>
  `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"${extra}>${paths}</svg>`;
const ARROW = svg('<path d="M7 17 17 7M8 7h9v9"/>', ' class="flip"');
const CODE = svg('<path d="m16 18 6-6-6-6M8 6l-6 6 6 6"/>');
const GLOBE = svg('<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.6 3.8 5.6 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.6-3.8-9S9.5 5.6 12 3z"/>');
const MOON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg>';
const MARK = '<svg viewBox="0 0 64 64" aria-hidden="true"><rect width="64" height="64" rx="15.00" fill="#1f3a2e"/><circle cx="32.00" cy="32.00" r="19.00" fill="none" stroke="#f6f2ea" stroke-width="4.00"/><g stroke="#f6f2ea" stroke-width="3.00" stroke-linecap="round"><path d="M32.00 16.50L32.00 21.00"/><path d="M47.50 32.00L43.00 32.00"/><path d="M16.50 32.00L21.00 32.00"/><path d="M32.00 47.50L32.00 43.00"/></g><path d="M41.96 20.13L30.01 30.33L29.43 35.06L33.99 33.67Z" fill="#f2c879" stroke="#f2c879" stroke-width="1.50" stroke-linejoin="round"/><circle cx="32.00" cy="32.00" r="3.60" fill="#f2c879"/><circle cx="32.00" cy="32.00" r="1.30" fill="#1f3a2e"/></svg>';
const BRAND = "Instruments by Bowo Prasetyo";
const OWNER_URL = catalog.github.replace(/\/$/, "");

function renderPage(lang) {
  const meta = locales[lang]._meta;
  const up = meta.path ? "../".repeat(meta.path.split("/").filter(Boolean).length) : "";
  const hrefTo = l => up + locales[l]._meta.path || "./";

  // Looks a message up in this language, falling back to the source language.
  const lookup = key => {
    const get = obj => key.split(".").reduce((o, k) => o?.[k], obj);
    const own = get(locales[lang]);
    return own !== undefined ? { value: own, lang } : { value: get(source), lang: SOURCE };
  };
  const wrap = (html, l) => l === lang ? html : `<span lang="${l}">${html}</span>`;
  const fill = (s, params) => s.replace(/\{(\w+)\}/g, (_, k) => params[k]);
  // Text for an attribute: escaped, no fallback marker.
  const a = (key, params = {}) => esc(fill(lookup(key).value, params));
  // Text for content: escaped, marked with its language if it fell back.
  const t = (key, params = {}) => { const m = lookup(key); return wrap(esc(fill(m.value, params)), m.lang); };
  // Content that may hold <em> and <link>: everything else stays escaped.
  const rich = (key, link = "") => {
    const m = lookup(key);
    const html = esc(m.value)
      .replace(/&lt;(\/?)em&gt;/g, "<$1em>")
      .replace(/&lt;link&gt;(.*?)&lt;\/link&gt;/g, `<a href="${link}">$1</a>`);
    return wrap(html, m.lang);
  };
  const number = n => new Intl.NumberFormat(lang).format(n);
  const rules = new Intl.PluralRules(lang);
  const plural = (key, n) => {
    const m = lookup(key);
    const form = m.value[(m.lang === lang ? rules : new Intl.PluralRules(m.lang)).select(n)] ?? m.value.other;
    return wrap(esc(form), m.lang);
  };

  const groups = catalog.groups;
  const projects = catalog.projects;
  const count = g => projects.filter(p => p.group === g).length;
  const pageUrl = l => catalog.site + locales[l]._meta.path;
  const others = catalog.locales.filter(l => l !== lang);

  const nativeName = p => p.nativeName
    ? ` ${p.nativeName.lang === lang ? esc(p.nativeName.text) : `<span lang="${p.nativeName.lang}">${esc(p.nativeName.text)}</span>`}`
    : "";

  const card = (p, g) => {
    const live = p.url || `https://bowo-prasetyo.github.io/${p.repo}/`;
    const k = `projects.${p.id}`;
    const search = [p.name, p.nativeName?.text, lookup(`${k}.tag`).value, lookup(`${k}.desc`).value,
      lookup(`${k}.keys`).value, lang === SOURCE ? "" : source.projects[p.id].keys, ...p.meta].filter(Boolean).join(" ");
    return `
      <article class="card" style="--c: var(${g.color})" data-group="${g.id}"
               data-search="${esc(search)}">
        <div class="card-top">
          <div class="glyph">${svg(catalog.icons[p.icon])}</div>
          <div>
            <h3><a href="${live}" translate="no">${esc(p.name)}${nativeName(p)}</a></h3>
            <p class="tag">${t(`${k}.tag`)}</p>
          </div>
        </div>
        <p class="desc">${t(`${k}.desc`)}</p>
        <div class="meta" translate="no">${p.meta.map(m => `<span>${esc(m)}</span>`).join("")}</div>
        <div class="actions">
          <a class="btn primary" href="${live}">${t("openApp")} ${ARROW}</a>
          <a class="btn" href="${catalog.github + p.repo}" aria-label="${a("sourceLabel", { name: p.name })}">${CODE} ${t("source")}</a>
        </div>
      </article>`;
  };

  const sections = groups.map(g => `
    <section class="group" id="${g.id}" style="--c: var(${g.color})" aria-labelledby="h-${g.id}">
      <div class="group-head">
        <h2 id="h-${g.id}">${t(`groups.${g.id}.name`)}</h2>
        <p>${t(`groups.${g.id}.blurb`)}</p>
      </div>
      <div class="grid">${projects.filter(p => p.group === g.id).map(p => card(p, g)).join("")}
      </div>
    </section>`).join("");

  const chips = [
    `<button type="button" class="chip" data-filter="all" aria-pressed="true">${t("filterAll")}<small>${number(projects.length)}</small></button>`,
    ...groups.map(g => `<button type="button" class="chip" data-filter="${g.id}" aria-pressed="false"><i style="--c: var(${g.color})"></i>${t(`groups.${g.id}.name`)}<small>${number(count(g.id))}</small></button>`),
  ].join("\n      ");

  const langLinks = catalog.locales.map(l => {
    const m = locales[l]._meta;
    return `<li><a href="${hrefTo(l)}" hreflang="${l}" lang="${l}"${l === lang ? ' aria-current="true"' : ""}>${esc(m.nativeName)}</a></li>`;
  }).join("\n          ");

  const stat = (n, key, id = "") => `<div class="stat"><b${id}>${number(n)}</b><span>${plural(key, n)}</span></div>`;

  return `<!DOCTYPE html>
<!-- Generated by tools/build.mjs from locales/${lang}.json and src/catalog.json. Edit those, then run: node tools/build.mjs -->
<html lang="${lang}" dir="${meta.dir}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${a("title")}</title>
<meta name="description" content="${a("metaDescription")}">
<link rel="canonical" href="${pageUrl(lang)}">
${catalog.locales.map(l => `<link rel="alternate" hreflang="${l}" href="${pageUrl(l)}">`).join("\n")}
<link rel="alternate" hreflang="x-default" href="${pageUrl(SOURCE)}">
<meta property="og:title" content="${a("ogTitle")}">
<meta property="og:description" content="${a("tagline")}">
<meta property="og:type" content="website">
<meta property="og:url" content="${pageUrl(lang)}">
<meta property="og:locale" content="${meta.ogLocale}">
${others.map(l => `<meta property="og:locale:alternate" content="${locales[l]._meta.ogLocale}">`).join("\n")}
<meta name="color-scheme" content="light dark">
<meta property="og:image" content="${pageUrl(lang)}og-image.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${a("ogImageAlt")}">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#f6f2ea" media="(prefers-color-scheme: light)">
<meta name="theme-color" content="#14130f" media="(prefers-color-scheme: dark)">
<link rel="icon" href="${up}favicon.ico" sizes="48x48">
<link rel="icon" href="${up}favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="${up}apple-touch-icon.png">
<link rel="manifest" href="site.webmanifest">
<link rel="stylesheet" href="${up}assets/site.css">
</head>
<body>
<a class="skip" href="#projects">${t("skip")}</a>

<div class="wrap">
  <header class="top">
    <a class="mark" href="#" aria-label="${a("homeLabel")}">
      ${MARK}
      <span class="wordmark" translate="no" lang="en"><span class="name">Instruments</span> <span class="by">by Bowo Prasetyo</span></span>
    </a>
    <nav aria-label="${a("navMain")}">
${groups.map(g => `      <a class="hide-sm" href="#${g.id}">${t(`groups.${g.id}.nav`)}</a>`).join("\n")}
      <a href="${OWNER_URL}" rel="me" translate="no">GitHub</a>
      <details class="lang">
        <summary>${GLOBE}<span class="lang-name" aria-hidden="true">${esc(meta.nativeName)}</span><span class="vh">${t("languageMenu", { language: meta.nativeName })}</span></summary>
        <ul>
          ${langLinks}
        </ul>
      </details>
      <button class="icon-btn" id="theme" type="button" aria-label="${a("themeToDark")}" data-label-dark="${a("themeToDark")}" data-label-light="${a("themeToLight")}">
        ${MOON}
      </button>
    </nav>
  </header>

  <section class="hero">
    <div>
      <p class="eyebrow">${t("eyebrow")}</p>
      <h1>${rich("heading")}</h1>
      <p class="lede">${t("lede")}</p>
    </div>
    <ul class="principles">
      <li>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="14" rx="2"/><path d="M8 21h8M12 18v3"/></svg>
        <div><strong>${t("principleDeviceTitle")}</strong><span>${t("principleDeviceText")}</span></div>
      </li>
      <li>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>
        <div><strong>${t("principlePrivateTitle")}</strong><span>${t("principlePrivateText")}</span></div>
      </li>
      <li>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m16 18 6-6-6-6M8 6l-6 6 6 6"/></svg>
        <div><strong>${t("principleOpenTitle")}</strong><span>${t("principleOpenText")}</span></div>
      </li>
    </ul>
  </section>

  <div class="stats" role="group" aria-label="${a("statsLabel")}">
    ${stat(projects.length, "statApps")}
    ${stat(groups.length, "statAreas")}
    ${stat(0, "statAccounts")}
    ${stat(catalog.labLanguages, "statLanguages")}
  </div>
</div>

<div class="toolbar" id="toolbar">
  <div class="wrap">
    <div class="chips" role="group" aria-label="${a("filterLabel")}" id="chips">
      ${chips}
    </div>
    <label class="search">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>
      <input id="q" type="search" placeholder="${a("searchPlaceholder")}" aria-label="${a("searchLabel")}" autocomplete="off">
    </label>
  </div>
</div>

<main class="wrap" id="projects">${sections}
</main>
<p class="empty wrap" id="empty" hidden>${t("empty")}</p>

<section class="open wrap" aria-labelledby="h-open">
  <div>
    <h2 id="h-open">${t("openTitle")}</h2>
    <p>${t("openText")}</p>
  </div>
  <a class="btn" href="${OWNER_URL}" rel="me">${CODE} ${t("openButton")}</a>
</section>

<footer>
  <div class="wrap">
    <span>${rich("footer", OWNER_URL)}</span>
    <span><a href="${OWNER_URL}/projects">${t("footerSource")}</a></span>
  </div>
</footer>

<script src="${up}assets/site.js"></script>
</body>
</html>
`;
}

function renderManifest(lang) {
  const meta = locales[lang]._meta;
  const up = meta.path ? "../" : "";
  return JSON.stringify({
    name: BRAND,
    short_name: "Instruments",
    description: locales[lang].tagline ?? source.tagline,
    lang,
    dir: meta.dir,
    start_url: "./",
    scope: "./",
    display: "browser",
    background_color: "#f6f2ea",
    theme_color: "#1f3a2e",
    icons: [
      { src: `${up}favicon.svg`, type: "image/svg+xml", sizes: "any" },
      { src: `${up}icon-192.png`, type: "image/png", sizes: "192x192" },
      { src: `${up}icon-512.png`, type: "image/png", sizes: "512x512", purpose: "any maskable" },
    ],
  }, null, 2) + "\n";
}

// ---------- Output ----------

if (errors.length === 0) {
  for (const lang of catalog.locales) {
    const dir = locales[lang]._meta.path;
    if (!existsSync(join(ROOT, dir, "og-image.png")))
      errors.push(`${lang}: ${dir}og-image.png is missing; make it with: node tools/og.mjs ${lang}`);
    for (const [file, content] of [[`${dir}index.html`, renderPage(lang)], [`${dir}site.webmanifest`, renderManifest(lang)]]) {
      const path = join(ROOT, file);
      const current = existsSync(path) ? readFileSync(path, "utf8") : null;
      if (current === content) continue;
      if (CHECK) errors.push(`${file} is out of date; run: node tools/build.mjs`);
      else { mkdirSync(dirname(path), { recursive: true }); writeFileSync(path, content); console.log(`wrote ${file}`); }
    }
  }
}

for (const w of warnings) console.warn(`warning: ${w}`);
for (const e of errors) console.error(`error: ${e}`);
if (errors.length) process.exit(1);
console.log(`${catalog.locales.length} languages OK${warnings.length ? `, ${warnings.length} warnings` : ""}.`);
