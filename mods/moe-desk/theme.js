// Scene themes, art helpers and shared office timing constants for Moe Desk.
import { div, image } from "gpui-kit";
import { shared, setShared, run, layout, checking, theme as herdrTheme } from "herdr";

export const SCENE_KEY = "moe-desk.scene";
export const LANG_KEY = "moe-desk.lang";
export const WATER_KEY = "moe-desk.water";
export const DEBUG_KEY = "moe-desk.debug";

export const IDLE_TO_LOUNGE = 5 * 60 * 1000; // after 5 min idle, she heads to the breakroom
export const ALARM_AFTER = 5 * 60 * 1000;    // after 5 min blocked, she cries for help
export const WATER_EVERY = 60;
export const WATER_FOR = 3;

export const STATUS = {
  working: "#7fb6ff",
  blocked: "#ff7a92",
  done: "#79c9ad",
  idle: "#cbb8f0",
};

export const MARK = {
  ansi6: "#22a99a", ansi3: "#e3814f", ansi4: "#5b8def",
  ansi5: "#8b7cf6", ansi2: "#3fae6a", ansi1: "#d9649a",
};

export const SCENES = {
  pastel: {
    wall: "#fdf0f3", wain: "#d9f2ea", wainStripe: "#c6eadd", rail: "#fffaf3",
    floor: "#f2d2ad", base: "#e9c39b", ink: "#7a6178",
    text: "#5c455e", muted: "#7a6178", dim: "#9c859a", hover: "#f5dce5",
    chin: "#7a6885", chinFocus: "#5a455c", chinText: "#fffaf3", chinMuted: "#dfd3e6",
    deskTop: "#fffaf3", deskFront: "#e6dcfa", deskTrim: "#cbb8f0",
    card: "#fffaf3", cardBorder: "#e2d4f4", accent: "#f28daa",
    noteBg: "#fff6cc", noteBorder: "#dfb185", noteText: "#7a6178",
    lace: false, night: 1,
  },
  jirai: {
    wall: "#fff0f5", wain: "#f9d3df", wainStripe: "#f4c2d1", rail: "#2a1f29",
    floor: "#fbe1ea", base: "#2a1f29", ink: "#3b2433",
    text: "#3b2433", muted: "#5e3d52", dim: "#8c657c", hover: "#f7d0de",
    chin: "#4a3846", chinFocus: "#3b2433", chinText: "#fff7fa", chinMuted: "#e0b8c8",
    deskTop: "#fff7fa", deskFront: "#3a2d38", deskTrim: "#f06b97",
    card: "#fff7fa", cardBorder: "#f0b4c8", accent: "#f06b97",
    noteBg: "#ffe3ec", noteBorder: "#f06b97", noteText: "#3b2433",
    lace: true, night: 1,
  },
  gothic: {
    wall: "#241b2d", wain: "#1b1422", wainStripe: "#251c2e", rail: "#56406a",
    floor: "#2c2236", base: "#120b16", ink: "#160e1a",
    text: "#ece4f2", muted: "#c7b9d6", dim: "#9a89ad", hover: "#3e304d",
    chin: "#3b2c4a", chinFocus: "#2c2036", chinText: "#ece4f2", chinMuted: "#b6a6c9",
    deskTop: "#56406a", deskFront: "#382947", deskTrim: "#8c3d5e",
    card: "#2e233b", cardBorder: "#56406a", accent: "#c4506f",
    noteBg: "#3d2c4f", noteBorder: "#8c3d5e", noteText: "#ece4f2",
    lace: true, night: 0.45,
  },
};

export const SCENE_NAMES = Object.keys(SCENES);

export const ART = {
  desk: { src: "desk.svg", w: 32, h: 14 },
  lamp: { src: "lamp.svg", w: 5, h: 9 },
  chair: { src: "chair.svg", w: 12, h: 20 },
  couch: { src: "couch.svg", w: 36, h: 17 },
  cooler: { src: "cooler.svg", w: 11, h: 25 },
  counter: { src: "counter.svg", w: 36, h: 21 },
  cake: { src: "cake.svg", w: 10, h: 5 },
  cakeCarry: { src: "cake_carry.svg", w: 9, h: 3 },
  box: { src: "box.svg", w: 7, h: 6 },
  bookshelf: { src: "bookshelf.svg", w: 14, h: 26 },
  plant: { src: "plant.svg", w: 10, h: 20 },
  door: { src: "door.svg", w: 17, h: 29 },
  doorOpen: { src: "door_open.svg", w: 17, h: 29 },
  window: { src: "window.svg", w: 30, h: 26 },
  bunting: { src: "bunting.svg", w: 24, h: 5 },
  wallpaper: { src: "wallpaper.svg", w: 16, h: 16 },
  floor: { src: "floor.svg", w: 32, h: 8 },
  rug: { src: "rug.svg", w: 40, h: 5 },
  catSit: { src: "cat_sit.svg", w: 14, h: 11 },
  catSleep: { src: "cat_sleep.svg", w: 14, h: 11 },
  catWalk0: { src: "cat_walk_0.svg", w: 14, h: 11 },
  catWalk1: { src: "cat_walk_1.svg", w: 14, h: 11 },
  stool: { src: "stool.svg", w: 9, h: 7 },
  laptop: { src: "laptop.svg", w: 6, h: 4 },
  lace: { src: "lace.svg", w: 8, h: 2 },
  "set_jirai": { src: "set_jirai.svg", w: 8, h: 10 },
  "set_intern": { src: "set_intern.svg", w: 8, h: 10 },
  "set_designer-cute": { src: "set_designer-cute.svg", w: 8, h: 10 },
  "set_engineer-hoodie": { src: "set_engineer-hoodie.svg", w: 8, h: 10 },
  "set_wavy-blouse": { src: "set_wavy-blouse.svg", w: 8, h: 10 },
  "set_twintail-blazer": { src: "set_twintail-blazer.svg", w: 8, h: 10 },
  "set_bob-jacket": { src: "set_bob-jacket.svg", w: 8, h: 10 },
};

function isDarkHex(hex) {
  if (!hex || hex.length < 7) return false;
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return 0.299 * r + 0.587 * g + 0.114 * b < 128;
}

export function mixHex(a, b, f) {
  const pa = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  const [ar, ag, ab] = pa(a);
  const [br, bg, bb] = pa(b);
  const hex = (n) => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, "0");
  return `#${hex(ar + (br - ar) * f)}${hex(ag + (bg - ag) * f)}${hex(ab + (bb - ab) * f)}`;
}

function rgbToHsl(r, g, b) {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  let h = 0, s = 0, l = (max + min) / 2;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    if (max === r) h = (g - b) / d + (g < b ? 6 : 0);
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h /= 6;
  }
  return [h, s, l];
}

function hslToRgb(h, s, l) {
  const f = (n) => {
    const k = (n + h * 12) % 12;
    const a = s * Math.min(l, 1 - l);
    return Math.max(0, Math.min(255, Math.round((l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1))) * 255)));
  };
  return [f(0), f(8), f(4)];
}

function rgbToHex(r, g, b) {
  const h = (n) => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, "0");
  return `#${h(r)}${h(g)}${h(b)}`;
}

function relLum(r, g, b) {
  const lin = (c) => { c /= 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}

// Find the lightness that hits an exact WCAG relative luminance target so every hue
// (peach, lavender, mint, sky, lemon...) stays vibrant while guaranteeing crisp white text.
function tuneForWhiteText(h, sat, targetY) {
  let lo = 0.16, hi = 0.62;
  for (let i = 0; i < 9; i++) {
    const mid = (lo + hi) / 2;
    const [r, g, b] = hslToRgb(h, sat, mid);
    if (relLum(r, g, b) < targetY) lo = mid;
    else hi = mid;
  }
  const [r, g, b] = hslToRgb(h, sat, (lo + hi) / 2);
  return rgbToHex(r, g, b);
}

// Per-person monitor bezel & stand palette derived from her signature swatch colour.
// Deep jewel-tone version of each girl's swatch with crisp white text for every hue;
// plain non-agent shells stay in the neutral dark scene bezel.
export function monitorPalette(sc, swatchHex, focused, highlighted = false) {
  if (!swatchHex) {
    return {
      bg: highlighted ? mixHex(sc.chinFocus, sc.accent, 0.28) : (focused ? sc.chinFocus : sc.chin),
      accent: "#00000038",
      stripe: highlighted || focused ? "#ffffff33" : "#ffffff1c",
      text: sc.chinText,
      muted: sc.chinMuted,
      hoverBg: "#ffffff22",
      hoverText: "#ffffff",
      isLight: false,
      tint: null,
    };
  }
  const r = parseInt(swatchHex.slice(1, 3), 16);
  const g = parseInt(swatchHex.slice(3, 5), 16);
  const b = parseInt(swatchHex.slice(5, 7), 16);
  const [h, s] = rgbToHsl(r, g, b);
  const sat = Math.min(0.36, Math.max(0.20, s * (focused || highlighted ? 0.48 : 0.38)));
  const targetY = highlighted ? 0.17 : (focused ? 0.135 : 0.105);
  return {
    bg: tuneForWhiteText(h, sat, targetY),
    accent: "#0000002c",
    stripe: focused || highlighted ? `${swatchHex}70` : `${swatchHex}48`,
    text: "#ffffff",
    muted: "#ffffffd4",
    hoverBg: "#ffffff24",
    hoverText: "#ffffff",
    isLight: false,
    tint: swatchHex,
  };
}

export function getSceneName() {
  const saved = shared(SCENE_KEY);
  if (typeof saved === "string" && saved in SCENES) return saved;
  return isDarkHex(herdrTheme().background) ? "gothic" : "pastel";
}

export function getScene() {
  return SCENES[getSceneName()];
}

export function setSceneName(name) {
  if (!(name in SCENES)) return;
  setShared(SCENE_KEY, name);
  const cur = layout();
  if (cur && typeof cur === "object") {
    run("layout.set", { layout: { ...cur, theme: `moe-${name}` } });
  } else {
    run("app.theme", { name: `moe-${name}` });
  }
}

let lastSyncedTheme = null;
export function syncSceneTheme() {
  if (checking()) return;
  const saved = shared(SCENE_KEY);
  if (typeof saved !== "string" || !(saved in SCENES)) return;
  const expected = `moe-${saved}`;
  const cur = layout();
  if (!cur || typeof cur !== "object" || cur.theme === expected) {
    lastSyncedTheme = expected;
    return;
  }
  if (lastSyncedTheme === expected && cur.theme !== "moe-pastel") return;
  lastSyncedTheme = expected;
  run("layout.set", { layout: { ...cur, theme: expected } });
}

export function art(id, x, bottom, U, flip = false) {
  const a = ART[id];
  const dir = `mods/moe-desk/scene/${getSceneName()}/`;
  const src = dir + (flip ? a.src.replace(/(\.\w+)$/, "_l$1") : a.src);
  return image(src).absolute().left(x).top(bottom - a.h * U).w(a.w * U).h(a.h * U);
}

export const artW = (id, U) => ART[id].w * U;
export const artH = (id, U) => ART[id].h * U;

export function sky(hour) {
  if (hour < 5 || hour >= 21) return { top: "#3b3f7a", bottom: "#6a6aa8", stars: true };
  if (hour < 7) return { top: "#bcd7f5", bottom: "#ffd0b0" };
  if (hour < 17) return { top: "#a9d8ff", bottom: "#e1f2ff" };
  if (hour < 19) return { top: "#ffd6a8", bottom: "#ffb3a0" };
  return { top: "#7a6fb0", bottom: "#ff9fa8" };
}

export const lightsDown = (hour) => hour >= 20 || hour < 6;

export function getDebug() {
  const d = shared(DEBUG_KEY);
  return d && typeof d === "object" ? d : {};
}

export function patchDebug(patch) {
  setShared(DEBUG_KEY, { ...getDebug(), ...patch });
}

export function currentHour() {
  const d = getDebug();
  return typeof d.hour === "number" ? d.hour : new Date().getHours();
}

export function isWaterTime(now) {
  const d = getDebug();
  let drank = 0;
  try { drank = Number(localStorage.getItem(WATER_KEY)) || 0; } catch {}
  const dt = new Date(now);
  const hourly = dt.getMinutes() % WATER_EVERY < WATER_FOR && drank < now - dt.getMinutes() * 60000 - dt.getSeconds() * 1000;
  const forced = typeof d.water === "number" && now - d.water < WATER_FOR * 60000 && drank < d.water;
  return hourly || forced;
}

export function markDrank() {
  try { localStorage.setItem(WATER_KEY, String(Date.now())); } catch {}
}

export const remote = (addr) => typeof addr === "string" && addr.includes("/");
export const machineOf = (addr) => (remote(addr) ? addr.split("/")[0] : null);
export const descendants = (all, addr) =>
  all.filter((k) => k.parent === addr && k.state === "live").flatMap((k) => [k, ...descendants(all, k.address)]);

export function spaceColor(id) {
  const c = (shared("space.colors") ?? {})[id] ?? "ansi6";
  return c.startsWith("#") ? c : MARK[c] ?? "#22a99a";
}

export function bubble(color, ink) {
  return div().px(6).h(17).flex().items_center().rounded(8)
    .bg("#fffaf3").border_1().border_color(ink).text_size(10).font_bold().text_color(color).whitespace_nowrap();
}
