# Tir Admin UI: active plan

## Resume here

0.1.6 is public at https://github.com/tomdionysus/tir-admin-ui: `main`, `develop` and the tags. The
forge holds the same (the remote `forge`; compared on 2026-12-11).

Next, in order:

1. Nothing is in progress. The Tir Admin session takes 0.1.6 and adds the dialog's focus to the console's
   browser test. Lugh's `develop` is on 0.1.5; Ilmarinen, tomcully.com and the cluster dashboard plan to
   move after their current releases, and know what the survey (below) has for each.
2. Fix here what they and the console find. Each fix is a new tag, and the maintainer is asked before one
   is cut or pushed.
3. Take "No service does yet" out of `LLMS.yaml` when Lugh's use is public: with its next minor release,
   which waits on Dannan 0.15.0. Lugh's session will say.

The survey (2026-12-11, shared code and a few screens read, not every screen):

- **In two projects, so taken in:** a row that opens in place (Lugh's Applications, tomcully.com's
  Users); knowing that a change is under way (tomcully.com; Lugh's buttons can be pressed twice); a
  secret shown once (Lugh; Ilmarinen's service makes such tokens).
- **In one project, so left there until a second needs it:** the cluster dashboard's `Meter`, `StateDot`,
  `Sparkline`, its "5m ago" times and its WebSocket stream; tomcully.com's `ConfirmButton`, theme switch,
  list of a bulk change's outcomes, selection bar, `textarea` style and sideways-scrolling tables.
- **Lugh:** its `QrCode`, offered by its session, stays there: nobody else needs one. Its tables
  are on `DataTable` since 0.1.5.
- **tomcully.com:** it is light by default and the library is dark only. The colours are custom
  properties, so its own page can set light ones without a change here; in the console it would be dark.
- **The cluster dashboard:** its own palette and class names, so it is a move of every screen.
- **Ilmarinen:** hardly any interface yet, on Lugh's old copy. Nothing to take from it.

Tell the Tir Admin session before any change to the contract: the console depends on its shape.

The larger plan is the console's: `../tir-admin/TODO/ACTIVE.md`, with the design in its `docs/`.

## Standing orders

- **Before any release, `LLMS.yaml` is updated and rationalised** (the maintainer, 2026-12-10): no tag,
  patch releases included, until it is done. `CONTRIBUTING.md` says what that means. From the tag after
  0.1.1.

- **Every commit and tag on GitHub is on the forge too, and a branch merged on both servers is deleted
  from both** (the maintainer, 2026-12-10). A push the maintainer approves to GitHub goes to the forge
  as well. Nothing is forced there: if the two differ, stop and say so.

## Decisions

- **Its name, its place and that it starts from a copy of Lugh's admin UI** (the maintainer,
  2026-12-10).
- **The tagline "The Administration Component Library", and Node 24** (the maintainer, 2026-12-10).
- **Fix the 401s, the limits and the deadlines before 0.1.0** (the maintainer, 2026-12-10). Reason: the
  console pins the tag, so each later fix costs a new one.
- **Public on GitHub, with the history cleaned first** (the maintainer, 2026-12-10). Reason: the console
  is public and cannot be built from GitHub without this library. Two early commits of this plan named a
  path on the maintainer's machine, so the commits were rewritten before the first push: ids noted
  before then are no longer valid. The tagged files did not change.
- Taken while fixing them (this session, 2026-12-10; the maintainer may overrule them):
  - 30 seconds for a request, 60 for a silent stream, 4 Mi characters for an event. Reason: Lir sends a
    comment every 15 seconds and drops a reader 4 MiB behind.
  - A stream answered 401 is not opened again. Reason: the root is told, and signing on again loads the
    page anew.
- **A 401's step-up challenge is passed on as its `acr_values`, whole** (asked for by the Tir Admin
  session, 2026-12-10, as the stack takes RFC 9470). Reason: the console hands it to Lugh, which knows
  the levels. A header that cannot be read to its end counts as a plain 401. The contract's number
  stays 1: only a comment in it changed.
- **The library names its JSX runtime in each file** (this session, 2026-12-10). Reason: the alternative
  was a setting in every service on Vite 7, and its absence shows only when the page runs.
- **A component comes in when a second project needs it** (this session, 2026-12-11; the maintainer may
  overrule it). Reason: the library holds nothing that only one service needs, and a second use shows
  which part is common.
- **`useAct` says it is busy and does not refuse a second change** (this session, 2026-12-11). Reason:
  a row of checkboxes ticked quickly would lose ticks with no word said. A button uses `disabled={busy}`.
- **`Confirm` is the browser's own `dialog`** (suggested by the Tir Admin session, 2026-12-11). Reason:
  the browser keeps the focus in and gives it back, in a shadow root too, with no focus code of ours. The
  cost: jsdom 29 cannot open one, so a screen with a dialog is tested in a browser.
- Taken while building (the session, 2026-12-10; the maintainer may overrule them):
  - Nothing has the browser as a default argument, which breaks calls written for `@lugh/admin-ui`.
    Reason: the inversion-of-control rule; `docs/moving-from-lugh-admin-ui.md` lists each change.
  - `EventsContext` sits beside `ApiContext`. Reason: a screen must not know how its streams are
    signed, or it could not be the same screen in both modes.
  - The styles are one file. Reason: a component's own CSS import goes to the page, where a shadow
    root does not see it.

## Open

- A step-up challenge's `max_age` (RFC 9470) is not passed on: `reauthenticate` has no place for it.
  Left out on purpose: Lugh's planned challenge has none, and the Tir Admin session will say if that
  changes.
- Lugh's copy (`lugh/lugh/ui`) still exists and is what Lugh and its dependants use. Each moves when
  the maintainer says so to its session; until then a fix made there is not here.
- No service but Lir documents an event stream, and the code of Louhi, Mimir and the others has none
  yet (looked for on 2026-12-10). One that adds a stream sends a comment more often than every 60
  seconds.
