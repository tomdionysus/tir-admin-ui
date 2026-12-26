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

Gate: types clean, 67 of 67 tests, the new ones seen to fail first. The Tir Admin session then
proved it in the console, in headless Chromium: a stand-in service's challenge is read across origins,
and is not when `WWW-Authenticate` is not exposed. Not proved: a real Lugh, and an event stream's 401
across origins.

## 2026-12-10: 0.1.3, services on Vite 7

Found by Lugh's session, relayed by Tir Admin's. Vite 7 compiles an installed library without any
tsconfig's JSX setting, so every screen stopped with "React is not defined", though the build and the
typecheck passed. Each file with JSX now names the runtime itself, and the source rules hold it there.

Proved with a throwaway consumer that installs the library: one component rendered from a build and
from the development server's copy. 0.1.2 fails under Vite 7.3.8; this passes under 7.3.8 and 8.4.2,
with no setting. Lugh's session then took the tag and removed its own setting: its tests, page and
plugin build on Vite 7.3.8 and Vitest 4.1.12.

`LLMS.yaml` follows its format's 0.7.0, and the format's checker passes it.

Gate: types clean, 69 of 69 tests, the new rule seen to fail first.

## 2026-12-10: 0.1.4, late answers and table rows

Found by reading the source while writing `docs/components.md`, which says what the library has.

- `useLoad` and `useCursorPages` showed whichever answer came last, so a slow answer to an old question
  replaced the newer one. Only the answer to the last question counts now, errors included.
- A `DataTable` row that opens could not be reached by keyboard. It takes the focus, and Enter opens it.
- A click on a button in such a row opened the row as well. A link, a button or a field in the row now
  keeps its own clicks.

Gate: types clean, 75 of 75 tests, five of the six new ones seen to fail first; the sixth holds that a
row which opens nothing takes no focus.

## 2026-12-11: 0.1.5, what two projects had each written

From a survey of the admin UIs of Lugh, Ilmarinen, tomcully.com and the build cluster; what it found is
in `ACTIVE.md`.

- `DataTable` takes `expanded`: what is open under a row, across the table.
- `useAct` answers `busy`, so that a button can be pressed only once.
- `SecretOnce`, offered by Lugh's session: a token or client secret shown only now.
- `LLMS.yaml` gives the console's manifest, which is public now.

Gate: types clean, 79 of 79 tests, the new ones seen to fail first.

## 2026-12-11: 0.1.6, a dialog that holds the focus

The Tir Admin session tried 0.1.5 in the console on Chromium, Firefox and WebKit: tables, the dialog,
`busy` and `SecretOnce` work there, in the shadow root and standalone. It found the first two faults.

- Tab left an open `Confirm` for the page behind it. It is a native `dialog` now, so the page is inert.
- Closing it left the focus on the body. It goes back to what opened the dialog.
- Drawing the screen again moved the focus back to Cancel. Found while testing the others.

Gate: types clean, 86 of 86 tests in Chromium, those for the three faults seen to fail first, on the page
and in a shadow root. The Tir Admin session then passed it in the console on Chromium, Firefox and
WebKit, mounted and standalone: Tab, and the focus after Escape. Not proved in Firefox and WebKit: the
focus after Cancel, the shade and confirming, and the redraw.

## 2026-12-14: 0.1.7, the shared screens and the whole list

Asked for by Tir Admin for the confirmation it lost; it carries everything on `develop` since 0.1.6,
as planned for this minor.

- The screens every plugin shares: `Overview`, the Dannan screens (`dannanRoutes`, `dannanSections`),
  `useReading` in its four states, the strict readers and `ApiClient.read`.
- A section's `scope` may be a list, any one of which will do.
- From the capability audit: a step-up's `max_age` is carried to `reauthenticate` and the sign-in
  request; an event on a bearer stream has no limit unless `BearerEvents` is given one.
- Lists are sorted, filtered and searched by the service across the whole list: `ListQuery`,
  `listParams`, `DataTable`'s `sortable`, `ordering`, `searching`, `busy` and `pause`, and the query
  and an `AbortSignal` given to `load`. The find box waits for a pause on an optional `TimerContext`.
  Members asks for `sort=state,id`, finds by `q` and keeps one state; Peers finds by `q`.
- A confirmation asked for again before the last one's close was told is shown, not lost (found by
  Tir Admin): each ask has a `Confirm` of its own.

Gate: types clean (twice, the second with `noUncheckedIndexedAccess`), 165 of 165 tests in Chromium,
each fix and feature seen to fail first. Tir Admin passed the screens and the fix in the console on
Chromium, Firefox and WebKit. `LLMS.yaml` read whole against the release and passes the LLMS.yaml
checker at levels 1 and 2.

## 2026-12-26: 0.1.8, one look

The maintainer's rulings of 2026-12-25 and 2026-12-26, relayed by the coordinator: admin interfaces
are containers for their plugin, combinable in the console with no visual jarring between them, and
indifferent to the path they are served under. Merged from `feature/one-look`, the maintainer's yes
relayed by the coordinator.

- One look: the base size is 14px (was 13px); fonts, radii and the light set from the tokens; the
  embedded shell's sections and status at the page's edges.
- Real paths, no exceptions: `basePathOf`, `pathFrom`, `readBase`, `segmentOf` (a name such as "."
  spelt "~."), the source rules refusing a hash router, a fixed base and an address that assumes the
  root, and `checkRouting` (`tir-admin-ui/testing/routing`) for every admin's gate: hard links,
  refreshes, a trailing slash, links within, the not-found screen and the return from a sign-on.
- `finishLughSignIn` now takes `redirectUri`.
- A change's guard: text as `If-Match`, `{ held }` as `If-Held`, never both.
- The error table: `ApiError.made` ("no" only for a 4xx or a 5xx busy or unavailable, else "maybe"),
  `madeOf`, `evidence`, and `retryAfterMs` from a 429. Any 2xx is success, with a JSON body or none.
- The spread: `Tir-Spread` or a body's `spread` read into `Versioned.spread`, `watchSpread`, and
  `AdminShell` telling it above every screen until dismissed.
- A creation's `Change-Id` (Lugh's web standard 1.5): `newChangeId` and `useChangeId`. It is sent
  only when a client passes one, so a service must allow it in its preflight first.
- The Overview's "You" card shows the subject once when the name is null.
- The bars keep to the page's edges whatever room the screen keeps for its scrollbar (`--gutter`):
  on Linux and Windows they sat 15 px outside it.

Not exported yet: the host's session core (`src/host/`), written and tested, which the shared host
takes up next.

Gate, on the cluster's Pis (headless Chromium, Linux arm64): types clean; 295 of 295 tests in 28
files; each of the twenty red commits seen to fail at its own commit. The first run found four
faults the Mac had hidden, fixed before the tag. `LLMS.yaml` read whole against the release; it
passes the LLMS.yaml checker, with `--stale`. Not proved: Firefox and WebKit, and the console's
run of this tag.
