# Contributing

Work on `develop`; `main` changes only by merging. Releases are tagged `x.y.z`.

No release is tagged, a patch included, until `LLMS.yaml` has been read whole against what is being
released, corrected, cut to what it needs, and validated. It names another project only if that
project's repository is public.

Before a change is offered, `npm run check` passes: types, the source rules, and the browser tests.
The types are checked twice: once as written, and once for the library's source alone with
`noUncheckedIndexedAccess`, since consumers compile the source with stricter settings than ours.

## The rules

- **Inversion of control, by plain code.** A component, hook or class is given what it uses. Only
  `src/adapters/` touches the browser, and only a UI's own root uses the adapters. A test checks it.
- **One set of screens, two homes.** Whatever is added works standalone and in a shadow root, and is
  tested in both where they could differ.
- **It knows no service.** What only one service needs stays in that service.
- **The contract is small on purpose.** A change an older plugin could not live with raises its number.
- **No run-time dependency** beyond React and React Router. Prefer writing a little by hand.
- **Tests come with the code.** Time is injected and stepped, never slept. A test
  runs once: a race is shown by a test that forces it, red without the fix and green with it, and never
  by running one many times.
- **Documents state what is so now.** Plans go in `TODO/ACTIVE.md`, finished work in
  `TODO/COMPLETED.md`.

Tabs, double quotes, and the licence header on every source file. No emoji anywhere.
