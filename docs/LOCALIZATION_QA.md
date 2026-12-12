# Localization QA checklist

Run `node tools/build.mjs` after editing locale source files, then `node tools/build.mjs --check` before opening a pull request.

## Automated checks

- Every source key exists in every locale; intentional English fallbacks must be explicitly allowlisted in `tools/i18n-fallbacks.json`.
- Unknown keys, empty strings, missing placeholders and missing CLDR plural forms fail the build.
- Locale metadata, page paths and localized metadata fields are validated.
- Each project has localized search terms; copying the English keyword string verbatim into another locale fails.
- Generated HTML and web manifests must match locale sources. This catches stale page metadata, canonical and alternate-language links.

## Human review before release

- Read every page in its native language, including headings, project descriptions, navigation, controls and footer.
- Check terminology against `tools/i18n-glossary.json`, while preserving product names and technical identifiers.
- Look for untranslated English prose, awkward literal translations, inconsistent formality, punctuation and typography.
- Test localized search with native-language terms, abbreviations, English terms and likely user synonyms.
- Open every language switcher, project link and source link; check page titles, descriptions and social-preview text.
- Verify desktop and mobile layouts, keyboard navigation and behavior without JavaScript.

Automated checks cannot reliably decide whether a translation sounds natural. Native-speaker review remains a release requirement.
