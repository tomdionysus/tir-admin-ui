# Using the library

The screens are the same in both modes. Only the root differs: it makes the client and the event
source, and hands them down.

| | Standalone | Plugin |
| --- | --- | --- |
| Requests | `new Api(browserFetch)` | `new Api(browserFetch, host.apiBase, () => host.accessToken())` |
| Signed by | session cookie and CSRF token | bearer token |
| Events | `cookieEvents` | `new BearerEvents(() => host.accessToken())` |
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

## The plugin

The types are in `tir-admin-ui/contract`, which needs no React. `mount` adopts the styles in the
shadow root it is given:

```ts
const sheet = new CSSStyleSheet();
sheet.replaceSync(styles);
root.adoptedStyleSheets = [sheet];
```

Set the client's `onUnauthorised` to call `host.reauthenticate()`.

The embedded shell draws the sections and the status. The console's bar has the wordmark, the account
and the way out. It fills the height of what holds it.

## Roboto

The library names Roboto and does not carry it. A standalone page declares it, for example with
`@fontsource-variable/roboto`. In the console the console's page does.

## What is outside

`src/adapters/browser.ts` has everything that touches the browser, for a root to hand over:
`browserFetch`, `cookieEvents`, `BearerEvents`, `webEntropy` (for `lughSignInUrl`) and `copyText`
(for `DetailPanel`'s `onCopy`). A test hands over its own.
