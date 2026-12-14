# Tir Admin UI: active plan

## Resume here

0.1.6 is public at https://github.com/tomdionysus/tir-admin-ui: `main`, `develop` and the tags, and the
same on the forge (compared on 2026-12-13; no branch named HEAD on either).

Nothing in progress (2026-12-13). LLMS.yaml was brought up to today's changes and passes the
LLMS.yaml checker at levels 1 and 2 (81efe55); the coordinator was told.

On `develop`, on both remotes: the shared screens (efaa891), the capability fixes (0fdf191, 152
tests), the whole-list sort, filters and search (df8b721, 156 tests), and search and a state filter
on the shared screens with rows kept while reading and replaced reads aborted (6e1e9cc, 163 tests),
and each confirmation with a dialog of its own (e81efbe, 165 tests). Tir Admin has both, green in
Chromium, Firefox and WebKit, and its lock is on the new 0.1.6 (8000bda).
Tir Admin has 6e1e9cc: it wires `TimerContext` in its stand-in's root and makes the stand-in honour
`sort`, `filter[state]` and `q`, red first, and adds the signal to its contract doc. The
coordinator has "honour max_age and acr_values" on its list for Lugh. Tir Admin's history was
rewritten again on 2026-12-14 for the authors: its develop is 9b2d3a4; ids of it noted before then are stale.

Next, in order:

1. Answer Tir Admin as its stand-in takes 6e1e9cc, and anything its users find.
2. 0.1.7 waits until Tir Admin's own release needs it (the coordinator's ruling, 2026-12-13), with the
   coordinator's and the maintainer's yes. LLMS.yaml's `checked_against` moves with the tag.
3. Take "No service does yet" out of `LLMS.yaml` when Lugh's use is public. Waits on Lugh's session.

Planned for 0.1.7, everything there is (no descope proposed):

- The screens every plugin shares: `Overview`, `dannanRoutes`, `dannanSections`, `useReading`, the
  strict readers and `ApiClient.read`. Built and on `develop` (efaa891).
- A section's scope as a list of scopes, any one of which will do. On `develop`.
- From the capability audit (2026-12-13), agreed with the coordinator:
  - Done (0fdf191): `BearerEvents` takes `longest`, and there is no limit unless given.
  - Done (0fdf191): a step-up challenge's `max_age` (RFC 9470) is carried through `reauthenticate` to
    the sign-in request. Lugh's sign-in honouring it is on the coordinator's list for Lugh.
  - Done (df8b721, and search on the shared screens 6e1e9cc): `DataTable` and `useCursorPages` pass a sort and a filter through to the request, so the service
    orders and filters the whole list (tir-admin's admin-api.md "Lists", on tir-admin's develop); a change of
    either starts from the first page. Members then ask for `sort=state,id` rather than sorting the
    page shown.

- Whatever Tir Admin's console, Lugh, Ilmarinen, tomcully.com or the cluster dashboard need from the
  library as they move onto it, when they ask. Nothing asked for yet.

Who uses it: the console, whose browser test passes with 0.1.6; Lugh's dashboard, with 0.1.5 on its
`develop`, not public yet. Ilmarinen, tomcully.com and the cluster dashboard plan to move after their
current releases, each in its own session. Every Tir stack plugin but Macha's is to be built on it
(the maintainer, 2026-12-13; `../lir-develop-cluster/TODO/2026-12-13-admin-plugins.md`).

The survey (2026-12-11, shared code and a few screens read, not every screen):

- **In two projects, so taken in:** a row that opens in place (Lugh's Applications, tomcully.com's
  Users); knowing that a change is under way (tomcully.com; Lugh's buttons can be pressed twice); a
  secret shown once (Lugh; Ilmarinen's service makes such tokens).
- **In one project, so left there until a second needs it:** the cluster dashboard's `Meter`, `StateDot`,
  `Sparkline`, its "5m ago" times and its WebSocket stream; tomcully.com's `ConfirmButton`, theme switch,
  list of a bulk change's outcomes, selection bar, `textarea` style and sideways-scrolling tables.
- **Lugh:** its `QrCode`, offered by its session, stays there: nobody else needs one. Its link to
  enrol keeps Lugh's own notice, as it has no Done button.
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

- **No tag, version bump or release without the coordinator's fresh yes as well as the maintainer's**
  (the maintainer, 2026-12-13, through the Lir Development Cluster session).

- **A release only for new functionality or a consumer that needs it** (the maintainer, 2026-12-13,
  through the Lir Development Cluster session: "In general, there should only ever be a release if we
  have new functionality or something needs it."), amended the same day: "Or, if there's software in
  the wild and it's a bug fix - but not 10 patch versions for ten bugs - one patch version for 10
  bugs." So fixes to a version already in use may go out as one patch carrying all of them, never one
  per bug; otherwise fixes wait for the next release that qualifies. Being staged or tagged is no
  reason to ship.

- **The capability principle** (the maintainer, 2026-12-13;
  `../lir-develop-cluster/docs/capability-principle.md`). The library's promise, in `README.md`: a
  plugin built on it can show and do everything its service's admin API offers. A limit that comes
  from how we built things is a defect, reported to the coordinator with its cause and layer before
  it is fixed. Audit of 2026-12-13: four found, listed under 0.1.7.

- **No sign-in by pasting a token into a page, anywhere** (the maintainer, 2026-12-13, through the Lir
  Development Cluster session: "You never sign in by pasting a token in a webpage"). Checked that day:
  the library has no such path or component; a token reaches it only from `PluginHost.accessToken()`.

- **One minor ahead, and everything planned is in it** (the maintainer, 2026-12-13, through the Lir
  Development Cluster session, which corrected its first relay: "ALL new functionality planned until
  the end of time is 0.3.0. We MIGHT descope and leave more for 0.4.0, but we only plan one minor
  version ahead."). Here the next minor's work is planned under 0.1.7, the version in work. Leaving
  something out is a deliberate descope, proposed to the coordinator with its reason. Asking the coordinator for a version names the
  new functionality or what needs it. 0.1.7 passes: it brings the shared screens, and is asked for
  when Tir Admin's release needs them.

- **Commit and push `develop` when needed, without asking each time** (the maintainer, 2026-12-13:
  "You can commit and push when you need to"). To both remotes, by name, never forced. Tags, bumps and
  releases still need the yes of both the coordinator and the maintainer.

- **Work continuously** (the maintainer, 2026-12-13, through the Lir Development Cluster session).
  While waiting for cluster cores (`claim-board wait` in the background, never polled), another
  session or the maintainer, take the next plan item that does not depend on it: tests written ahead,
  docs, LLMS.yaml, reading for a cause, plan upkeep. No local builds or test runs while waiting for
  cores; release cores when a step ends. This library's gate is a short browser run that has needed no
  cores so far; a heavy job here goes to a claimed machine.

- **No repeated test runs to gain confidence** (the maintainer, 2026-12-11, through the Lir Development
  Cluster session). `CONTRIBUTING.md` has the rule. No test here relied on repetition.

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
  - 30 seconds for a request, 60 for a silent stream. Reason: Lir sends a comment every 15 seconds.
    (The 4 Mi limit on an event taken then was removed on 2026-12-13; see below.)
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

- **The shared screens take the service's name and an optional `copy`** (agreed with Tir Admin,
  2026-12-13, its doc changed to match). Reason: a 403 must name `<service>:read`, which neither the
  routes nor the cluster's id knew; and the clipboard is reached only through the root.
- **A shared screen reads strictly but draws an unlisted value plain** (this session, 2026-12-13).
  Reason: a field of the wrong kind is a broken answer, but a newer Dannan may add a state, and
  refusing the whole screen for it would hide everything else.
- **`useReading` beside `useLoad`, not a change to it** (this session, 2026-12-13). Reason: the shared
  screens need the 403 apart and nothing kept across a reading; `useLoad` keeps the last value on
  purpose, and its users rely on that.

- 2026-12-13: a section's `scope` may be a list, any one of which will do. A service's reading routes
  take `<service>:read` or `<service>:admin` (admin gives read), and someone holding only the admin
  scope saw no Dannan sections. A union keeps every plain-string section as it was; Tir Admin
  preferred it to a separate `anyOf` field.
- 2026-12-13: the library's source is type-checked a second time with `noUncheckedIndexedAccess`
  (`tsconfig.source.json`, in `npm run typecheck`), because consumers compile it with that flag and
  `duration` failed there. Tests are left out of that pass: they index freely and no consumer compiles
  them.

- 2026-12-13: the event parser's default limit of 4 MiB is gone, not raised. No one could show that no
  legitimate event meets 4 MiB, and the browser's EventSource, the reference for a stream, has no
  limit; a plugin that wants a bound gives `BearerEvents` one.
- 2026-12-13: `maxAge` is a second optional argument of `onUnauthorised` and `reauthenticate`
  rather than an object in place of `acr`, so every plugin and console of 0.1.6 goes on working.

- 2026-12-13: a list's filter is an object per field (a value, a list of values, or `gt`/`gte`/`lt`/
  `lte`), not the query string's keys. Reason: a screen builds it from fields, and `listParams` alone
  knows the brackets.
- 2026-12-13: the find box waits for a pause (300 ms, `pause`) by a timer from an optional
  `TimerContext`, and asks at once without one. Reason: the IoC rule forbids a browser default, and a
  required context would break every root of 0.1.6; a replaced read is ended and ignored, so without
  the pause it is only more requests, never a wrong answer. (Superseded the same day's "no delay".)
- 2026-12-13: another page or query keeps the rows in view, marked `aria-busy`, and only "Read again"
  or "Try again" clears them. Reason: the find box sits in the table, and redrawing "Reading" lost its
  focus at each key (Tir Admin, under the capability principle).
- 2026-12-13: each `useConfirm` ask has its own `Confirm`, by a key. Reason: Escape shuts the dialog
  at once but its close event comes in a later task; an ask between them met a dialog opened once
  already, and the late close cancelled it (found by Tir Admin, its e2e test tir-admin 229fcb6).
- 2026-12-14: every commit and tag rewritten to Tom Cully <mail@tomcully.com>, author, committer and
  tagger (the maintainer, through the coordinator and in this session; the coordinator's yes for the
  tags). Ids before then are no longer valid: the old history is in `build/before-author-fix.bundle`
  and the map in `build/author-fix-commit-map.txt`; the ids in this plan were moved. Trees identical
  ref by ref; the repo's `user.email` is set so it holds.
- 2026-12-13: a code edit is made with the Edit tool, not a script (the maintainer's hook); this
  session slipped, and keeps to it from here.

## Open

- Lugh's old copy (`lugh/lugh/ui`, `@lugh/admin-ui`) stays until Ilmarinen's admin, its one user left,
  has moved. Lugh's session then removes it.
- No service but Lir documents an event stream, and the code of Louhi, Mimir and the others has none
  yet (looked for on 2026-12-10). One that adds a stream sends a comment more often than every 60
  seconds.
