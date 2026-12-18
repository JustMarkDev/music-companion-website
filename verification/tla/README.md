# Formal verification with tla-ts

`bun run formal` transpiles the models in this folder to TLA+ and model-checks them with TLA-ts 0.0.22. The `tla@0.0.22` dependency is applied through `patches/tla@0.0.22.patch`, wired in `package.json` under `patchedDependencies`. The `tla` CLI runs on Node.js (Node 26 in CI, installed next to Bun), not on Bun itself.

## Models

### `hotkeys.tla.ts`

Imports the real `keyboardEventToAccelerator`, `acceleratorKeys` and `DEFAULT_HOTKEYS` from `src/hotkeys.ts`.

- **State:** the four modifier flags (`ctrlKey`, `shiftKey`, `altKey`, `metaKey`) and the pressed `code`. Each flag and the code has its own setter action, so every combination is reachable without a cross-product transition for every key.
- **Bounds:** all 16 modifier combinations crossed with 13 representative `KeyboardEvent.code` values (`KeyA`, `KeyL`, `Digit0`, `Digit1`, `Space`, `Enter`, `Escape`, `Tab`, `F5` and the four arrow keys): 208 distinct states.
- **Invariants:**
  - `acceleratorIsCanonical`: the accelerator lists modifiers in `Ctrl`, `Shift`, `Alt`, `Super` order, ends with the code and has no duplicate token.
  - `windowsKeycaps`: Windows labels are `Ctrl`, `Shift`, `Alt`, `Win`, then the stripped key label (`KeyX` becomes `X`, `DigitN` becomes `N`, arrows become their symbols).
  - `macosKeycaps`: macOS labels put symbols in `⌘`, `⌃`, `⌥`, `⇧` order before the same key label.
  - `keycapsNeverDropKey`: both platforms return one label per active modifier plus the key, the key is last and no label repeats.
  - `defaultHotkeys`: the defaults for all four actions on both platforms are distinct, use canonical accelerator strings and render to the expected keycaps.

The calls to the code under test live in invariants rather than actions. Under TLA-ts the JavaScript heap carries RegExp match statics (`RegExp.input`, `lastMatch`, `leftContext`, `rightContext`), and `acceleratorKeys` runs `replace` with a regex. Calling it from actions multiplies distinct states by those statics without adding reachable behavior; invariant calls are checked as side-effect-free calls, so only the modifier and code state remains.

### `songs.tla.ts`

Imports the real `playlist` from `src/songs.ts`.

- **State:** the page language (`en` or `it`), changed by `selectLang`: 2 distinct states.
- **Invariants:**
  - `playlistShape`: four tracks, each with a non-empty title, artist and lines; the expected line counts; line times strictly increasing, inside `[0, duration)` and with non-empty text.
  - `playlistTitles`: track titles are distinct; titles, artists and first-line text are keyed correctly by language.
  - `playlistWordTiming`: only the own-language, romanized and translated tracks are word-timed; every romanized line has a non-empty romanization and every translated line has a non-empty translation.
  - `playlistTranslation`: the first and last translated lines match the selected language.

## Not modeled

- `src/i18n.ts`: the Italian dictionary is typed as `typeof en`, so missing or extra keys are already a type error, and the only runtime logic picks a dictionary from a host time zone lookup. There is no finite pure function left to check beyond compilation.
- `src/demo.ts`: DOM, timer and animation driven; skipped.

## Result

`bun run formal` passes:

- `hotkeys.tla.ts`: 4,369 states generated, 208 distinct states found, 0 left on the queue, no error.
- `songs.tla.ts`: 5 states generated, 2 distinct states found, 0 left on the queue, no error.

No production bug was found, so this branch adds no source fix and no regression test. The models were checked against deliberate mutations of the real code: swapping `ArrowRight` or `ArrowUp` symbols, dropping `Digit` from the stripping regex, and moving a song line past its track duration each fail with exit code 12 and the expected invariant.

## Limits

- Hotkeys are checked on the 13 listed codes, not every `KeyboardEvent.code`. Other keys take the same path: no `Key`/`Digit` prefix and no arrow table entry.
- Identifier-like key names such as `constructor` or `toString` are not real `KeyboardEvent.code` values and are not modeled. `part in MACOS_SYMBOLS` and `ARROWS[part]` would hit `Object.prototype` for those.
- The song model checks the current four-track playlist data and its structure, not rendering or playback.
