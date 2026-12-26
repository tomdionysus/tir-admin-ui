# Using the library

The screens are the same in both modes. Only the root differs: it makes the client and the event
source, and hands them down.

| | Standalone | Plugin |
| --- | --- | --- |
| Requests | `new Api(browserFetch, browserTimer)` | `new Api(browserFetch, browserTimer, host.apiBase, () => host.accessToken())` |
| Signed by | session cookie and CSRF token | bearer token |
| Events | `cookieEvents` | `new BearerEvents(() => host.accessToken(), (acr, maxAge) => host.reauthenticate(acr, maxAge))` |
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
"tir-admin-ui": "github:tomdionysus/tir-admin-ui#0.1.8"
```

To move to another tag, name it to npm. After only an edit of `package.json`, `npm install` keeps the
commit in the lock file and does not say so (seen with npm 11.9.0 and Debian 13's):

```sh
npm install --save-exact github:tomdionysus/tir-admin-ui#0.1.8
```

Its source compiles as it is under Vite 7 and 8: no JSX setting is needed for it.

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
- A bearer stream's event has no length limit unless `BearerEvents`' fourth argument gives one; an
  event longer than that drops the stream.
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

Set the client's `onUnauthorised` as `BearerEvents` is given it:

```ts
api.onUnauthorised = (acr, maxAge) => host.reauthenticate(acr, maxAge);
```

`acr` and `maxAge` are there when the service refused the sign-on as too weak or too old (RFC
9470): a 401 with `WWW-Authenticate: Bearer error="insufficient_user_authentication",
acr_values="urn:lugh:acr:phr", max_age=300`. `acr` is the value of `acr_values` as sent, and `maxAge`
the seconds of `max_age`; either may come alone. For any other 401, or a header that cannot be read,
both are undefined. A standalone UI passes the same to `lughSignInUrl` as its fourth argument, and
`stepUp(header)` reads them from a header itself.

The embedded shell draws the sections and the status. The console's bar has the wordmark, the account
and the way out. It fills the height of what holds it.

The service is on another origin than the console, so it answers CORS for what the client sends and
reads: the headers `Authorization`, `Content-Type`, `If-Match`, `If-Held` and, where it takes creations with one, `Change-Id`, every method its API uses, and
`ETag` and `WWW-Authenticate` exposed.

An event has no length limit, as with the browser's own EventSource. `BearerEvents` takes the
longest event in characters as its fourth argument, for a plugin that wants a bound.

Without `ETag`, a versioned change is sent with an empty `If-Match`; without `WWW-Authenticate`, a step-up looks like any other 401.

## Roboto

The library carries Roboto: `tir-admin-ui/styles/fonts.css`, every weight, upright and italic. A
page imports it once at document level, the console's and a standalone page alike. A font face
declared in a shadow root is never used, so a plugin does not import it, and no service names a font
package of its own.

## What is outside

`src/adapters/browser.ts` has everything that touches the browser, for a root to hand over:
`browserFetch`, `browserTimer`, `cookieEvents`, `BearerEvents`, `webEntropy` (for `lughSignInUrl`) and `copyText`
(for `DetailPanel`'s `onCopy`). A test hands over its own.
