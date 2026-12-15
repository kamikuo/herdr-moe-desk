// Office Floor Strip (role: "floor"): sits OUTSIDE and directly underneath the giant monitor(s).
// Each pane gets an original-size moe-office desk with the monitor stand resting directly on
// the tabletop. Coworkers walk in from the left (breakroom side) when hired or returning from
// break, walk left when heading to the breakroom, carry a moving box out when closed, and
// graduating interns bow and walk out when finished.
import { div } from "gpui-kit";
import { Popup } from "gpui-base";
import { panes, agents, terminals, spaces, run, settings, layoutOptions, shared, setShared, checking } from "herdr";
import { dollSprite, warmup, frameTick, hash, castOf, outfitColour, setPresent, BOX, PERSON } from "./doll.js";
import { getScene, monitorPalette, art, ART, STATUS, IDLE_TO_LOUNGE, ALARM_AFTER, getDebug, currentHour, lightsDown, descendants, bubble } from "./theme.js";
import { t } from "./i18n.js";

const TICK = 110;
const WALK_SPEED = 0.075; // scene units per ms (matches doll.js WALK_PACE so feet never slide)
const GRAD_BOW = 2200;
const SLOT = 38;
const rotate = (list, n) => list.map((_, i) => list[(i + n) % list.length]);

// Reconstruct each pane's horizontal span [x, x + w] and vertical stack tier (0 = bottom row,
// 1+ = upper monitor sitting above other panes) from the ordered leaf widths measured by chin.js.
function solveSplitLayout(outerW, availW, gap) {
  const n = outerW.length;
  if (n === 0) return null;
  if (n === 1) return [{ x: 0, w: availW, tier: 0 }];
  if (n > 12) return null;

  const memo = new Map();
  const solveAny = (l, r) => {
    const key = `${l}:${r}`;
    if (memo.has(key)) return memo.get(key);
    if (r - l === 1) {
      const res = [{ w: outerW[l], node: { kind: "leaf", i: l, w: outerW[l] } }];
      memo.set(key, res);
      return res;
    }
    const buckets = new Map();
    const put = (cand) => {
      const bk = Math.round(cand.w / 4);
      if (!buckets.has(bk) && buckets.size < 16) buckets.set(bk, cand);
    };
    for (let m = l + 1; m < r; m++) {
      const ls = solveAny(l, m);
      const rs = solveAny(m, r);
      for (const L of ls) {
        for (const R of rs) {
          // Horizontal split: side-by-side widths add with paneGap between them.
          const hw = L.w + gap + R.w;
          if (hw <= availW + 48) put({ w: hw, node: { kind: "H", left: L.node, right: R.node, w: hw } });
          // Vertical split: stacked top/bottom panes share the same horizontal width.
          if (Math.abs(L.w - R.w) <= 18) {
            const vw = (L.w + R.w) / 2;
            put({ w: vw, node: { kind: "V", top: L.node, bot: R.node, w: vw } });
          }
        }
      }
    }
    const res = [...buckets.values()];
    memo.set(key, res);
    return res;
  };

  const roots = solveAny(0, n);
  let best = null;
  let bestErr = Infinity;
  for (const c of roots) {
    const err = Math.abs(c.w - availW);
    if (err < bestErr) { bestErr = err; best = c; }
  }
  if (!best || bestErr > 48) return null;

  const depth = (node) => node.kind === "leaf" ? 1
    : node.kind === "H" ? Math.max(depth(node.left), depth(node.right))
    : depth(node.top) + depth(node.bot);

  const scale = best.w > 0 ? availW / best.w : 1;
  const geom = new Array(n);
  const walk = (node, x, tier) => {
    if (node.kind === "leaf") {
      geom[node.i] = { x: x * scale, w: node.w * scale, tier };
    } else if (node.kind === "H") {
      walk(node.left, x, tier);
      walk(node.right, x + node.left.w + gap, tier);
    } else {
      const botD = depth(node.bot);
      walk(node.bot, x, tier);
      walk(node.top, x, tier + botD);
    }
  };
  walk(best.node, 0, 0);
  return geom;
}

export class FloorStrip {
  init(_props, cx) {
    this.size = { width: 1100, height: 92 };
    this.hovered = null;
    this.catAwakeUntil = 0;
    this.idleSince = {};
    this.blockedSince = {};
    this.seen = {};
    this.at = {}; // key -> { spot, x, y, fromX, fromY, until, dur, face }
    this.leavers = {}; // address -> { x, y }
    this.kids = {}; // intern address -> { x, y, p, tab }
    this.grads = {}; // intern address -> { x, y, p, start }
    this.lastTab = null;
    this.lastStandsJson = "";
    this.started = false;
    this.ticking = false;
    cx.timer.every(15000, (cx) => cx.notify());
  }

  walk(key, spot, x, y, U, cx, start = null) {
    const now = Date.now();
    const at = this.at[key] ?? (start ? { ...start, spot: null } : null);
    if (!at) return (this.at[key] = { spot, x, y, fromX: x, fromY: y, until: 0, dur: 1, face: 1 });
    if (at.spot === spot && Math.abs(at.x - x) < 2 && Math.abs(at.y - y) < 2) return at;
    // If already mid-walk, start smoothly from the interpolated current position.
    let curX = at.x, curY = at.y;
    if (now < at.until && at.dur > 0) {
      const f = Math.max(0, Math.min(1, 1 - (at.until - now) / at.dur));
      curX = at.fromX + (at.x - at.fromX) * f;
      curY = (at.fromY ?? at.y) + (at.y - (at.fromY ?? at.y)) * f;
    }
    const dur = Math.max(380, Math.hypot(x - curX, y - curY) / (WALK_SPEED * U));
    const face = Math.sign(x - curX) || at.face || 1;
    this.at[key] = { spot, x, y, fromX: curX, fromY: curY, until: now + dur, dur, face };
    cx.timer.after(dur + 35, (cx) => cx.notify());
    return this.at[key];
  }

  carrier(addr, face, U, thing) {
    const a = ART[thing];
    const x = face < 0 ? (PERSON / 2 - 4 - a.w / 2) * U : (PERSON / 2 + 4 - a.w / 2) * U;
    return div().absolute().size_full().children([
      dollSprite(addr, "walk", face, U, hash(addr)),
      art(thing, x, (BOX - 11) * U, U),
    ]);
  }

  track(paneList, agentByPane, allAgents, now, U, floorY, cx) {
    const changed = {};
    for (const s of spaces()) for (const tb of s.tabs ?? []) changed[tb.id] = tb.changed_at;
    const allLiveAgents = new Set(allAgents.map((a) => a.address));

    // Detect agents that actually closed (not merely hidden by switching tabs) -> leave with box!
    for (const [k, pos] of Object.entries(this.at)) {
      if (k.startsWith("leave:") || k.startsWith("grad:")) continue;
      if (allLiveAgents.has(k)) continue;
      if (this.started && pos.spot === "desk") {
        this.leavers[k] = true;
        this.walk(`leave:${k}`, "exit", -PERSON * U - 12, floorY, U, cx, { x: pos.x, y: pos.y });
      }
      delete this.at[k];
      delete this.idleSince[k];
      delete this.blockedSince[k];
      delete this.seen[k];
    }

    for (const p of paneList) {
      const a = agentByPane.get(p.pane);
      const st = a?.status ?? p.status ?? null;
      const key = a?.address ?? p.pane;
      if (!st) {
        delete this.idleSince[key];
        delete this.blockedSince[key];
        delete this.seen[key];
        continue;
      }
      const was = this.seen[key];
      if (st !== "idle") delete this.idleSince[key];
      else this.idleSince[key] ??= changed[p.tab] ?? now;
      if (st !== "blocked") delete this.blockedSince[key];
      else this.blockedSince[key] ??= (was === "blocked" || !was) ? (changed[p.tab] ?? now) : now;
      this.seen[key] = st;
    }
  }

  render(cx) {
    const sc = getScene();
    const allSpaces = spaces();
    const activeSpace = allSpaces.find((s) => s.active) ?? allSpaces[0];
    const activeTab = (activeSpace?.tabs ?? []).find((tb) => tb.active) ?? activeSpace?.tabs?.[0];
    const allPanes = panes();
    const allAgents = agents();
    const allTerms = terminals();
    setPresent(allAgents.map((a) => a.address));

    const tabId = activeTab?.id ?? null;
    const tabSwitched = this.lastTab !== null && this.lastTab !== tabId;
    this.lastTab = tabId;
    if (tabSwitched) {
      // Snap desks cleanly on tab switch instead of walking across from another tab's coordinates.
      for (const k of Object.keys(this.at)) {
        if (!k.startsWith("leave:") && !k.startsWith("grad:")) delete this.at[k];
      }
    }

    const tabPanes = activeTab ? allPanes.filter((p) => p.tab === activeTab.id) : [];
    const zoomedPane = tabPanes.find((p) => p.zoomed);
    const visiblePanes = zoomedPane ? [zoomedPane] : tabPanes;

    const agentByPane = new Map();
    for (const a of allAgents) agentByPane.set(a.pane, a);

    const W = Math.max(240, this.size.width);
    const H = Math.max(60, this.size.height);
    const bottomSpace = 4;
    const floorY = H - bottomSpace;
    const U = Math.max(2.0, Math.min(4.1, floorY / 21.5));
    const wallBottom = Math.max(4, floorY - 12 * U);
    const wain = Math.min(wallBottom, 7 * U);

    const now = Date.now();
    const dbg = getDebug();
    this.track(visiblePanes, agentByPane, allAgents, now, U, floorY, cx);

    // Each pane gets one original-size moe-office desk at the bottom-left of its monitor's
    // live span (measured by chin.js via shared widths so dragging pane dividers moves desks
    // in lockstep!), with the giant monitor's stand dropping from the bezel onto the desktop.
    const sidePad = 16;
    const paneGap = 14;
    const bezelX = 10;
    const deskTopY = floorY - 12.6 * U;
    const availW = W - sidePad * 2;
    const widths = shared("moe-desk.paneWidths") ?? {};
    const items = visiblePanes.map((p) => {
      const agent = agentByPane.get(p.pane) ?? null;
      const st = agent?.status ?? p.status ?? null;
      const key = agent?.address ?? p.pane;
      const alarmed = st === "blocked" && now - (this.blockedSince[key] ?? now) > ALARM_AFTER;
      const goneToLounge = st === "idle" && (dbg.forceLounge || now - (this.idleSince[key] ?? now) >= IDLE_TO_LOUNGE);
      return { p, agent, key, st, alarmed, goneToLounge };
    });

    const measured = items.map((it) => widths[it.p.pane]);
    const allMeasured = measured.length > 0 && measured.every((w) => typeof w === "number" && w > 20);
    const solved = allMeasured ? solveSplitLayout(measured.map((w) => w + bezelX), availW, paneGap) : null;
    const spanW = (availW + paneGap) / Math.max(1, items.length);
    const geom = solved ?? items.map((_, i) => ({ x: i * spanW, w: Math.max(80, spanW - paneGap), tier: 0 }));

    // Place desks cleanly inside their monitor's horizontal span [L, R].
    // Bottom-row panes (tier 0) claim the leftmost slot of their monitor; upper panes (tier 1+)
    // sit right beside them within the same span so their tall stands always stay underneath
    // their own monitor column.
    const deskW = SLOT * U;
    const placedX = new Array(items.length).fill(0);
    const placed = []; // { idx, x, L, R, tier }
    const order = items.map((_, i) => i).sort((a, b) => (geom[a].tier - geom[b].tier) || (geom[a].x - geom[b].x));

    for (const idx of order) {
      const g = geom[idx];
      const L = sidePad + g.x;
      const R = L + g.w;
      const lo = L + 4;
      const hi = Math.max(lo, R - deskW);
      let chosen = lo;

      if (g.tier === 0) {
        const prevRight = placed.reduce((m, p) => (p.x < L + deskW ? Math.max(m, p.x + deskW + 2 * U) : m), sidePad + 4);
        chosen = Math.min(Math.max(sidePad + 4, W - sidePad - deskW), Math.max(lo, prevRight));
      } else {
        // Look for the leftmost non-overlapping spot inside [lo, hi].
        const inSpan = placed.filter((p) => p.x + deskW > L - 2 && p.x < R + 2).sort((a, b) => a.x - b.x);
        let cand = lo;
        let found = false;
        for (const occ of inSpan) {
          if (cand + deskW <= occ.x - 2 * U) { found = true; break; }
          cand = Math.max(cand, occ.x + deskW + 2 * U);
        }
        if (found || cand <= hi) {
          chosen = Math.min(hi, cand);
        } else {
          // Column is narrower than (k * deskW): evenly spread all desks in this column across [lo, hi]
          // so every stand stays strictly beneath its own monitor.
          const group = [...inSpan.filter((p) => Math.abs(p.L - L) <= 16 && Math.abs(p.R - R) <= 16), { idx, x: 0, L, R, tier: g.tier }];
          const k = group.length;
          const step = k > 1 ? Math.max(22 * U, (hi - lo) / (k - 1)) : 0;
          group.forEach((m, mi) => {
            const nx = Math.min(hi, lo + mi * step);
            m.x = nx;
            placedX[m.idx] = nx;
          });
          chosen = placedX[idx];
        }
      }
      placedX[idx] = chosen;
      placed.push({ idx, x: chosen, L, R, tier: g.tier });
    }

    // Compute exact stand X & personal monitor palette for every pane.
    const meta = items.map((it, idx) => {
      const g = geom[idx];
      const L = sidePad + g.x;
      const R = L + g.w;
      const x0 = placedX[idx];
      const standX = Math.max(L + 16, Math.min(R - 16, x0 + 25 * U));
      const swatch = it.st && it.agent ? outfitColour(it.agent.address) : null;
      const pal = monitorPalette(sc, swatch, it.p.focused, this.hovered === it.p.pane);
      return { x0, L, R, tier: g.tier, standX, pal };
    });

    // Publish upper-monitor stand continuations to chin.js so each upper monitor draws the exact
    // 14px pole segment crossing the gap directly beneath it (including poles passing through from
    // even higher monitors in 3+ tall vertical stacks!).
    const standMap = {};
    const neckW = Math.max(6, Math.round(1.9 * U));
    items.forEach((it, idx) => {
      const m = meta[idx];
      if (m.tier === 0) return;
      const poles = [];
      items.forEach((other, oi) => {
        const om = meta[oi];
        if (om.tier < m.tier) return;
        if (om.standX >= m.L + 12 && om.standX <= m.R - 12) {
          poles.push({
            relX: Math.round(om.standX - m.L - 5),
            neckW,
            bg: om.pal.bg,
            stripe: om.pal.stripe,
            ink: sc.ink,
            own: oi === idx,
          });
        }
      });
      if (poles.length) standMap[it.p.pane] = poles;
    });
    const standsJson = JSON.stringify(standMap);
    if (!checking() && standsJson !== this.lastStandsJson) {
      this.lastStandsJson = standsJson;
      setShared("moe-desk.stands", standMap);
    }

    // Empty-desk visiting cat (at most 1 empty desk at a time).
    const catEnabled = layoutOptions()?.empty_desk_cat !== false;
    const emptyList = items.filter((it) => !it.st);
    const catTarget = catEnabled && emptyList.length
      ? emptyList[Math.floor(now / 45000) % emptyList.length].p.pane : null;

    const liveTermSet = new Set(allTerms.filter((k) => k.state === "live").map((k) => k.address));
    const desksEls = [];
    const walkersFront = [];
    const headCaps = [];
    const OVER_H = 48;
    const CAP_PAD_L = 16;
    const CAP_PAD_R = 16;
    const pushCap = (id, x, dur, gTop, spriteEl, bblEl, extraR, onClick, alarmBounce) => {
      // Only create an overlay cap if the sprite box actually extends above y = 0 of floor.
      if (gTop >= 0) return;
      const capW = PERSON * U + CAP_PAD_L + CAP_PAD_R + (extraR || 0);
      const inner = div().absolute().left(CAP_PAD_L).top(OVER_H + gTop).w(PERSON * U).h(BOX * U)
        .child(div().absolute().size_full()
          .when(alarmBounce, (el) => el.loop("top", { from: 0, to: -4, period: 420 }))
          .child(spriteEl))
        .when(Boolean(bblEl), (el) => el.child(div().absolute().left(PERSON * U * 0.74).top(4.8 * U).child(bblEl)));
      const content = div().w(capW).h(OVER_H).relative().overflow_hidden()
        .when(Boolean(onClick), (el) => el.cursor_pointer().on_click(onClick))
        .child(inner);
      headCaps.push(
        div().id(`fl-capw-${id}`).absolute().left(x - CAP_PAD_L).top(0).w(1).h(1)
          .when(dur > 1, (el) => el.transition("left", { duration: dur, easing: "linear" }))
          .child(Popup.new(`fl-cap-${id}`, div().w(1).h(1)).anchor("bottom_left").content(content)),
      );
    };
    let hoveredInfo = null;
    let anyAnimated = false;
    const setHoverPane = (paneId, cx) => {
      if (this.hovered === paneId) return;
      this.hovered = paneId;
      if (!checking()) setShared("moe-desk.hoverPane", paneId);
      cx.notify();
    };

    items.forEach((it, idx) => {
      const { p, agent, key, st, alarmed, goneToLounge } = it;
      const addr = agent?.address ?? p.terminal ?? p.pane;
      const salt = hash(addr);
      const { x0, tier, standX, pal } = meta[idx];

      const kids = agent ? descendants(allTerms, agent.address).slice(0, 3) : [];
      const title = p.title && p.title !== p.terminal && !/^t\d+$/.test(p.title) ? p.title : null;
      const label = p.name || ((p.program?.agent || p.program?.shell) && p.program.name) || title || p.program?.name || "terminal";
      const standColor = pal.bg;

      const chairEl = art("chair", x0 + 2 * U, floorY, U);
      let girlSeated = null;

      if (st) {
        const entryStart = this.started && !tabSwitched ? { x: -PERSON * U, y: floorY } : null;
        if (goneToLounge) {
          // If she was at her desk, walk her off the left edge toward the breakroom!
          const cur = this.at[key];
          if (cur && (cur.spot === "desk" || (cur.spot === "to-lounge" && now < cur.until))) {
            const at = this.walk(key, "to-lounge", -PERSON * U - 10, floorY, U, cx);
            if (now < at.until) {
              anyAnimated = true;
              const gTop = at.y - BOX * U;
              walkersFront.push(
                div().id(`fl-girl-${key}`).absolute().left(at.x).top(gTop).w(PERSON * U).h(BOX * U)
                  .transition("left", { duration: at.dur, easing: "linear" })
                  .child(dollSprite(addr, "walk", -1, U, salt, 8))
                  .child(div().absolute().left(PERSON * U * 0.55).top(3 * U).child(bubble("#7a6178", sc.ink).child("☕"))),
              );
              pushCap(key, at.x, at.dur, gTop, dollSprite(addr, "walk", -1, U, salt, 8),
                bubble("#7a6178", sc.ink).child("☕"), 24, null, false);
            } else {
              delete this.at[key];
            }
          }
        } else {
          // Walking in from the breakroom / doorway, or already at her desk!
          const at = this.walk(key, "desk", x0, floorY, U, cx, entryStart);
          const walking = now < at.until;
          const face = walking ? (Math.sign(at.x - at.fromX) || 1) : 1;
          const seated = !walking && st === "working";
          const seatLift = seated ? 1.3 * U : 0;
          const anim = walking ? "walk" : st === "working" ? "typing" : st === "blocked" ? "blocked" : st === "done" ? "cheer" : "idle";
          const girlAt = seated ? 9.6 : 8;
          anyAnimated = true;

          if (this.hovered === p.pane && !walking) {
            hoveredInfo = { x: at.x + 14 * U, text: title || label, branch: p.branch };
          }

          const gTop = at.y - BOX * U - seatLift;
          const makeBbl = () => {
            if (walking) return null;
            if (alarmed) return bubble("#e8586f", sc.ink).h(20).px(8).text_size(12).child(`😭 ${t("desk.help")}`).loop("opacity", { from: 0.6, to: 1, period: 400 });
            if (st === "blocked") return bubble("#e8586f", sc.ink).child("!").loop("opacity", { from: 0.45, to: 1, period: 650 });
            if (st === "done") return bubble("#f06b97", sc.ink).child("♡");
            if (st === "idle") return bubble("#7a6178", sc.ink).frames(rotate(t("chat"), salt % t("chat").length), 2400 + (salt % 1000));
            return null;
          };
          const bbl = makeBbl();

          const gEl = div().id(`fl-girl-${key}`).absolute()
            .left(at.x).top(gTop).w(PERSON * U).h(BOX * U)
            .transition("left", { duration: at.dur, easing: "linear" })
            .cursor_pointer()
            .on_hover((h, cx) => {
              if (h) setHoverPane(p.pane, cx);
              else if (this.hovered === p.pane) setHoverPane(null, cx);
            })
            .on_click(() => run("pane.focus", { pane: p.pane }))
            .child(div().absolute().size_full()
              .when(alarmed && !walking, (el) => el.loop("top", { from: 0, to: -4, period: 420 }))
              .child(dollSprite(addr, anim, face, U, salt, girlAt)))
            .when(Boolean(bbl), (el) => el.child(div().absolute().left(PERSON * U * 0.74).top(4.8 * U).child(bbl)));

          pushCap(key, at.x, at.dur, gTop, dollSprite(addr, anim, face, U, salt, girlAt),
            makeBbl(), bbl ? 84 : 0, () => run("pane.focus", { pane: p.pane }), alarmed && !walking);

          if (seated) girlSeated = gEl;
          else walkersFront.push(gEl);
        }
      }

      const deskClick = div().id(`fl-desk-${p.pane}`).absolute()
        .left(x0 + 10 * U).top(floorY - 14 * U).w(32 * U).h(14 * U)
        .cursor_pointer()
        .on_hover((h, cx) => {
          if (h) setHoverPane(p.pane, cx);
          else if (this.hovered === p.pane) setHoverPane(null, cx);
        })
        .on_click(() => run("pane.focus", { pane: p.pane }))
        .child(art("desk", 0, 14 * U, U));

      // Slim personal-colour monitor stand dropping straight onto this desk's tabletop!
      // For upper monitors (tier >= 1), the pole tucks behind the lower monitor at y = 0 and
      // continues upward through the 14px gap drawn by chin.js.
      const monitorStand = div().children([
        div().absolute().left(standX - (tier ? 2.4 : 3.5) * U).top(0).w((tier ? 4.8 : 7) * U).h(tier ? 4 : 3)
          .rounded_b(3).bg(tier ? "#00000044" : "#00000022"),
        div().absolute().left(standX - 0.95 * U).top(0).w(1.9 * U).h(Math.max(6, deskTopY - 0.4 * U))
          .bg(standColor).border_x_1().border_color(sc.ink)
          .child(div().absolute().left(0.35 * U).top(0).w(0.42 * U).h_full().bg(pal.stripe)),
        div().absolute().left(standX - 3.1 * U).top(deskTopY - 1.0 * U).w(6.2 * U).h(1.2 * U)
          .rounded(0.6 * U).bg(standColor).border_1().border_color(sc.ink)
          .when(Boolean(pal.tint), (el) => el.child(div().absolute().left(1.0 * U).top(0.25 * U).w(4.2 * U).h(0.3 * U).rounded(1).bg(pal.stripe))),
      ]);

      desksEls.push(chairEl);
      if (girlSeated) desksEls.push(girlSeated);
      desksEls.push(deskClick);
      desksEls.push(monitorStand);

      if (st) {
        desksEls.push(art(`set_${castOf(addr)}`, x0 + 31 * U, deskTopY, U));
      } else {
        desksEls.push(art("lamp", x0 + 34 * U, deskTopY, U));
        if (catTarget === p.pane) {
          const awake = now < this.catAwakeUntil;
          const catU = U * 0.82;
          desksEls.push(
            div().id(`fl-cat-${p.pane}`).absolute().left(x0 + 10.5 * U).top(deskTopY - 11 * catU).w(14 * catU).h(11 * catU)
              .cursor_pointer().on_click((_e, cx) => { cx.stop_propagation(); this.catAwakeUntil = Date.now() + 5000; cx.notify(); })
              .child(art(awake ? "catSit" : "catSleep", 0, 11 * catU, catU))
              .child(div().absolute().left(9 * catU).top(-2 * catU).text_size(9).font_bold()
                .text_color(awake ? "#f06b97" : "#a993dc")
                .when(awake, (el) => el.child("♡"))
                .when(!awake, (el) => el.frames(["z", "zz", "zzz", ""], 850))),
          );
        }
      }

      // Sub-agents (interns) on stools right beside her desk!
      const kp = U * 0.62;
      kids.forEach((k, ki) => {
        const kx = Math.min(W - PERSON * kp - 6, x0 + 42 * U + ki * 9 * U);
        this.kids[k.address] = { x: kx, y: floorY, p: kp, tab: tabId };
        const busy = k.status === "working";
        const stuck = k.status === "blocked" || k.status === "error";
        anyAnimated = true;
        desksEls.push(
          div().id(`fl-kid-${k.address}`).absolute().left(kx).top(floorY - BOX * kp).w(PERSON * kp).h(BOX * kp)
            .cursor_pointer().tooltip(k.title || k.address)
            .on_click(() => run("terminal.peek", { terminal: k.address }))
            .child(art("stool", 5 * kp, BOX * kp, kp))
            .child(dollSprite(k.address, busy ? "typing" : "idle", 1, kp, hash(k.address), busy ? 10 : 8))
            .when(busy, (el) => el.child(art("laptop", 13 * kp, BOX * kp - 9 * kp, kp)))
            .when(stuck, (el) => el.child(bubble("#e8586f", sc.ink).absolute().left(5 * kp).top(-2 * kp).child("!"))),
        );
      });

      if (st === "done" && !goneToLounge) {
        [[x0 + 2 * U, 4 * U, "♡"], [x0 + 16 * U, 3 * U, "✦"], [x0 + 18 * U, 12 * U, "♡"]].forEach(([sx, sy, ch], k) => {
          desksEls.push(div().absolute().left(sx).top(sy).text_size(11).text_color("#f06b97").child(ch)
            .loop("opacity", { from: 0.25, to: 1, period: 700 + k * 230 }));
        });
      }
    });

    // Graduating interns: bow & cheer, then walk left off-screen!
    for (const [k, info] of Object.entries(this.kids)) {
      if (liveTermSet.has(k)) continue;
      delete this.kids[k];
      if (!this.started || info.tab !== tabId) continue;
      this.grads[k] = { ...info, start: now };
      cx.timer.after(GRAD_BOW + 30, (cx) => cx.notify());
    }
    const gradEls = Object.entries(this.grads).flatMap(([k, gr]) => {
      anyAnimated = true;
      const box = (el, x, y) => div().id(`fl-grad-${k}`).absolute().left(x).top(y - BOX * gr.p).w(PERSON * gr.p).h(BOX * gr.p).child(el);
      if (now < gr.start + GRAD_BOW) {
        return [box(dollSprite(k, "cheer", -1, gr.p, hash(k)), gr.x, gr.y)
          .child(bubble("#7a6178", sc.ink).absolute().left(2 * gr.p).top(-1 * gr.p).child(t("desk.done")))];
      }
      const at = this.walk(`grad:${k}`, "exit", -PERSON * gr.p - 10, gr.y, U, cx, { x: gr.x, y: gr.y });
      if (now >= at.until && at.until > 0) { delete this.grads[k]; delete this.at[`grad:${k}`]; return []; }
      return [box(dollSprite(k, "walk", -1, gr.p, hash(k)), at.x, at.y)
        .transition("left", { duration: at.dur, easing: "linear" })];
    });

    // Closed agents carrying their moving box out!
    const leaverEls = Object.keys(this.leavers).flatMap((k) => {
      const at = this.at[`leave:${k}`];
      if (!at || now >= at.until) { delete this.leavers[k]; delete this.at[`leave:${k}`]; return []; }
      anyAnimated = true;
      const gTop = at.y - BOX * U;
      pushCap(`leave-${k}`, at.x, at.dur, gTop, this.carrier(k, -1, U, "box"), null, 0, null, false);
      return [div().id(`fl-leave-${k}`).absolute().left(at.x).top(gTop).w(PERSON * U).h(BOX * U)
        .transition("left", { duration: at.dur, easing: "linear" })
        .child(this.carrier(k, -1, U, "box"))];
    });

    this.started = true;
    if (anyAnimated && !this.ticking) {
      this.ticking = true;
      cx.timer.after(frameTick(TICK), (cx) => { this.ticking = false; cx.notify(); });
    }

    const night = lightsDown(currentHour());

    return div().id("md-floor").size_full().relative().bg(sc.floor)
      .on_size_change((sz, cx) => {
        const z = settings().zoom || 1;
        const next = { width: sz.width / z, height: sz.height / z };
        if (Math.abs(next.width - this.size.width) > 3 || Math.abs(next.height - this.size.height) > 3) {
          this.size = next;
          cx.notify();
        }
      })
      .children([
        div().absolute().inset_0().overflow_hidden().children([
          ...warmup(),
          div().absolute().left(0).top(0).w(W).h(wallBottom).bg(sc.wall),
          div().absolute().left(0).top(wallBottom - wain).w(W).h(wain).bg(sc.wain),
          div().absolute().left(0).top(Math.max(0, wallBottom - wain - U * 0.5)).w(W).h(U * 0.9).bg(sc.rail),
          div().absolute().left(0).top(wallBottom).w(W).h(Math.max(0, H - wallBottom)).bg(sc.floor),
          div().absolute().left(0).top(wallBottom - U * 0.4).w(W).h(U * 0.9).bg(sc.base),
        ]),
        ...desksEls,
        ...walkersFront,
        ...gradEls,
        ...leaverEls,
        ...headCaps,
        ...(hoveredInfo ? [
          div().absolute().left(Math.max(8, Math.min(W - 230, hoveredInfo.x))).top(4)
            .max_w(220).px(8).py(3).rounded(10).bg("#ffffff").border_1().border_color(sc.ink)
            .text_size(10).text_color(sc.ink)
            .child(div().truncate().child(`💭 ${hoveredInfo.text}`))
            .when(Boolean(hoveredInfo.branch), (el) => el.child(div().truncate().text_size(9).opacity(0.75).child(`⎇ ${hoveredInfo.branch}`))),
        ] : []),
        ...(night ? [div().absolute().inset_0().bg("#2a2350").opacity(0.32 * sc.night)] : []),
      ]);
  }
}
