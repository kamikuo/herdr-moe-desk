// Coworkers: shared character sprites & 16 hair colours from moe-office.
import { div, image, svg } from "gpui-kit";
import { CHAR as jirai } from "./chars/jirai/char.js";
import { CHAR as intern } from "./chars/intern/char.js";
import { CHAR as designerCute } from "./chars/designer-cute/char.js";
import { CHAR as engineerHoodie } from "./chars/engineer-hoodie/char.js";
import { CHAR as wavyBlouse } from "./chars/wavy-blouse/char.js";
import { CHAR as twintailBlazer } from "./chars/twintail-blazer/char.js";
import { CHAR as bobJacket } from "./chars/bob-jacket/char.js";

const CAST = {
  jirai, intern, "designer-cute": designerCute, "engineer-hoodie": engineerHoodie,
  "wavy-blouse": wavyBlouse, "twintail-blazer": twintailBlazer, "bob-jacket": bobJacket,
};
export const CHARACTERS = Object.keys(CAST);

export const PERSON = 16;
export const BOX = 30;
const STAND_U = 27;
const WALK_PACE = 0.6;

export const SWATCH = {
  pink: "#f6a6be", rose: "#f39aa9", coral: "#f6a68e", peach: "#f6bb92",
  honey: "#efcf82", lemon: "#e9de8c", lime: "#c4e090", mint: "#93dfbd",
  aqua: "#8dd6dc", sky: "#98c4f0", periwinkle: "#a8b0f2", lilac: "#c6a3ee",
  lavender: "#dcaeea", berry: "#d97ca2", cocoa: "#bb917c", silver: "#c8c5d6",
};
export const COLOURS = Object.keys(SWATCH);

export function hash(address) {
  let h = 2166136261;
  for (const ch of String(address ?? "")) h = Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0;
  return h;
}

// Share cast memory with moe-office so the same agent keeps the same girl & hair colour.
const CAST_KEY = "moe-office.cast";
const CAST_MAX = 400;
let cast = null;
let present = [];

export function setPresent(addresses) { present = addresses; }

function looks(address) {
  if (!cast) {
    try { cast = JSON.parse(localStorage.getItem(CAST_KEY)) || {}; } catch { cast = {}; }
  }
  const e = cast[address];
  if (typeof e === "string" && e in CAST) return { char: e };
  if (e && e.char in CAST) return e;
  const used = Object.fromEntries(CHARACTERS.map((n) => [n, 0]));
  for (const v of Object.values(cast)) { const n = typeof v === "string" ? v : v?.char; if (n in used) used[n]++; }
  const least = Math.min(...Object.values(used));
  const pick = CHARACTERS.filter((n) => used[n] === least);
  const char = pick[Math.floor(Math.random() * pick.length)];
  const settled = (o) => o !== address && cast[o];
  const twins = new Set(present.filter((o) => settled(o) && castOf(o) === char).map((o) => colourOf(o)));
  let colour = hash(address) % COLOURS.length;
  if (twins.has(COLOURS[colour])) {
    const free = COLOURS.map((_, i) => i).filter((i) => !twins.has(COLOURS[i]));
    if (free.length) colour = free[Math.floor(Math.random() * free.length)];
  }
  cast[address] = { char, colour };
  const keys = Object.keys(cast);
  for (const k of keys.slice(0, Math.max(0, keys.length - CAST_MAX))) delete cast[k];
  try { localStorage.setItem(CAST_KEY, JSON.stringify(cast)); } catch {}
  return cast[address];
}

export function castOf(address) {
  return looks(address).char;
}

function colourOf(address) {
  const c = looks(address).colour;
  return COLOURS[(c ?? hash(address)) % COLOURS.length];
}

export function outfitColour(address) {
  return SWATCH[colourOf(address)];
}

export function dollSprite(address, name, face, U, salt = 0, at = 8) {
  const who = castOf(address), CHAR = CAST[who];
  if (!CHAR.anim[name]) name = "idle";
  const a = name === "walk" ? { ...CHAR.anim.walk, ms: Math.round(CHAR.anim.walk.ms * WALK_PACE) } : CHAR.anim[name];
  const step = Math.floor((Date.now() + salt) / a.ms) % (a.pingpong && a.n > 1 ? 2 * a.n - 2 : a.n);
  const i = step < a.n ? step : 2 * a.n - 2 - step;
  const k = (STAND_U * U) / CHAR.stand;
  const ax = face < 0 ? (PERSON - at) * U : at * U;
  const cx = face < 0 ? a.w - a.cx : a.cx;
  const qU = Math.round(U * 4) / 4;
  if (!warm.has(`${who} ${qU}`)) warm.set(`${who} ${qU}`, 0);
  fastest = Math.min(fastest, a.ms);
  return frame(who, name, i, face, U, SWATCH[colourOf(address)])
    .left(ax - cx * k).top(BOX * U - a.feet * k);
}

let fastest = Infinity;
export function frameTick(most) {
  const next = Math.min(most, fastest);
  fastest = Infinity;
  return next;
}

function frame(who, name, i, face, U, colour) {
  const CHAR = CAST[who], a = CHAR.anim[name];
  const k = (STAND_U * U) / CHAR.stand;
  const W = a.w * k, H = a.h * k;
  const pw = (a.w + CHAR.pad) * k, ph = (a.h + CHAR.pad) * k;
  const rows = Math.ceil(a.n / a.cols);
  const f = `mods/moe-desk/chars/${who}/${name}${face < 0 ? "_l" : ""}`;
  const layer = (el) => el.absolute().left(-(i % a.cols) * pw).top(-Math.floor(i / a.cols) * ph).w(a.cols * pw).h(rows * ph);
  return div().absolute().w(W).h(H).overflow_hidden()
    .child(layer(image(`${f}.png`)))
    .child(layer(svg(`${f}_hair.svg`).text_color(colour)))
    .child(layer(image(`${f}_shade.png`)));
}

const warm = new Map();
const ALL = Object.fromEntries(CHARACTERS.map((who) => [who, Object.keys(CAST[who].anim).flatMap((name) => [[name, 0, 1], [name, 0, -1]])]));
const WARM_BATCH = 6;

export function warmup() {
  const out = [];
  for (const [key, done] of warm) {
    const [who, U] = key.split(" "), all = ALL[who];
    if (done >= all.length) continue;
    for (const [name, i, face] of all.slice(done, done + WARM_BATCH)) out.push(frame(who, name, i, face, +U, "#000000").left(0).top(0));
    warm.set(key, done + WARM_BATCH);
  }
  return out;
}
