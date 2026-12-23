import { expect } from "vite-plus/test";
import { gen, property } from "@anomaly/tear/pbt";
import { propTest } from "@anomaly/tear/pbt/vitest";
import { acceleratorKeys, keyboardEventToAccelerator } from "./hotkeys";

const KEYS = [
  { code: "KeyL", label: "L" },
  { code: "Digit1", label: "1" },
  { code: "ArrowRight", label: "→" },
  { code: "Space", label: "Space" },
] as const;

const shortcut = gen.record({
  ctrlKey: gen.bool(),
  shiftKey: gen.bool(),
  altKey: gen.bool(),
  metaKey: gen.bool(),
  key: gen.constantFrom(0, 1, 2, 3),
});

propTest(
  "acceleratorKeys renders every modifier and key of a keyboard event",
  { maxRuns: 200 },
  property(shortcut, (input, cx) => {
    const key = KEYS[input.key];
    const event = {
      ctrlKey: input.ctrlKey,
      shiftKey: input.shiftKey,
      altKey: input.altKey,
      metaKey: input.metaKey,
      code: key.code,
    };
    const tokens: string[] = [];
    if (input.ctrlKey) tokens.push("Ctrl");
    if (input.shiftKey) tokens.push("Shift");
    if (input.altKey) tokens.push("Alt");
    if (input.metaKey) tokens.push("Super");
    tokens.push(key.code);
    const windows = tokens.slice(0, -1).map((token) => (token === "Super" ? "Win" : token));
    const macos: string[] = [];
    if (input.metaKey) macos.push("⌘");
    if (input.ctrlKey) macos.push("⌃");
    if (input.altKey) macos.push("⌥");
    if (input.shiftKey) macos.push("⇧");
    macos.push(key.label);
    const accelerator = keyboardEventToAccelerator(event);
    cx.collect(`${tokens.length - 1} modifiers`);
    expect(accelerator).toBe(tokens.join("+"));
    expect(acceleratorKeys(accelerator, "windows")).toEqual([...windows, key.label]);
    expect(acceleratorKeys(accelerator, "macos")).toEqual(macos);
  }),
);
