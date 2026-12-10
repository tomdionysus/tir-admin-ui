# Tir Admin UI: completed

## 2026-12-10: the library, from Lugh's admin UI

Copied from `lugh/lugh/ui` at Lugh d32e055 (`@lugh/admin-ui` 0.8.0), whose 24 tests passed unchanged
in the new place before anything was altered. Then: styles that reach a shadow root, in one file;
requests signed by bearer token; event streams read through fetch under a bearer token; the embedded
shell; the plugin contract, from the console; and everything the browser gives injected, held by a
source rule that found eight breaches first.

Gate: types clean, 47 of 47 tests (17 of them the source rules, 30 in headless Chromium), `npm audit` clean. Not proved: any browser but Chromium, and use by a real service.
