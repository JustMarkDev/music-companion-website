# Formal verification

These models use [tla-ts](https://tla-ts.com) to check the real code in `src/`. The pinned version is patched in `patches/`, and its CLI needs Node.js as well as Bun.

```sh
bun run formal
```

- `hotkeys.tla.ts`: shortcuts are written in a fixed order and show the right key labels on Windows and macOS.
- `songs.tla.ts`: the demo songs have valid line times, titles and translations in both languages.

In `hotkeys.tla.ts`, call the code under test from invariants, not actions: its regular expressions would otherwise multiply the states to check.

The hotkey model covers 13 representative keys. `src/i18n.ts` is covered by types, and `src/demo.ts` is not modeled.
