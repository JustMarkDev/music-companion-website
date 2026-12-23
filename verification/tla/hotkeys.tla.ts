import {
  acceleratorKeys,
  DEFAULT_HOTKEYS,
  keyboardEventToAccelerator,
  type Platform,
} from "../../src/hotkeys.ts";

type Code =
  | "KeyA"
  | "KeyL"
  | "Digit0"
  | "Digit1"
  | "Space"
  | "Enter"
  | "Escape"
  | "Tab"
  | "ArrowRight"
  | "ArrowLeft"
  | "ArrowUp"
  | "ArrowDown"
  | "F5";

type Shortcut = {
  ctrlKey: boolean;
  shiftKey: boolean;
  altKey: boolean;
  metaKey: boolean;
  code: Code;
};

let ctrlKey: boolean = false;
let shiftKey: boolean = false;
let altKey: boolean = false;
let metaKey: boolean = false;
let code: Code = "KeyA";

export const setCtrl = (value: boolean) => {
  ctrlKey = value;
};

export const setShift = (value: boolean) => {
  shiftKey = value;
};

export const setAlt = (value: boolean) => {
  altKey = value;
};

export const setMeta = (value: boolean) => {
  metaKey = value;
};

export const setCode = (value: Code) => {
  code = value;
};

const currentEvent = (): Shortcut => ({
  ctrlKey,
  shiftKey,
  altKey,
  metaKey,
  code,
});

const labelOf = (value: Code) => {
  if (value === "KeyA") return "A";
  if (value === "KeyL") return "L";
  if (value === "Digit0") return "0";
  if (value === "Digit1") return "1";
  if (value === "ArrowRight") return "→";
  if (value === "ArrowLeft") return "←";
  if (value === "ArrowUp") return "↑";
  if (value === "ArrowDown") return "↓";
  return value;
};

const modifierCount = () =>
  (ctrlKey ? 1 : 0) + (shiftKey ? 1 : 0) + (altKey ? 1 : 0) + (metaKey ? 1 : 0);

const expectedAccelerator = () => {
  const tokens: string[] = [];
  if (ctrlKey) tokens.push("Ctrl");
  if (shiftKey) tokens.push("Shift");
  if (altKey) tokens.push("Alt");
  if (metaKey) tokens.push("Super");
  tokens.push(code);
  return tokens.join("+");
};

const expectedWindowsKeys = () => {
  const keys: string[] = [];
  if (ctrlKey) keys.push("Ctrl");
  if (shiftKey) keys.push("Shift");
  if (altKey) keys.push("Alt");
  if (metaKey) keys.push("Win");
  keys.push(labelOf(code));
  return keys;
};

const expectedMacosKeys = () => {
  const keys: string[] = [];
  if (metaKey) keys.push("⌘");
  if (ctrlKey) keys.push("⌃");
  if (altKey) keys.push("⌥");
  if (shiftKey) keys.push("⇧");
  keys.push(labelOf(code));
  return keys;
};

const sameParts = (left: string[], right: string[]) => {
  if (left.length !== right.length) return false;
  for (let index = 0; index < left.length; index += 1) {
    if (left[index] !== right[index]) return false;
  }
  return true;
};

const distinctParts = (parts: string[]) => {
  for (let index = 0; index < parts.length; index += 1) {
    for (let other = index + 1; other < parts.length; other += 1) {
      if (parts[index] === parts[other]) return false;
    }
  }
  return true;
};

const distinct = (values: string[]) => {
  for (let index = 0; index < values.length; index += 1) {
    for (let other = index + 1; other < values.length; other += 1) {
      if (values[index] === values[other]) return false;
    }
  }
  return true;
};

export const acceleratorIsCanonical = () => {
  const accelerator = keyboardEventToAccelerator(currentEvent());
  const parts = accelerator.split("+");
  return (
    accelerator === expectedAccelerator() &&
    parts.length === modifierCount() + 1 &&
    parts[parts.length - 1] === code &&
    distinctParts(parts)
  );
};

export const windowsKeycaps = () => {
  const accelerator = keyboardEventToAccelerator(currentEvent());
  return sameParts(acceleratorKeys(accelerator, "windows"), expectedWindowsKeys());
};

export const macosKeycaps = () => {
  const accelerator = keyboardEventToAccelerator(currentEvent());
  return sameParts(acceleratorKeys(accelerator, "macos"), expectedMacosKeys());
};

export const keycapsNeverDropKey = () => {
  const accelerator = keyboardEventToAccelerator(currentEvent());
  const windows = acceleratorKeys(accelerator, "windows");
  const macos = acceleratorKeys(accelerator, "macos");
  return (
    windows.length === modifierCount() + 1 &&
    macos.length === modifierCount() + 1 &&
    windows[windows.length - 1] === labelOf(code) &&
    macos[macos.length - 1] === labelOf(code) &&
    distinctParts(windows) &&
    distinctParts(macos)
  );
};

const keycapsFor = (accelerator: string, expected: string[], platform: Platform) =>
  sameParts(acceleratorKeys(accelerator, platform), expected);

export const defaultHotkeys = () =>
  distinct([
    DEFAULT_HOTKEYS.windows.pinned,
    DEFAULT_HOTKEYS.windows.playPause,
    DEFAULT_HOTKEYS.windows.next,
    DEFAULT_HOTKEYS.windows.previous,
  ]) &&
  distinct([
    DEFAULT_HOTKEYS.macos.pinned,
    DEFAULT_HOTKEYS.macos.playPause,
    DEFAULT_HOTKEYS.macos.next,
    DEFAULT_HOTKEYS.macos.previous,
  ]) &&
  DEFAULT_HOTKEYS.windows.pinned === "Ctrl+Shift+KeyL" &&
  DEFAULT_HOTKEYS.windows.playPause === "Ctrl+Shift+Space" &&
  DEFAULT_HOTKEYS.windows.next === "Ctrl+ArrowRight" &&
  DEFAULT_HOTKEYS.windows.previous === "Ctrl+ArrowLeft" &&
  DEFAULT_HOTKEYS.macos.pinned === "Shift+Super+KeyL" &&
  DEFAULT_HOTKEYS.macos.playPause === "Shift+Super+Space" &&
  DEFAULT_HOTKEYS.macos.next === "Ctrl+Super+ArrowRight" &&
  DEFAULT_HOTKEYS.macos.previous === "Ctrl+Super+ArrowLeft" &&
  keycapsFor(DEFAULT_HOTKEYS.windows.pinned, ["Ctrl", "Shift", "L"], "windows") &&
  keycapsFor(DEFAULT_HOTKEYS.windows.playPause, ["Ctrl", "Shift", "Space"], "windows") &&
  keycapsFor(DEFAULT_HOTKEYS.windows.next, ["Ctrl", "→"], "windows") &&
  keycapsFor(DEFAULT_HOTKEYS.windows.previous, ["Ctrl", "←"], "windows") &&
  keycapsFor(DEFAULT_HOTKEYS.macos.pinned, ["⌘", "⇧", "L"], "macos") &&
  keycapsFor(DEFAULT_HOTKEYS.macos.playPause, ["⌘", "⇧", "Space"], "macos") &&
  keycapsFor(DEFAULT_HOTKEYS.macos.next, ["⌘", "⌃", "→"], "macos") &&
  keycapsFor(DEFAULT_HOTKEYS.macos.previous, ["⌘", "⌃", "←"], "macos");
