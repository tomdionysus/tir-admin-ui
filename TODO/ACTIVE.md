# Tir Admin UI: active plan

## Resume here

This is the handoff from the Tir Admin session, which made the library, to the library's own agent,
which the maintainer is setting up (2026-12-10). From here the tree is that agent's.

The library exists and passes its checks (`TODO/COMPLETED.md`). Nothing is committed, on any branch,
and there is no remote.

Next, in order:

1. Read it through, and settle the first commit on `develop` with the maintainer. Asked by the Tir
   Admin session whether to commit, the maintainer answered that the library needs its own agent.
2. Tag 0.1.0, locally. Asked how the console should take the library, the maintainer chose "Tag 0.1.0
   now": merge to `main`, tag it, and the console pins the tag from the start.
3. Tell the Tir Admin session when the tag exists. The console then takes the contract and the styles
   from it, and its fixture service uses the components in the embedded shell. That is the first real
   use, and may find things to change here.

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
- `LLMS.yaml` comes with the first release, by the stack's standing order; it is
  not written, and 0.1.0 would be the first release.
