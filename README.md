# Tir Admin UI

The component library of the Tir stack's admin interfaces: the styles, the layout, the API client
and hooks, and the contract between a service's admin screens and the Tir Admin console.

A service's admin UI uses it twice over, from one set of screens: standalone, at the service's own
address, and as a plugin in the console.

What it promises: a plugin built on it can show and do everything its service's admin API offers,
at the scale the service works at. Nothing in the library is a reason for a screen to offer less;
its only bounds are protective ones, each configurable and set where no legitimate use meets it.

It is source, TypeScript and CSS, compiled by the Vite of the project that uses it. It brings no
run-time dependency of its own; `react`, `react-dom` and `react-router` are the project's.

## Using it

How to wire it in both modes: [docs/using.md](docs/using.md). What it has:
[docs/components.md](docs/components.md). For a UI that uses `@lugh/admin-ui`:
[docs/moving-from-lugh-admin-ui.md](docs/moving-from-lugh-admin-ui.md).

## Working on it

Node 24.

```
npm ci
npm run check      # types, the source rules, and the tests in a real browser
```

The tests need Playwright's Chromium once: `npx playwright install chromium`.

## Project map

[`LLMS.yaml`](LLMS.yaml) describes this project for people and for AI agents:
what it is, how to integrate with it, the standards it follows and where the
documentation is.

## Licence

GPLv3. See [LICENSE](LICENSE).
