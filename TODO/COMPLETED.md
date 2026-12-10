# Tir Admin UI: completed

## 2026-12-10: the library, from Lugh's admin UI

Copied from `lugh/lugh/ui` at Lugh d32e055 (`@lugh/admin-ui` 0.8.0), whose 24 tests passed unchanged
in the new place before anything was altered. Then: styles that reach a shadow root, in one file;
requests signed by bearer token; event streams read through fetch under a bearer token; the embedded
shell; the plugin contract, from the console; and everything the browser gives injected, held by a
source rule that found eight breaches first.

Gate: types clean, 47 of 47 tests (17 of them the source rules, 30 in headless Chromium), `npm audit` clean. Not proved: any browser but Chromium, and use by a real service.

## 2026-12-10: bounds, and the end of a sign-on

Found by the Tir Admin session's reading and this one's, before any service used the library. A bearer
stream answered 401 was opened again for ever and nobody was told: now the UI's root is told, and it is
not opened again. An API 401 whose answer was not JSON was not told either. An event, a silence and a
request had no limit: now 4 Mi characters, 60 seconds and 30 seconds. Lir, whose keep-alive comment
comes every 15 seconds and which drops a reader 4 MiB behind, is within them by its documents; no real
service has been tried. The plugin contract did not change.

Gate: types clean, 57 of 57 tests, the ten new ones seen to fail or not compile first.

## 2026-12-10: `LLMS.yaml`

Valid against the released schema; every path in it exists. Lir Development Cluster read it
before the tag and asked for no change.

## 2026-12-10: 0.1.0

The first release, tagged on `main`, locally. Gate: types clean, 57 of 57 tests.

## 2026-12-10: 0.1.1, what the console's first use found

The Tir Admin session ran 0.1.0 from GitHub with two fixture services, embedded and standalone, and
it worked. Three faults, none of which stopped it: the embedded shell drew a second banner beside the
console's; its sections stood out of line with the page below; and the source did not compile under a
consumer's `erasableSyntaxOnly`. All are mended, and `tsconfig.json` now holds the source to that
option, `exactOptionalPropertyTypes` and `noPropertyAccessFromIndexSignature`. The contract did not
change.

Gate: types clean, 61 of 61 tests, the four new ones seen to fail first. Not proved: a real service,
Firefox, Safari, and tables, dialogs and forms in the console.

## 2026-12-10: 0.1.2, the level a step-up asks for

Asked for by the Tir Admin session, as the stack takes RFC 9470. `ApiClient.onUnauthorised` and
`BearerEvents`' second argument are given the `acr_values` of a 401's step-up challenge, as sent, and
nothing for any other 401. Callers that take no argument need no change, and the contract's number is
still 1.

Gate: types clean, 67 of 67 tests, the new ones seen to fail first. Not proved: a real service's
challenge, or one read across origins.
