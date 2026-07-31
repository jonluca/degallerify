# Degallerify

Manifest V3 migration of Chrome Web Store item `jbloaejhknfcbegnkppflnkoechohdki`.

This project uses WXT to build the same extension for Chrome/Chromium, Edge, Firefox, and Safari. The legacy jQuery dependency was removed in favor of `fetch`, and dynamically inserted links are handled with a `MutationObserver`.

Run `npm install`, then `npm run build`. Browser-specific packages are written under `.output/`.
