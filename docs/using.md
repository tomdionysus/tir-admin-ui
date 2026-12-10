# Using the library

The screens are the same in both modes. Only the root differs: it makes the client and the event
source, and hands them down.

| | Standalone | Plugin |
| --- | --- | --- |
| Requests | `new Api(browserFetch, browserTimer)` | `new Api(browserFetch, browserTimer, host.apiBase, () => host.accessToken())` |
| Signed by | session cookie and CSRF token | bearer token |
| Events | `cookieEvents` | `new BearerEvents(() => host.accessToken(), () => host.reauthenticate())` |
| Shell | `<AdminShell ...>` | `<AdminShell embedded ...>` |
| Styles | `import "tir-admin-ui/styles/all.css"` | `import styles from "tir-admin-ui/styles/all.css?inline"` |

`Api` is the service's own subclass of `ApiClient`, with a method for each thing it can ask.

```tsx
<ApiContext value={api}>
	<EventsContext value={events}>
		<RouterProvider router={router} />
	</EventsContext>
</ApiContext>
```

Make `api` and `events` once, at the root. Another `events` object opens every stream again.
`useApi` and `useEvents` throw when nothing above them gives a client or an event source.

`useEvents` takes the stream's whole address. In a plugin that begins with `host.apiBase`.

## One React

A project depends on the repository at a tag, and then has one copy of React:

```json
"tir-admin-ui": "github:tomdionysus/tir-admin-ui#0.1.1"
```

To move to another tag, name it to npm. After only an edit of `package.json`, `npm install` keeps the
commit in the lock file and does not say so (seen with npm 11.9.0):

```sh
npm install --save-exact github:tomdionysus/tir-admin-ui#0.1.1
```

One that links it by file
path names the shared packages in its Vite configuration:

```ts
resolve: { dedupe: ["react", "react-dom", "react-router"] }
```

Without it the library's files look for React from where the library is: they bring in a second copy
when its own packages are installed there, and the build fails when they are not.

## Limits

- A request is given up after 30 seconds, as an `ApiError` with the code `timeout`. The client's last
  argument changes it. A change given up on may still have been made.
- A bearer stream that sends nothing for 60 seconds is dropped and opened again, so a service sends a
  comment on a quiet stream more often than that. `BearerEvents`' last argument changes it.
- A bearer stream's event is at most 4 Mi characters. A longer one drops the stream.
- A bearer stream answered 401 is not opened again: `useEvents` answers an error, and `BearerEvents`
  calls its second argument.
- None of this holds for `cookieEvents`: an `EventSource` shows neither the status nor the comments.
  A standalone UI learns that its session has ended from its next request.

## The plugin

The types are in `tir-admin-ui/contract`, which needs no React. `mount` adopts the styles in the
shadow root it is given:

```ts
const sheet = new CSSStyleSheet();
sheet.replaceSync(styles);
root.adoptedStyleSheets = [sheet];
```

Set the client's `onUnauthorised` to call `host.reauthenticate()`, as `BearerEvents` is given it.

The embedded shell draws the sections and the status. The console's bar has the wordmark, the account
and the way out. It fills the height of what holds it.

The service is on another origin than the console, so it answers CORS for what the client sends and
reads: the headers `Authorization`, `Content-Type` and `If-Match`, every method its API uses, and
`ETag` exposed. Without the last, a versioned change is sent with an empty `If-Match`.

## Roboto

The library names Roboto and does not carry it. A standalone page declares it, for example with
`@fontsource-variable/roboto`. In the console the console's page does.

## What is outside

`src/adapters/browser.ts` has everything that touches the browser, for a root to hand over:
`browserFetch`, `browserTimer`, `cookieEvents`, `BearerEvents`, `webEntropy` (for `lughSignInUrl`) and `copyText`
(for `DetailPanel`'s `onCopy`). A test hands over its own.
