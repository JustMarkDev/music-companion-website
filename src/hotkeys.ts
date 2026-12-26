export type Platform = "windows" | "macos";
export type OS = "windows" | "macos" | "linux";
export type HotkeyAction = "pinned" | "playPause" | "next" | "previous";

export const DEFAULT_HOTKEYS: Record<Platform, Record<HotkeyAction, string>> = {
  windows: {
    pinned: "Ctrl+Shift+KeyL",
    playPause: "Ctrl+Shift+Space",
    next: "Ctrl+ArrowRight",
    previous: "Ctrl+ArrowLeft",
  },
  macos: {
    pinned: "Shift+Super+KeyL",
    playPause: "Shift+Super+Space",
    next: "Ctrl+Super+ArrowRight",
    previous: "Ctrl+Super+ArrowLeft",
  },
};

export function detectOS(): OS {
  const { userAgent } = navigator;
  if (/android|iphone|ipad|ipod/i.test(userAgent)) return "windows";
  if (/mac os x|macintosh/i.test(userAgent)) return "macos";
  if (/linux|x11|cros/i.test(userAgent)) return "linux";
  return "windows";
}

type KeyboardShortcut = Pick<KeyboardEvent, "ctrlKey" | "shiftKey" | "altKey" | "metaKey" | "code">;

export function keyboardEventToAccelerator(event: KeyboardShortcut) {
  const parts: string[] = [];
  if (event.ctrlKey) parts.push("Ctrl");
  if (event.shiftKey) parts.push("Shift");
  if (event.altKey) parts.push("Alt");
  if (event.metaKey) parts.push("Super");
  parts.push(event.code);
  return parts.join("+");
}

const MACOS_SYMBOLS: Record<string, string> = { Ctrl: "⌃", Alt: "⌥", Shift: "⇧", Super: "⌘" };
const MACOS_MODIFIER_ORDER = ["Super", "Ctrl", "Alt", "Shift"];
const ARROWS: Record<string, string> = {
  ArrowRight: "→",
  ArrowLeft: "←",
  ArrowUp: "↑",
  ArrowDown: "↓",
};

export function acceleratorKeys(accelerator: string, platform: Platform) {
  const parts = accelerator
    .split("+")
    .map((part) => ARROWS[part] ?? part.replace(/^(Key|Digit)/, ""));
  if (platform !== "macos") return parts.map((part) => (part === "Super" ? "Win" : part));
  const modifiers = MACOS_MODIFIER_ORDER.filter((modifier) => parts.includes(modifier));
  const keys = parts.filter((part) => !(part in MACOS_SYMBOLS));
  return [...modifiers.map((modifier) => MACOS_SYMBOLS[modifier]), ...keys];
}
