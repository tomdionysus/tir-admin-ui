# What the library has

Everything here comes from `tir-admin-ui`. The exact types are in the source, which `src/index.ts`
lists; how to wire it is in [using.md](using.md).

## A screen

A screen reads with `useLoad`, changes with `useAct`, and says what happened with `Messages`:

```tsx
function Topics() {
	const api = useApi<LirApi>();
	const { value, error: loadError, reload } = useLoad(() => api.topics());
	const { act, error, message } = useAct(reload);
	const { ask, dialog } = useConfirm();
	const remove = (topic: Topic) => ask("Delete the topic", <p>{topic.name} and its messages go.</p>, "Delete", () => act(() => api.remove(topic), "Deleted"));
	return (
		<div className="page">
			<Messages {...(loadError && { loadError })} error={error} message={message} />
			<DataTable label="Topics" columns={[{ key: "name", label: "Name", sortBy: t => t.name }]} rows={value} rowKey={t => t.name} onRowClick={remove} />
			{dialog}
		</div>
	);
}
```

## Components

| | What it is for | Good to know |
| --- | --- | --- |
| `AdminShell` | The bar, the sections, who is signed in, and the page around every screen | `embedded` leaves the wordmark, the account, the way out and the footer to the console. `signOut` is a form posted to the service, or a callback. With an `ApiContext` above it, it says how far a merged change short of its spread has reached, above the screen. The bar, the sub-sections and `pinned` keep to the page's edges whatever room the screen keeps for its scrollbar (`--gutter`, measured) |
| `NavBar` | The sections alone; `AdminShell` has it already | Shows a `Section` only to someone with its `scope`, or with any one of a list of scopes; one without a scope is everyone's |
| `DataTable` | Rows of records | A column sorts when it has `sortBy`. The filter box is there when `filterText` is given. Both work on the rows given, so on one page of a paged list. For a list the service sorts and searches whole, give `ordering` and `searching` (from `useCursorPages`): a column with `sortable` (`true` for its key's field, or the field's name) then asks the service, the box asks it for `q` after `pause` ms without a key (300; with a `TimerContext`, at once without), and the rows are shown as served. `busy` marks the rows shown (`aria-busy`) while another page or query is read. The stylesheet draws headers in capitals, so a test reads a header's `textContent`, not its `innerText`. `rows` undefined is still loading; an empty list shows `empty`. With `onRowClick` a row opens by a click, or by Enter when it has the focus; a link, a button or a field in the row keeps its own clicks. `expanded` gives what is open under a row, or nothing for a closed one; the screen keeps which are open |
| `DetailPanel` | One record's fields | A field with `copy` has a button when `onCopy` is given: `copyText` in a browser |
| `StatusPill` | A state, coloured by the service's own map of state to `Tone` | `good`, `warn`, `bad` or `unknown`. A state not in the map is drawn plain |
| `Messages` | What was done, or the error | `loadError` is for a failed read, `error` and `message` for a change, `spread` for how far a merged change short of it has reached |
| `SecretOnce` | A secret the service gives once | The screen holds the `secret` and forgets it in `onDone`. With none it draws nothing |
| `Confirm` | A dialog before a change | Escape and the backdrop cancel. It holds the focus while open and gives it back to what opened it. It is a native `dialog`, which jsdom 29 cannot open: test it in a browser. `useConfirm` is the easier way to it |
| `SignIn` | A standalone UI's sign-in screen | By password when `onPassword` is given, by Lugh when `onLugh` is, or both |
| `FormDialog` | A form in a dialog: a record made or changed without leaving the screen | `onSubmit` runs on the button or Enter, after the browser's own checks (`required` and the like); `busy` holds the button. Escape and the backdrop cancel; the first field has the focus. `wide` for a longer form |
| `Heading` | A screen's title and its buttons | Children are the screen's own buttons; `again` adds "Read again" |
| `Shown` | A `useReading` in its four states | Reading, refused (`refusedText(scope, what)`, exported too), failed with "Try again", and the value |
| `Details` | A record's fields, a label over each value, in a grid | `DetailPanel` is this in a panel. A `Field` may have `beside` (a pill, a button) and `mono` |
| `Fields` | A record's fields small enough for a table's cell | Each label beside its value; the same `Field` as `Details` |
| `Preformatted` | A log, a query, a key and its value, kept as written | Scrolls sideways and within its own height; `wrap` wraps instead |
| `Disclosure` | Something shown on asking | The browser's `details`; `open` to start open |
| `SuggestInput` | A text input offering values as the person types | The browser's `datalist`; takes any value, and every input attribute but `list` |
| `FrameBar`, `FrameEnded`, `FramePage` | What a host draws around a plugin: the console and a service's own page alike | Know no router: the host gives its own links (`name`, `nav`). `FrameBar` keeps one height on every screen; `FrameEnded` says why the sign-on ended, with the way back; `FramePage` is a page with only a message, or a quiet `waiting` line. Cards are markup: `ul.cards` of `.card` |
| `SubNavBar` | The open section's own sections; `AdminShell` has it already | A `Section` with `sections` has a second level, shown under the bar while it is open; one whose sections are all hidden is hidden. `AdminShell`'s `pinned` stays under the bar on every screen, a call in progress say |

## The screens every plugin shares

Built to Tir Admin's contract, `docs/components.md` in the console's repository, which says what each
shows; the routes they read are in its `docs/admin-api.md`.

```tsx
const routes = [{ index: true, element: <Overview service="lir" copy={copyText} dannan /> }, ...dannanRoutes("lir", { copy: copyText })];
const sections = [{ to: "", label: "Overview" }, ...dannanSections("lir")];
```

- `Overview`: You, This node and The cluster, read at once, each failing alone; `dannan` adds the
  partition and the clock, each linking to its screen.
- `dannanRoutes(service, { copy })`: `dannan/members`, `dannan/peers`, `dannan/partition` and
  `dannan/clock`. Members asks Dannan for its own order, `sort=state,id`, and Members and Peers ask the
  service for another by a column and find by `q`; Members keeps one state by `filter[state]`. Neither
  reorders or filters a page, and each keeps its rows in view, busy, while another query is read. `dannanSections(service)` gives their sections, at scope `<service>:read` or `<service>:admin`, since admin gives read.
- `service` is the service's name, not its cluster's id: a 403 names `<service>:read` and `<service>:admin`. `copy` is
  optional; without it an id is plain text.
- Each reading is in one of four states: reading, read, refused (a 403) and failed (a 401 included),
  with "Try again". An answer of another shape fails, naming the field; a field not known is let by,
  and a known field holding a value not listed (a new state) is drawn plain.
  Nothing polls: "Read again" is in each heading.

## Hooks

| | Answers | Good to know |
| --- | --- | --- |
| `useApi<T>()` | The client the root gave, as the service's own class | Throws without an `ApiContext` above it |
| `useLoad(load, deps)` | `value`, `error`, `reload` | Reads again when `deps` change. The last value stays while it reads, and when a read fails. Only the answer to the last question counts |
| `useCursorPages(load, deps, initial)` | `items`, `error`, `busy`, `reload`, the paging, `query`, `ordering`, `searching`, `filterBy` | `load` is given a cursor, the `ListQuery` and a signal that ends a read another has replaced (`sort`, `filter`, `q`; `initial` first) and answers a `Page`: `items`, and `next` or null. `listParams(query)` writes the query as a Tir stack list takes it (tir-admin's admin-api.md, "Lists"). The whole answer fits `DataTable`'s `paging`, `ordering` and `searching`. A change of the query or of `deps` starts from the first page |
| `useAct(after)` | `act`, `error`, `message`, `busy` | `act(change, done)` answers whether it worked, says `done`, then runs `after`, usually a `reload`. `busy` until all of it has ended: give it to a button as `disabled`. A second change is not refused |
| `useConfirm()` | `ask`, `dialog` | Draw `dialog` in the screen. `ask(title, body, action, run, danger)` runs `run` only when confirmed; `danger` is true unless said |
| `useReading(load, deps, initial)` | `reading`, `busy`, `again`, `paging(next)`, `query`, `ordering`, `searching`, `filterBy` | A shared screen's reading: `reading`, then `read` with the `value`, `refused` on a 403 or `failed` with the `message`. `again` reads afresh and keeps nothing; another page or query keeps the value, `busy`, until answered. `load` is given the cursor of the page shown, the `ListQuery` and a signal (pass it to `ApiClient.read`); `paging`, `ordering` and `searching` fit `DataTable` |
| `useTimer()` | The `TimerContext`'s timer, or undefined | The root gives `browserTimer`; `DataTable`'s find box pauses by it |
| `useEvents(url, onEvent, options)` | `connected`, `error` | Each event's data as JSON. `options.events` names the events. An undefined `url` opens nothing. Throws without an `EventsContext` above it |

A list the service sorts and searches whole:

```tsx
const pages = useCursorPages((cursor, query) => api.topics(cursor, listParams(query)), [api], { sort: ["name"] });
const columns = [{ key: "name", label: "Name", sortable: true as const }, { key: "depth", label: "Depth", sortable: true as const }];
return <DataTable label="Topics" columns={columns} rows={pages.items} rowKey={t => t.name} paging={pages} ordering={pages.ordering} searching={pages.searching} />;
```

With `browserTimer` in a `TimerContext` the box waits for a pause in typing; a read another replaces is
ended, and only the last answer is shown.

## The client

`ApiClient` is the base of a service's own client. A subclass reads with `send` and changes with
`change`:

```ts
class LirApi extends ApiClient {
	topics = async () => (await this.send<Topic[]>("GET", "/api/v1/topics")).value;
	remove = (topic: Topic) => this.change("DELETE", `/api/v1/topics/${topic.id}`, undefined, topic.etag);
}
```

- `send` answers a `Versioned`: the `value` and its `etag`. Give that `etag` back to `change` as its
  `Guard`, chosen per route by where the service keeps the object (tir-admin's `docs/admin-api.md`,
  "Changes"):
  - as text, for an object decided by a majority: it goes as `If-Match` (and `"*"` means "it exists");
  - as `{ held: etag }`, for an object kept in merged data: it goes as `If-Held`, never with
    `If-Match`. It promises only that the answering node held what the person saw. A merged object's
    change may also go with no guard.
  - `412 <service>.not_held` comes back as an `ApiError` with the service's message, or, when it gives
    none, `NOT_HELD`: "This node holds a different version from the one you were looking at. Reload
    and try again." (The node may hold an older version as well as a newer one.)
- A creation can carry a `Change-Id` (Lugh's web standard 1.5): `change` and `changeVersioned`
  take it after the guard and send it as the header. `useChangeId(entropy, body)` holds one for a
  form, `{ id, next }`: the same id on every retry of the same submit, a new one once the body
  changes, and after `next()`, called when a creation is done and another begins. `newChangeId(entropy)`
  makes one alone (16 random bytes, unpadded base64url). The root gives `webEntropy`.
- Any 2xx is success: one with no body answers `undefined`, and one with a JSON body answers it (a
  merged change that reaches fewer nodes than it seeks answers 200 with a body where it would
  otherwise answer 204). A caller never insists on 204.
- A merged change short of its spread is a success that says how far it has reached:
  `changeVersioned` answers `{ value, etag, spread }`, `spread` being `{ held, sought }` (a `Spread`)
  from the body's top-level `"spread"`, else from the `Tir-Spread: held=<n>, sought=<m>` header,
  and left out when the change reached its spread. A body holding `spread` alone answers no value.
  Hand it to `Messages`' `spread`, which says it beside what was done (`spreadText` gives the words).
  Whichever call made the change, `change` included, the client also tells everyone watching
  through `watchSpread(watcher)`, which answers the way to stop. `AdminShell` watches the client in
  `ApiContext` and says the last one above every screen, hosted and standalone alike, until
  dismissed: a plugin wires nothing. (Each plugin makes its own client and the console never sees
  its answers, so the console cannot say it.)
- A refusal is an `ApiError`, with the `status`, and the `code` and `message` the service gave as
  `{ "error": { "code", "message" } }`. `errorOf` makes any error a line of text. It also carries:
  - `made`: `"no"` after any 4xx (`no_majority` included) and after 503 `busy` or `unavailable`;
    `"maybe"` after anything else: another 5xx, a code not known, a 2xx that is not JSON, or the
    client giving up (status 0, `timeout`). After `"maybe"` a screen reads before letting anyone try
    again; that read may show a change not yet safe. `madeOf(error)` answers the same for any error a
    change throws, and `"maybe"` for one that is not an `ApiError` (a lost connection, broken JSON).
  - `evidence`: the figures behind the refusal, as the service gave them (`reachable`, `needed`,
    `members`, `held`), each optional, for a person to judge by. Act on the code, never on these.
  - `retryAfterMs`: with `rate_limited`, when to try again, from `retry_after_ms` (a plugin cannot
    read `Retry-After`).
- Under a session cookie, a subclass overrides `ensureCsrf` to read the session and call `setCsrf`.
- `onUnauthorised(acr, maxAge)` is called on a 401, with what a step-up challenge asked for, and `onForbidden`, with the error's code, on a 403.

## Signing in by Lugh

For a standalone UI. `lughSignInUrl` answers where to send the browser, and keeps what the way back
needs in the storage it is given. Given a step-up's `{ acr, maxAge }`, it asks Lugh for that level and a sign-on no older than that.
Its fifth argument is the path the person asked for, as it was encoded. What it keeps is keyed by the
return address (`<origin><base>signed-on`), so two admins on one origin never meet.
`finishLughSignIn(search, storage, redirectUri)`, on the page Lugh returns to, answers a `LughCode`
(the code, the verifier, and `returnTo`: the path asked for if it is under the base, else the base),
or an `error`. A query whose state it never made shows nothing of itself, Lugh's refusal included.
`challengeOf` is the PKCE challenge alone.

## Routing, and the checks every admin runs

Screens are real paths under the base the shell hands over: the router's basename is
`host.basePath`, links go through the router, requests are built on `host.apiBase`, and nothing
names "/" or a fixed path (the maintainer, 2026-12-25). A query may page, filter or sort a list;
it never chooses the screen.

`tir-admin-ui/testing/routing` holds the checks every admin's gate runs over its built admin,
served under a base that is not "/". `checkRouting(page, routes)` runs them all, and each is
exported alone too:

- `hardLink`, `refresh` and `trailingSlash` open each deep screen from a hard link, after a refresh,
  and with a slash added;
- `inAppLink` follows a link within the admin and expects to stay under the base;
- `unknownScreen` expects the plugin's not-found screen, never a blank page;
- `afterSignOn` opens a deep screen signed out and expects the sign-on to come back to it;
- `forgedSignOn` opens `signed-on` with a made-up code and state, and expects no token request and
  the base's own screen at the base.

The checks hold for a user app as much as for an admin. An app with no sign-on says so with
`session: "none"`, and the two sign-on checks are left out; an admin always has one.

`page` is anything with `goto`, `reload` and `url`; Playwright's `Page` fits. `routes` gives the
base, the deep screens (at least one dotted name, one trailing dot, one `%2F` and one spelt name
such as `~.`, or the checks refuse to run), and the project's own ways to see a screen drawn, follow
a link, see the not-found screen, and sign out and on. `shows` is handed the screen's names, decoded
and read back (`zones/~.` shows `zones` and `.`), and must see them on the page: a plugin that forgets
`segmentOf` fails there. A failure is a `RoutingError` saying what broke.

```ts
await checkRouting(page, {
	base: `${server}/zones-admin/`,
	deep: ["zones/example.com.", "zones/0%2F25.2.0.192.in-addr.arpa.", "zones/~.", "keys/a.b"],
	shows: async (page, screen, names) => {
		await page.getByTestId("screen").and(page.getByText(names.at(-1) ?? "Zones")).waitFor();
	},
	follow: page => page.getByRole("link", { name: "Zones" }).click(),
	followed: "zones",
	notFound: page => page.getByRole("heading", { name: "Not found" }).waitFor(),
	session: {
		signOut: page => page.evaluate(() => sessionStorage.clear()),
		signOn: page => signOnAsAdmin(page),
		tokenRequests: () => tokenRequests, // counted by the test's page.on("request")
	},
});
```

## Small things

- `when(time)`: an RFC 3339 time as the person's own clock shows it; `whenMs(ms)` the same for Unix
  milliseconds.
- `besideModule(name, import.meta.url)`: a module's own files, never from a fixed path. It refuses
  an address that leaves its origin (`AddressError`). The router's basename is `host.basePath`, and
  requests are built on `host.apiBase`.
- `pathFrom(...segments)`: a screen's or a request's path, each segment encoded on its own, so
  `pathFrom("zones", "0/25.2.0.192.in-addr.arpa.")` is `/zones/0%2F25.2.0.192.in-addr.arpa.`. A
  name no address can hold (empty, `.` or `..`) is spelt with one `~` in front, and so is any such
  name with `~`s already before it: `""` is `~`, `.` is `~.`, `~` is `~~`. Every other name, `~bob`
  and `...` included, is left alone. Give it to the router or the API client, never join strings.
- `segmentOf(decoded)`: the reading half, for a route parameter as the router decoded it
  (`segmentOf(useParams().zone!)`): one `~` comes off a spelt name and nothing else. A server reads
  its path parameters the same way.
- `readBase(meta, location.pathname)`: the base the server wrote into `<meta name="tir-admin-base">`,
  checked: missing, left as `%TIR_ADMIN_BASE%`, malformed, holding a dot segment, or not where the
  page was opened, it throws `BaseError`. `basePathOf(base)` is the base as `host.basePath` takes
  it, with no trailing slash and empty at `/`. Neither needs the admin shell, so a user app uses
  them as they are.
- `readScopes(service)`: a service's read and admin scopes, for a section's `scope`.
- `ApiClient.read(path, signal)`: a GET of any path, answering the parsed body, for a screen that
  cannot assume the service's own subclass. An aborted `signal` ends the request (a subclass's `send`
  takes one as its fifth argument).
- `visible(sections, scopes)`: the sections a person may read.
- The adapters (`browserFetch`, `browserTimer`, `cookieEvents`, `BearerEvents`, `webEntropy`,
  `copyText`) and the ports they fill (`Timer`, `Events`, `EventStream`, `Entropy`) are in
  [using.md](using.md#what-is-outside).

## Styles for a service's own markup

| Class | For |
| --- | --- |
| `page`, `page-header`, `actions` | A screen, its title and the buttons beside it |
| `panel` | A box of related things |
| `form-grid`, `field`, `field wide`, `checkbox`, `form-actions` | A form |
| `btn`, `btn primary`, `btn danger` | A button |
| `form-error`, `form-saved`, `muted`, `mono` | Text |
| `notice`, `notice warn`, `notice bad` | Something to know before going on |
| `secret-once`, `chips` | A secret shown once; a row of pills |
| `tone good`, `tone warn`, `tone bad`, `tone unknown`, `copyable`, `reading-large`, `checks` | Text in a verdict's colour; an id with its copy button; a reading drawn large; a list of checks |
| `preformatted`, `fields`, `details`, `disclosure` | What the components of those names draw |
| `textarea`, `textarea.mono` | Styled as an input is; `mono` for code |
| `frame-bar`, `frame-name`, `frame-account`, `frame-ended`, `frame-page`, `cards`, `card` | A host's frame: its bar, why the sign-on ended, a page with only a message, a page of cards |

Links, the focus ring, `strong` and `em` are styled; a link in running text is underlined. A long
value in a table's cell breaks rather than widening the table.

Every colour, type size, line, weight and space is a custom property in `src/styles/tokens.css`, named
by its role (`--text-base`, `--space-4`, `--surface`): a service's own layout CSS uses `var(--...)`
and no value of its own. The colours are dark, or light when the reader's system asks for light
(`prefers-color-scheme`); `color-scheme` is set, so native controls follow. The base size is 14px.
