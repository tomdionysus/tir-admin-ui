# Tir Admin UI: active plan

## Resume here

0.1.7 is public at https://github.com/tomdionysus/tir-admin-ui and on the forge: `main`, `develop`
and the tags (2026-12-14, the maintainer's yes given here and the coordinator's). What it carries and
its gate are in `COMPLETED.md`. Every commit and tag was rewritten to Tom Cully <mail@tomcully.com>
on 2026-12-14 (Decisions).

**In progress: one look (the maintainer's ruling of 2026-12-25, relayed by the coordinator and
Tir Admin).** Admin interfaces are containers for their plugin, combinable in the console, on this
library, with no visual jarring between them, and indifferent to the path they are served under.
Work goes on branch `feature/one-look`. No tag without the coordinator's yes and the maintainer's.
Builds and tests go on a claimed Pi, not the Mac.

**State of the branch (2026-12-26, first gate run on corvus-jupiter, 2 cores, claimed until 18:57Z):**
- `npm ci`, then typecheck: two errors, fixed (`lughIssuer.ts` `body["error"]`, the test clock's
  type in `session.test.ts`); typecheck then clean.
- The suite once at the head, 2 workers: **291 passed, 4 failed (295; 28 files, 2 failing)**.
  - `src/layout/embedded.test.tsx`: the background expects the dark set's rgb(12, 14, 16), and
    headless Chromium prefers light (the light set came after the test was written); and the
    sections start 15 px left of `.page` at 414 and 1100 px wide (1600 passes).
  - `src/testing/routing.test.ts`: "refuse a case without ... a trailing dot ..." gets the hard-link
    (%2F) fault before the trailing-dot one; the harness's order of checks or the test's case.
- Next: fix those four, run the two files, then the suite once; show the reds at their commits by
  file; release the claim; counts to the coordinator and Tir Admin; then ask for the merge and tag.
  - `tokens.css`: dark and light colours, plus type, line, weight and space tokens, with
    `color-scheme: light dark`.
  - `admin.css` on the tokens, with the base size moved to 14px. It adds links, the focus ring,
    `strong` and `em`, `textarea`, overflow-wrap in table cells, `preformatted`, `fields`,
    `disclosure`, `notice bad`, and the frame classes (`frame-bar`, `frame-ended`, `frame-page`,
    `cards`, `card`).
  - `fonts.css` on `@fontsource-variable/roboto` 6.0.0, a new dependency.
  - Playwright raised to 1.66.1, so the browsers already on the Pis (chromium-1260) are the ones
    used.
  - New components:
    - `Blocks.tsx`: `Preformatted`, `Details`, `Fields`, `Disclosure`;
    - `SuggestInput`;
    - `FormDialog`, which shares the modal logic with `Confirm`;
    - `Heading` with children;
    - `refusedText`, `Shown`, `Copyable`, `readScopes` and `whenMs` exported;
    - sections with `sections` (a second level, through `SubNavBar`);
    - `AdminShell`'s `pinned`;
    - the frame, `layout/Frame.tsx`: `FrameBar`, `FrameEnded`, `FramePage` (cards are markup),
      shaped from the console's `ConsoleBar`, `Notice` and `ended` line, router-agnostic.
  - Tests for all of it in `src/components/oneLook.test.tsx` (theme by computed style, the light
    set, FormDialog, Heading, the blocks, the second level, the frame).
  - `docs/components.md` and the Roboto part of `docs/using.md` are updated.
  - Routing (below): `scripts/sourceRules.ts`'s `assumesRoot` and `routingFaults`, and the shared
    harness `src/testing/routing.ts` (exported as `tir-admin-ui/testing/routing`), each red first.
  - Since then, each red then green, untested (pairs for the gate to show red, then green):
    - `src/lib/paths.ts`: `pathFrom`, `readBase`, `basePathOf` (1679a45 / cd59980), and G's
      spelling with its reading half `segmentOf` (6c97cbc / 8816131);
    - `checkRouting`: `forgedSignOn` and `session: "none"` (3acf25c / 7c547b9), and a spelt deep
      screen drawn as its real name, `shows(page, screen, names)` (cdafb5e / 008cb90);
    - `lughSignIn`: kept under a key carrying the return address, `returnTo` checked under the
      base, nothing shown from a query with another state (5eb65e1 / d52aaa9).
      `finishLughSignIn` now takes `redirectUri` (to go in 0.1.8's notes).
- Next, in order (the coordinator's yes of 2026-12-25 to build now on this branch, unmerged and
  untagged, red first, counts to it; Pi runs keep their place, never ahead of the trial's builds):
  1. The host's session core, `src/host/`, behind ports: tokens in sessionStorage under keys
     carrying the base; a Web Lock named by a random id kept beside them, a copy (another tab still
     holds it after a short wait) dropping its tokens unrevoked and signing on afresh; a mark around
     each refresh, a page that finds it not using that refresh token; sign-out revoking at Lugh and
     clearing. Red at 2f8991d; `src/host/session.ts` (`TabSession`) and the `Clock` and `Locks`
     ports written green (58df121), untested; the real `browserClock` and `browserLocks`, with a
     test of the locks (fde08d2); `LughIssuer`, red at ba380ce, green at 6271053.
     After the maintainer's stop (2026-12-25, lifted 2026-12-26 14:41Z, the focus now building on
     the new Dannan and Dagda structure), the coordinator approved, each red then green, untested:
     - the Overview's "You" card, the subject once when the name is null (006de57 / 1edbce8);
     - a change's `Guard`: text as `If-Match`, `{ held }` as `If-Held`, never both, `NOT_HELD`'s
       words when the service gives none (620f16b / 8b24b8c), as tir-admin's `docs/admin-api.md` on
       its develop says (eef040d, the contract with the spread; the documents branches are gone);
     - after the maintainer's ruling on the error table (2026-12-26): `ApiError.made` ("no" or
       "maybe") and `evidence` (a2360de / e18605b), and `retryAfterMs` from 429's `retry_after_ms`
       (e68827b / 6527b1c);
     - any 2xx is success, with a JSON body or none (57764ff / 0c7f330);
     - Tir Admin's review: `made` "no" only for a 4xx or a 5xx busy or unavailable, so a 2xx not
       JSON is "maybe"; `madeOf(error)` answering "maybe" for anything not an `ApiError`
       (fe3cac1 / e002196).
     - a merged change short of its spread (names from Dannan's kit through the coordinator:
       header `Tir-Spread: held=<n>, sought=<m>`, top-level body field `"spread"`, on a 200 or 201,
       a success): `changeVersioned` answering `Versioned.spread`, the body's else the header's,
       whole numbers only; a body of `spread` alone as no value; `spreadText` and `Messages`'
       `spread` (84011e0 / 55024c8); telling of it whichever call made the change (Tir Admin's
       point that `change` alone would lose it): first `onSpread` (fc20635 / a42f0ce), then, since
       each plugin makes its own client and the console never sees its answers,
       `watchSpread(watcher)` for any number of watchers and `AdminShell` saying it above every
       screen, hosted and standalone, until dismissed (250d81b / 25d822f).
     - Lugh's request: a creation's `Change-Id` (its web standard 1.5): `change` and
       `changeVersioned` take `changeId` after the guard; `newChangeId(entropy)` and
       `useChangeId(entropy, body)`, held across retries, new on another body or `next()`
       (95f4cf6 / 525125c). Lugh answers a creation still being made with 503 `timed_out`
       ("maybe"), so the error table stands; its dashboard takes this up at 0.1.8's tag.
  2. The shell's base port (reads the meta and `location.pathname`, refuses with one fixed line),
     the `signed-on` screen, and the host whole (item 3), with Tir Admin's answers of 2026-12-25:
     - Dannan: POST `<apiBase>/session` {username, password} gives {token, token_type, expires_unix_ms,
       subject, name?, scopes}; no refresh; a 401 at any time means ask for the password again;
       DELETE `<apiBase>/session` signs out. With no "name" the page shows the subject (the
       coordinator's ruling): the host's tests cover an answer with no name.
     - Lugh: POST `<issuer>/oauth2/token`, a form with client_id and no secret; refresh tokens
       rotate on every use, and a scope must never be asked for on a refresh (Lugh spends the token
       first); the id_token from the first exchange is kept for logout's id_token_hint. Revoke at
       `<issuer>/oauth2/revoke` (token, client_id), then clear, then go to `<issuer>/oauth2/logout`;
       a failed revoke holds nothing up. The console's `src/signon/lughSignOn.ts` is the reference.
     - The reload test prints how long the lock's wait really was, in all three browsers on a Pi.
  3. Playwright Test 1.66.1 in the library: `checkRouting` over a served build at a base not "/",
     and the shell's own tests: a duplicated tab, both refreshing, neither signed out; a reload while
     a refresh is held back, still on the screen; an ordinary reload not redirecting.
  4. **Ahead of the services:** a service with merged objects needs `If-Held` from a tagged library
     before its conformance reaches a live node (Manannan already refuses a tag in `If-Match`; Tir
     Admin, 2026-12-26). So this gate, then a tag on the coordinator's and the maintainer's yes,
     come first; the host work below may follow the tag.
  4a. When the wait wakes: `npm ci`; each red at its commit; then `nice -n 19 npm run check` at the
     head with 2 workers. Fix, release, send the counts to the coordinator and Tir Admin.
  5. Tell Tir Admin when the shell, the path helper, the source check and checkRouting are on a
     commit others can use.
- **Routing (the maintainer, 2026-12-25):** "Proper grown up RESTful paths, no amateur-hour hash or
  query routing, real paths, path base injection (that's what the admin shell is for), refreshes
  work properly, hard linking works properly. No exceptions." It covers user apps too.
  - The design is accepted by the coordinator: `../tir-admin/docs/admin-base.md` (Tir Admin's, read
    only). Items 10 and 11 hold the host's rules: tokens, Lugh's included, in sessionStorage for the
    tab (the maintainer); `signed-on` reserved; the duplicated tab and the lost refresh. User apps
    follow items 1 to 3, 7, 8, 10 and 11.
  - %2F passing HAProxy and Aonbharr is not shown yet (Tir Admin tries it on the trial): never state
    it as fact in the docs.
  - Withdrawn: the "-" marker, the index.html exception, and the manifest-base helpers.
    `besideModule` stays.

Order, 1 to 5:

1. **Theme.**
   - `color-scheme` set.
   - Links, the focus ring and `strong` move into the library; the reset stops removing bold.
   - `textarea` gets a style.
   - Type sizes and spacing become role-named tokens.
   - Roboto is carried as `fonts.css` plus woff2, loaded by the page, since `@font-face` does nothing
     in a shadow root.
   - The console's bar, cards and notices come in at one base size of 14px (was 13px; say so in the
     tag's notes).
   - **Dark and light** (the maintainer): a light set beside the dark, chosen by
     `prefers-color-scheme`, all through the tokens.
2. **Routing and the injected base**: see "Routing" above. The source check and the harness are
   written; the shell's base comes with item 3.
3. **One standalone host for every service.**
   - It mounts the plugin's own module by `mount(root, host)`.
   - The plugin always draws `AdminShell` embedded. The host draws the wordmark, the account,
     sign-out and a line saying why the session ended.
   - Two sign-ons only: Dannan's `POST /session` (bearer token), and Lugh where issuers are
     configured. No token field and no token in a page's files.
   - The token is kept in `sessionStorage` for the tab, under a key carrying the base: a reload stays signed in, and closing the tab
     signs out (the maintainer, 2026-12-25). The strict CSP that makes this safe is kept.
   - No host name in code.
   - `docs/using.md` is rewritten for it; `docs/plugins.md` is Tir Admin's.
4. **Components**, taken:
   - `Heading` with a place for a screen's own buttons, and `Shown` exported (both in
     `src/screens/Reading.tsx`). This also covers the loading-and-error state and the refused text.
   - a preformatted block;
   - overflow-wrap in table cells;
   - an input with suggestions;
   - a field list for a table cell, with a pill beside a value;
   - details as a component;
   - a second level of sections;
   - a shell slot shown on every screen;
   - a dialog holding a form;
   - `whenMs` exported.
   Refused, and accepted by the coordinator: Lugh's QR symbol and recovery-code grid (its account page
   leaves the admin, and only Lugh asked).
5. **The style check**: one script here, run by each project at its pinned tag and by the console,
   with an exceptions file and a computed-style browser helper (Tir Admin's proposal, in its message of
   2026-12-25).

The gate on the Pis:
- The coordinator's tally: Node 24 at `/opt/node-24`, and Playwright 1.66.1's browsers in
  `/root/.cache/ms-playwright`, on all four Pis. Nothing needs installing, since Playwright was
  raised to match.
- If anything is ever installed, set `PLAYWRIGHT_SKIP_BROWSER_GC=1`, so builds that Lugh and Tir
  Admin use are not deleted, and send the coordinator only what was added.
- If Chromium will not run on a Pi, tell the coordinator before choosing anything else.

Tir Admin's develop is 5cc9d38 (its ids from before 2026-12-14 are stale). The coordinator has
"honour max_age and acr_values" on its list for Lugh. Still open: take "No service does yet" out of
`LLMS.yaml` when Lugh's use is public (waits on Lugh's session).

Planned for 0.1.8, everything there is (no descope proposed): the one-look work above, and whatever
the console, Lugh, Ilmarinen, tomcully.com or the cluster dashboard ask for as they move onto the
library.

Who uses it: the console, on 0.1.6 until it takes 0.1.7; Lugh's dashboard, with 0.1.5 on its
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

- **The cluster's private network** (the maintainer, 2026-12-14, through the coordinator) may carry
  data between cluster machines: Mac 10.44.100.222, jupiter .169, saturn .170, neptune .202, venus
  .227 (venus cannot receive on it until its cable is fixed). ssh, scp and rsync there take
  `-o HostKeyAlias=<the machine's 10.44.1.x address>`; host key checking stays on. Claims are
  unchanged. This library's gate has needed no cluster so far.

- **No repeated test runs to gain confidence** (the maintainer, 2026-12-11, through the Lir Development
  Cluster session). `CONTRIBUTING.md` has the rule. No test here relied on repetition.

## Decisions

- **Its name, its place and that it starts from a copy of Lugh's admin UI** (the maintainer,
  2026-12-10).
- **The tagline "The Administration Component Library", and Node 24** (the maintainer, 2026-12-10).
- 2026-12-25, the maintainer's answers on the admin shape:
  - **Dark and light themes.**
  - **Base path handled at run time, in this library.**
  - **The standalone host keeps the token in `sessionStorage`**, chosen over signing in again on each
    reload. Reason: a reload should not sign the user out.
- 2026-12-25 (this session): **no contract change** for sections, the shell slot or the host. All
  three sit on the plugin's side of `PluginHost`.
- 2026-12-25 (this session): **one base size of 14px**, the console's. These screens mostly live in
  the console.
- 2026-12-25 (the maintainer, through the coordinator): **real paths, the base injected by the
  shell, refresh and hard links work, no exceptions.** This replaces both his "just domain" answer
  and the "-" marker design, which was dropped unbuilt. `besideModule` refuses anything that leaves
  the origin. Reason: a protocol-relative name (`//evil.example/x.js`) loaded by a trusted script
  passes `'strict-dynamic'`.
- 2026-12-25 (this session): **one shared routing harness, framework-neutral**. It takes any page
  with goto, reload and url (Playwright's fits) and the project's own predicates. Reason: every
  project runs the same checks, and the harness is itself proved on a fake page with each fault
  switched on.
- 2026-12-25 (this session, asked by the coordinator): **Playwright Test 1.66.1 is the one browser
  runner for the routing checks of every project.** Reasons: the checks need real top-level
  navigation against a served build, which Vitest's browser mode does not do; the console already
  uses it; and 1.66.1's browsers are the ones already on the Pis. The library's own component tests
  stay on Vitest's browser mode, which runs on the same Playwright.
- 2026-12-25 (the maintainer, by the question tool, through the coordinator): **the routing rule
  covers user apps too**, so the path helper, the fallback rules and the harness work for an app not
  hosted in the admin shell. Reason: his rule says "No exceptions".
- 2026-12-26 (the coordinator, Tir Admin agreeing): **a change's guard is `string | { held }`**,
  chosen per route by the service's client, additive so no existing client breaks. Reason: only the
  service knows whether an object is decided or merged, and web standard 1.5 forbids `If-Match`
  with a tag on a merged object. `NOT_HELD` says "a different version", not "a newer one", since the
  answering node may be behind.
- 2026-12-26 (the maintainer, through the coordinator): **the error table stands**: 409 no_majority,
  503 busy and unavailable not made; 500 internal, 503 timed_out and short_of_majority maybe made; a
  tag in If-Match on a merged object is 400 invalid. The library answers `made` from the status and
  code, treating any code it does not know at 5xx as "maybe". Reason: a screen must never invite a
  second try of a change that may have landed.
- 2026-12-26 (from the contract): **whoami's `name` is null, never left out**, so the shape stays
  strict; only POST /session may leave "name" out.
- 2026-12-26 (the maintainer, through the coordinator): **questions go to Dannan, not to the
  maintainer**, while that order stands; approvals that are his alone still wait for him.
- 2026-12-25 (Tir Admin): **the lock's wait is 500 ms, an option given to the session through its
  constructor**, asked for with a timeout rather than asked once whether free. Reason: an ordinary
  reload goes on the moment the old page lets go; 500 is a guess, so the reload test measures it.
  The cost of too short a wait is one redirect to the same screen, never a sign-out.
- 2026-12-25 (the coordinator, relayed by Tir Admin): **POST /session may leave out "name"; the page
  then shows the subject**, and the host's tests cover it.
- 2026-12-25 (the coordinator, relayed by Tir Admin): **G, the narrower form**: a name matching
  `^~*\.{0,2}$` is written with one more "~", and a decoded value matching `^~+\.{0,2}$` loses one.
  Reason: "", "." and ".." cannot stand in a path, and the wider form would make an old call for
  "~bob" reach "bob". Checked one-to-one here and by Tir Admin over 1093 names.
- 2026-12-25 (the maintainer, relayed by the coordinator): **sessionStorage for all tokens, Lugh's
  included**, with no redirect on an ordinary reload. The coordinator accepted item 10's handling of
  a duplicated tab and a lost refresh (the maintainer may still overrule it).
- 2026-12-25 (this session): **`finishLughSignIn` shows nothing from a query whose state it never
  made**, Lugh's refusal included. Reason: anyone can write `?error_description=...`, and item 10
  says the shell shows nothing from such a query.
- 2026-12-25 (this session): **`checkRouting` takes `session: "none"`, said in so many words**, for
  a user app with no sign-on. Reason: an optional field would let an admin skip the sign-on checks
  by leaving it out.
- 2026-12-25 (the coordinator): **the library builds the shell now**, on `feature/one-look`,
  unmerged and untagged, while the trial runs. Reason: every admin project builds on it.
- 2026-12-25 (the coordinator): **queries are not routes and are not checked**. Paging, filters and
  sort on a list's own path are allowed. Reason: the coordinator corrected his first text, which
  named "?page=".
- 2026-12-25 (this session): **tokens named by role**, never by colour, so the light set redefines
  only values.
- 2026-12-25 (this session): **the library carries Roboto as a dependency**
  (`@fontsource-variable/roboto`), in a `fonts.css` of its own, loaded by the page. Reason:
  `@font-face` is ignored in a shadow root.
- 2026-12-25 (this session): **Playwright pinned to the console's 1.66.1.** Reason: the Pis already
  hold its browsers, so nothing has to be installed.
- 2026-12-25 (this session): **the new components use no inline `style`**, for example the field
  list's `display: contents` is a class. Reason: the coming style check forbids inline styles in
  projects, and the library follows its own rule.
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
- 2026-12-26: any 2xx is a change's success, with a JSON body or none (the coordinator). Reason: a
  merged change short of its spread answers 200 with a body where it would answer 204, and a caller
  insisting on 204 would call that success a failure.
- 2026-12-26: `made` is "no" only after a 4xx, or a 5xx busy or unavailable; anything else is
  "maybe". `madeOf(error)` answers "maybe" for an error that is not an `ApiError` (a lost
  connection, broken JSON, an abort), rather than wrapping them. Reason (Tir Admin's review): a 2xx
  not JSON was "no" and invited a second try of a change most likely made; one function lets a
  screen ask once, and an asker's abort keeps its own type.
- 2026-12-26: the spread is handed back beside the value (`Versioned.spread`), read from the body's
  top-level `spread`, else the `Tir-Spread` header; a body holding `spread` alone is no value.
  Reason: the coordinator's order (body first, header as fallback), and Tir Admin's note that a
  change typed as answering nothing would otherwise get `{ spread }` as its value. No resource has
  a top-level `spread` of its own, so a resource keeps it in its value untouched. All three details
  (none when the spread is reached, `spread` alone with no resource, no resource's own `spread`)
  approved by the maintainer through the coordinator, 2026-12-26; a request of several writes
  reports the one with the fewest held.
- 2026-12-26: `AdminShell` says a short spread itself, watching the client in `ApiContext` through
  `watchSpread`, a subscription rather than one `onSpread` property. Reason (Tir Admin): each plugin
  makes its own client and the console never sees its answers, so only what every plugin mounts can
  say it hosted and standalone alike; a single property would let the shell and a plugin overwrite
  each other.
- 2026-12-26: a creation's `Change-Id` is held by the screen (`useChangeId`), never made per call by
  the client. Reason (Lugh): the id lives as long as the form's submit is retried and is new once the
  body changes or another creation starts; one per call would make each retry a new creation.

## Open

- Lugh's old copy (`lugh/lugh/ui`, `@lugh/admin-ui`) stays until Ilmarinen's admin, its one user left,
  has moved. Lugh's session then removes it.
- No service but Lir documents an event stream, and the code of Louhi, Mimir and the others has none
  yet (looked for on 2026-12-10). One that adds a stream sends a comment more often than every 60
  seconds.
