# Tir Admin UI: active plan

## Resume here

0.1.0 is being released, locally: there is no remote, and nothing is pushed. The maintainer approved
the first commit, the four fixes before the tag, and going through to the tag (2026-12-10).

Next, in order:

1. Lir Development Cluster reads `LLMS.yaml`, by the standing order, before the tag.
2. Merge `develop` to `main` and tag 0.1.0.
3. Tell the Tir Admin session. The console then takes the contract and the styles from the tag, and
   its fixture service uses the components in the embedded shell. That is the first real use, and may
   find things to change here.

Tell the Tir Admin session before any change to the contract: the console depends on its shape.

The larger plan is the console's: `../tir-admin/TODO/ACTIVE.md`, with the design in its `docs/`.

## Decisions

- **Its name, its place and that it starts from a copy of Lugh's admin UI** (the maintainer,
  2026-12-10).
- **The tagline "The Administration Component Library", and Node 24** (the maintainer, 2026-12-10).
- Taken while building (the session, 2026-12-10; the maintainer may overrule them):
  - Nothing has the browser as a default argument, which breaks calls written for `@lugh/admin-ui`.
    Reason: the inversion-of-control rule; `docs/moving-from-lugh-admin-ui.md` lists each change.
  - `EventsContext` sits beside `ApiContext`. Reason: a screen must not know how its streams are
    signed, or it could not be the same screen in both modes.
  - The styles are one file. Reason: a component's own CSS import goes to the page, where a shadow
    root does not see it.

## Open

- Lugh's copy (`lugh/lugh/ui`) still exists and is what Lugh and its dependants use. Each moves when
  the maintainer says so to its session; until then a fix made there is not here.
- Not tried: whether a consumer that links the package by path gets two copies of React or React
  Router, and whether `resolve.dedupe` in its Vite answers that. The console's first use will show it;
  `docs/using.md` then says what is needed.
- The other projects' admin UIs have not been surveyed for common pieces. Only Lugh's has moved here.
- Louhi's and Mimir's event streams have not been checked against the 60 seconds of silence.
