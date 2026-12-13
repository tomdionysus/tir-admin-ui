# Moving from `@lugh/admin-ui`

The components, hooks and class names are those of `@lugh/admin-ui` 0.8.0. What differs is that
nothing reaches for the browser by itself: the UI's root hands it over.

| `@lugh/admin-ui` | `tir-admin-ui` |
| --- | --- |
| `styles/reset.css` and `styles/admin.css` | `styles/all.css`, which has both and the components' own |
| `new Api(base, fetch?)` | `new Api(fetch, timer, base?, bearer?, deadline?)`, with `browserFetch` and `browserTimer` |
| `ApiContext` has a client by default | give one, or `useApi` throws |
| `useEvents(..., { source })` | an `EventsContext` above, with `cookieEvents` |
| `<SignIn lugh={config} go={go}>` | `<SignIn onLugh={...}>`, which goes to `lughSignInUrl`'s answer |
| `lughSignInUrl(config, storage?)` | `lughSignInUrl(config, storage, webEntropy)` |
| `finishLughSignIn(search, storage?)` | `finishLughSignIn(search, storage)` |
| `challengeOf(verifier)` | `challengeOf(verifier, webEntropy)` |
| `DetailPanel` copies by itself | `onCopy={copyText}`, or there is no copy button |
| `Confirm` draws a `div` and hears a `keydown` of Escape anywhere | a native `dialog`: a test needs a real browser and a real key press |
| `AdminShell` shows the page's host | `host={window.location.host}`, or it shows none |
