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
| `AdminShell` | The bar, the sections, who is signed in, and the page around every screen | `embedded` leaves the wordmark, the account, the way out and the footer to the console. `signOut` is a form posted to the service, or a callback |
| `NavBar` | The sections alone; `AdminShell` has it already | Shows a `Section` only to someone with its `scope`; one without a scope is everyone's |
| `DataTable` | Rows of records | A column sorts when it has `sortBy`. The filter box is there when `filterText` is given. Both work on the rows given, so on one page of a paged list. `rows` undefined is still loading; an empty list shows `empty`. With `onRowClick` a row opens by a click, or by Enter when it has the focus; a link, a button or a field in the row keeps its own clicks. `expanded` gives what is open under a row, or nothing for a closed one; the screen keeps which are open |
| `DetailPanel` | One record's fields | A field with `copy` has a button when `onCopy` is given: `copyText` in a browser |
| `StatusPill` | A state, coloured by the service's own map of state to `Tone` | `good`, `warn`, `bad` or `unknown`. A state not in the map is drawn plain |
| `Messages` | What was done, or the error | `loadError` is for a failed read, `error` and `message` for a change |
| `SecretOnce` | A secret the service gives once | The screen holds the `secret` and forgets it in `onDone`. With none it draws nothing |
| `Confirm` | A dialog before a change | Escape and the backdrop cancel. It holds the focus while open and gives it back to what opened it. It is a native `dialog`, which jsdom may not open: test it in a browser. `useConfirm` is the easier way to it |
| `SignIn` | A standalone UI's sign-in screen | By password when `onPassword` is given, by Lugh when `onLugh` is, or both |

## Hooks

| | Answers | Good to know |
| --- | --- | --- |
| `useApi<T>()` | The client the root gave, as the service's own class | Throws without an `ApiContext` above it |
| `useLoad(load, deps)` | `value`, `error`, `reload` | Reads again when `deps` change. The last value stays while it reads, and when a read fails. Only the answer to the last question counts |
| `useCursorPages(load, deps)` | `items`, `error`, `reload`, and the paging | `load` is given a cursor and answers a `Page`: `items`, and `next` or null. The whole answer fits `DataTable`'s `paging`. A change of `deps` starts from the first page |
| `useAct(after)` | `act`, `error`, `message`, `busy` | `act(change, done)` answers whether it worked, says `done`, then runs `after`, usually a `reload`. `busy` until all of it has ended: give it to a button as `disabled`. A second change is not refused |
| `useConfirm()` | `ask`, `dialog` | Draw `dialog` in the screen. `ask(title, body, action, run, danger)` runs `run` only when confirmed; `danger` is true unless said |
| `useEvents(url, onEvent, options)` | `connected`, `error` | Each event's data as JSON. `options.events` names the events. An undefined `url` opens nothing. Throws without an `EventsContext` above it |

## The client

`ApiClient` is the base of a service's own client. A subclass reads with `send` and changes with
`change`:

```ts
class LirApi extends ApiClient {
	topics = async () => (await this.send<Topic[]>("GET", "/api/v1/topics")).value;
	remove = (topic: Topic) => this.change("DELETE", `/api/v1/topics/${topic.id}`, undefined, topic.etag);
}
```

- `send` answers a `Versioned`: the `value` and its `etag`. Give that `etag` back to `change`, and it
  goes as `If-Match`.
- A refusal is an `ApiError`, with the `status`, and the `code` and `message` the service gave as
  `{ "error": { "code", "message" } }`. `errorOf` makes any error a line of text.
- Under a session cookie, a subclass overrides `ensureCsrf` to read the session and call `setCsrf`.
- `onUnauthorised` is called on a 401 and `onForbidden`, with the error's code, on a 403.

## Signing in by Lugh

For a standalone UI. `lughSignInUrl` answers where to send the browser, and keeps what the way back
needs in the storage it is given. `finishLughSignIn`, on the page Lugh returns to, answers a
`LughCode` for the service's back end to exchange, or an `error`. `challengeOf` is the PKCE challenge
alone.

## Small things

- `when(time)`: an RFC 3339 time as the person's own clock shows it.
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
| `notice`, `notice warn` | Something to know before going on |
| `secret-once`, `chips` | A secret shown once; a row of pills |

Colours and sizes are custom properties, listed at the top of `src/styles/admin.css`: use `var(--good)`
and the like rather than a colour. The library is dark only.
