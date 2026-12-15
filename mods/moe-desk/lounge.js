// Mini Breakroom / Lounge (role: "lounge"): bottom half of the sidebar.
// Long-idle agents walk in from the right (office side), stroll between napping on the couch
// and sipping/chatting at the water cooler, and walk back right when called back to work.
// Urgent (blocked/done) agents from other tabs wave in the foreground. When 3 agents finish
// (or via the Tea Time preview button), a courier walks in with a cake!
import { div } from "gpui-kit";
import { h_flex, v_flex, ScrollHandle } from "gpui-base";
import { agents, spaces, focused, run, setAgentOrder, theme, settings } from "herdr";
import { dollSprite, warmup, frameTick, hash, setPresent, outfitColour, BOX, PERSON } from "./doll.js";
import { getScene, art, artW, ART, STATUS, IDLE_TO_LOUNGE, ALARM_AFTER, getDebug, currentHour, sky, lightsDown, isWaterTime, markDrank, machineOf, bubble } from "./theme.js";
import { t } from "./i18n.js";

const TICK = 110;
const WALK_SPEED = 0.075;
const LOUNGE_FOR = 45 * 1000; // rotate couch <-> cooler every 45s (staggered per girl)
const LOUNGE_ACTS = ["nap", "nap", "water", "chat", "nap"];
const PARTY_FINISHES = 3;
const PARTY_WINDOW = 5 * 60 * 1000;
const PARTY_LENGTH = 45 * 1000;
const rotate = (list, n) => list.map((_, i) => list[(i + n) % list.length]);

export class LoungeView {
  init(_props, cx) {
    this.size = { width: 258, height: 248 };
    this.mode = "scene"; // "scene" | "list"
    this.idleSince = {};
    this.blockedSince = {};
    this.seen = {};
    this.finishes = [];
    this.party = null;
    this.lastPartyBtn = null;
    this.at = {}; // walker -> { spot, x, y, fromX, fromY, until, dur, face }
    this.exiting = {}; // address -> true (walking back right toward their desk)
    this.started = false;
    this.scroll = ScrollHandle.new();
    this.ticking = false;
    cx.timer.every(15000, (cx) => cx.notify());
  }

  walk(key, spot, x, y, U, cx, start = null) {
    const now = Date.now();
    const at = this.at[key] ?? (start ? { ...start, spot: null } : null);
    if (!at) return (this.at[key] = { spot, x, y, fromX: x, fromY: y, until: 0, dur: 1, face: 1 });
    if (at.spot === spot && Math.abs(at.x - x) < 2 && Math.abs(at.y - y) < 2) return at;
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

  startParty(now, cx) {
    const party = (this.party = { start: now });
    this.finishes = [];
    delete this.at.courier;
    cx.timer.after(PARTY_LENGTH + 50, (cx) => {
      if (this.party === party) { this.party = null; cx.notify(); }
    });
  }

  track(list, now, cx) {
    const changed = {};
    for (const s of spaces()) for (const tab of s.tabs ?? []) changed[tab.id] = tab.changed_at;
    for (const a of list) {
      const was = this.seen[a.address];
      if (a.status !== "idle") delete this.idleSince[a.address];
      else this.idleSince[a.address] ??= changed[a.tab] ?? now;
      if (a.status !== "blocked") delete this.blockedSince[a.address];
      else this.blockedSince[a.address] ??= was === "blocked" || !was ? (changed[a.tab] ?? now) : now;
      if (this.started && a.status === "done" && was && was !== "done") this.finishes.push(now);
      this.seen[a.address] = a.status;
    }
    this.finishes = this.finishes.filter((ts) => now - ts < PARTY_WINDOW);
    if (!this.party && this.finishes.length >= PARTY_FINISHES) this.startParty(now, cx);

    // Preview tea-time trigger from Settings popup.
    const partyBtn = getDebug().party ?? null;
    if (this.lastPartyBtn !== null && partyBtn !== null && partyBtn !== this.lastPartyBtn) {
      this.startParty(now, cx);
    }
    this.lastPartyBtn = partyBtn;
  }

  renderList(allAgents, sc) {
    const order = { blocked: 0, done: 1, working: 2, idle: 3 };
    const sorted = [...allAgents].sort((a, b) => (order[a.status] ?? 9) - (order[b.status] ?? 9));
    return v_flex().id("md-lounge-list").flex_1().min_h(0).px(8).pb(8).gap(4).overflow_y_scrollbar().mode("hover").track_scroll(this.scroll)
      .when(sorted.length === 0, (el) => el.child(div().p(10).text_size(11).text_color(sc.dim).child(t("lounge.none"))))
      .children(sorted.map((a) => {
        const host = machineOf(a.address);
        return h_flex().id(`md-ag-${a.address}`).px(8).py(5).gap(7).rounded(8).items_center()
          .bg(a.focused ? sc.card : "#00000000").border_1().border_color(a.focused ? sc.accent : "#00000000")
          .cursor_pointer().hover((s) => s.bg(sc.card))
          .on_click(() => run("pane.focus", { pane: a.pane }))
          .child(div().size(9).flex_none().rounded_full().bg(outfitColour(a.address)).border_1().border_color(sc.ink))
          .child(v_flex().flex_1().min_w(0).gap(1)
            .child(div().truncate().text_size(11.5).text_color(sc.text)
              .child(`${a.space_name}${a.tab_name ? ` · ${a.tab_name}` : ""}`))
            .when(Boolean(host), (el) => el.child(div().truncate().text_size(9).text_color(sc.dim).child(`📡 ${host}`))))
          .child(div().size(7).flex_none().rounded_full().bg(STATUS[a.status] ?? STATUS.idle)
            .when(a.status === "blocked", (d) => d.loop("opacity", { from: 0.35, to: 1, period: 600 })));
      }));
  }

  renderScene(allAgents, sc, now, cx) {
    const W = Math.max(120, this.size.width);
    const H = Math.max(90, this.size.height - 30);
    const U = Math.max(1.8, Math.min(3.6, Math.min(H / 54, W / 74)));
    const floorY = H - Math.max(22, 6 * U);
    const wallBottom = floorY - 12 * U;
    const wain = 8 * U;
    const dbg = getDebug();
    const foc = focused();

    const urgent = allAgents.filter((a) => (a.status === "blocked" || a.status === "done") && a.tab !== foc?.tab);
    const loungers = allAgents.filter((a) => a.status === "idle" && (dbg.forceLounge || now - (this.idleSince[a.address] ?? now) >= IDLE_TO_LOUNGE));
    const shownLoungers = loungers.slice(0, 4);
    const loungerIds = new Set(shownLoungers.map((a) => a.address));

    // Loungers who got called back to work walk out the RIGHT edge toward the office floor!
    const doorRight = { x: W + 8, y: floorY };
    for (const [k, pos] of Object.entries(this.at)) {
      if (k === "courier" || k.startsWith("exit:")) continue;
      if (loungerIds.has(k)) continue;
      if (this.started) {
        this.exiting[k] = true;
        this.walk(`exit:${k}`, "out", doorRight.x, floorY, U, cx, { x: pos.x, y: pos.y });
      }
      delete this.at[k];
    }

    const couchX = Math.max(6 * U, W * 0.5 - (artW("couch", U) + artW("cooler", U) + 6 * U) / 2);
    const coolerX = couchX + artW("couch", U) + 5 * U;

    // Tea time courier: walks in from right edge with cake, sets it down, cheers, walks out.
    const party = this.party;
    const cakeSpot = { x: couchX + artW("couch", U) - 4 * U, y: floorY };
    const courierTrip = party ? Math.max(450, Math.abs(doorRight.x - cakeSpot.x) / (WALK_SPEED * U)) : 0;
    const cakeHere = Boolean(party) && now >= party.start + courierTrip;

    let courierEl = null;
    if (party) {
      const stay = 2400;
      const leaving = now >= party.start + courierTrip + stay;
      if (now < party.start + 2 * courierTrip + stay + 150) {
        if (!leaving) cx.timer.after(party.start + courierTrip + stay - now + 25, (cx) => cx.notify());
        const goal = leaving ? doorRight : cakeSpot;
        const at = this.walk("courier", leaving ? "out" : "cake", goal.x, goal.y, U, cx, doorRight);
        const walking = now < at.until;
        const face = walking ? (Math.sign(at.x - at.fromX) || -1) : -1;
        const body = walking
          ? (leaving ? dollSprite("courier", "walk", face, U) : this.carrier("courier", face, U, "cakeCarry"))
          : dollSprite("courier", "cheer", -1, U);
        courierEl = div().id("lg-courier").absolute().left(at.x).top(at.y - BOX * U).w(PERSON * U).h(BOX * U)
          .transition("left", { duration: at.dur, easing: "linear" })
          .child(body)
          .when(!walking, (el) => el.child(bubble("#f28daa", sc.ink).absolute().left(-4 * U).top(-2 * U).child(t("cakeHere"))));
      }
    }

    // Decide what each lounger is doing right now (rotates between couch & cooler, or gathers for cake!).
    const doing = (a) => {
      if (cakeHere) return "cake";
      const slot = Math.floor(now / LOUNGE_FOR) + hash(a.address);
      return LOUNGE_ACTS[slot % LOUNGE_ACTS.length];
    };

    const nappers = shownLoungers.filter((a) => doing(a) === "nap").slice(0, 2);
    const others = shownLoungers.filter((a) => !nappers.includes(a));
    const place = {};
    nappers.forEach((a, k) => {
      place[a.address] = { spot: `couch-${k}`, act: "nap", x: couchX + (k * 12 + 3) * U, y: floorY, face: 1 };
    });
    others.forEach((a, k) => {
      const act = doing(a) === "cake" ? "cake" : doing(a) === "water" ? "water" : "chat";
      const targetX = act === "cake"
        ? Math.max(4, Math.min(W - PERSON * U - 4, cakeSpot.x - 10 * U + k * 9 * U))
        : k % 2 === 0
          ? Math.max(4, coolerX - 10 * U - Math.floor(k / 2) * 8 * U)
          : Math.min(W - PERSON * U - 4, coolerX + artW("cooler", U) - 4 * U);
      place[a.address] = { spot: `${act}-${k}`, act, x: targetX, y: floorY, face: k % 2 === 0 ? 1 : -1 };
    });

    const chars = [];
    for (const a of shownLoungers) {
      const p = place[a.address];
      const salt = hash(a.address);
      const at = this.walk(a.address, p.spot, p.x, p.y, U, cx, this.started ? doorRight : null);
      const walking = now < at.until;
      const face = walking ? (Math.sign(at.x - at.fromX) || -1) : p.face;
      const anim = walking ? "walk" : p.act === "nap" ? "sleep" : "idle";
      let bbl = null;
      if (!walking) {
        if (p.act === "nap") bbl = bubble("#a993dc", sc.ink).absolute().left(4 * U).top(2 * U).frames(["z", "zZ", "zZz", "zZ"], 900);
        else if (p.act === "cake") bbl = bubble("#f28daa", sc.ink).absolute().left(at.x > W * 0.55 ? -5 * U : 0).top(-2 * U).frames(rotate(t("cakeChat"), salt % t("cakeChat").length), 1900 + (salt % 800));
        else {
          const lines = p.act === "water" ? t("sip") : t("chat");
          bbl = bubble(p.act === "water" ? "#6fb3e0" : "#7a6178", sc.ink)
            .absolute().left(at.x > W * 0.55 ? -6 * U : 0).top(-2 * U)
            .frames(rotate(lines, salt % lines.length), 2200 + (salt % 900));
        }
      }
      chars.push(
        div().id(`lg-ch-${a.address}`).absolute().left(at.x).top(at.y - BOX * U).w(PERSON * U).h(BOX * U)
          .transition("left", { duration: at.dur, easing: "linear" })
          .cursor_pointer().tooltip(`${a.space_name} · ${a.tab_name || a.title}`)
          .on_click(() => run("pane.focus", { pane: a.pane }))
          .child(dollSprite(a.address, anim, face, U, salt, 8))
          .when(Boolean(bbl), (el) => el.child(bbl)),
      );
    }

    // Agents walking back out the right edge to return to their desks!
    const exitEls = Object.keys(this.exiting).flatMap((k) => {
      const at = this.at[`exit:${k}`];
      if (!at || now >= at.until) { delete this.exiting[k]; delete this.at[`exit:${k}`]; return []; }
      return [div().id(`lg-exit-${k}`).absolute().left(at.x).top(at.y - BOX * U).w(PERSON * U).h(BOX * U)
        .transition("left", { duration: at.dur, easing: "linear" })
        .child(dollSprite(k, "walk", 1, U, hash(k), 8))];
    });

    // Urgent callers from other tabs stand in the foreground left/right waving with their space pill!
    urgent.slice(0, 2).forEach((a, k) => {
      const alarmed = a.status === "blocked" && now - (this.blockedSince[a.address] ?? now) > ALARM_AFTER;
      const x = k === 0 ? 4 * U : Math.max(22 * U, W - (PERSON + 4) * U);
      const y = floorY + 2 * U;
      chars.push(
        div().id(`lg-urg-${a.address}`).absolute().left(x).top(y - BOX * U).w(PERSON * U).h(BOX * U + 16)
          .cursor_pointer().tooltip(`${a.space_name} · ${a.title}`)
          .on_click(() => run("pane.focus", { pane: a.pane }))
          .child(div().absolute().size_full()
            .when(alarmed, (el) => el.loop("top", { from: 0, to: -4, period: 420 }))
            .child(dollSprite(a.address, a.status === "blocked" ? "blocked" : "cheer", k === 0 ? 1 : -1, U, hash(a.address), 8)))
          .child(bubble(a.status === "blocked" ? "#e8586f" : "#3f9a7a", sc.ink)
            .absolute().left(2 * U).top(-3 * U)
            .child(alarmed ? `😭 ${t("desk.help")}` : a.status === "blocked" ? "!" : "♡")
            .when(a.status === "blocked", (el) => el.loop("opacity", { from: 0.45, to: 1, period: 550 })))
          .child(div().absolute().left(-2 * U).top(BOX * U - 2).max_w(20 * U).h(14).px(5).rounded(6)
            .bg(a.status === "blocked" ? "#e8586f" : "#3f9a7a").text_size(9).font_bold().text_color("#ffffff")
            .flex().items_center().child(div().truncate().child(a.space_name))),
      );
    });

    const catNap = nappers.length === 0;
    const catEl = catNap ? div().id("lg-cat").absolute()
      .left(couchX + 12 * U).top(floorY - 14.5 * U).w(12 * U).h(9.5 * U)
      .child(art("catSleep", 0, 9.5 * U, U * 0.85))
      .child(div().absolute().left(8 * U).top(-2 * U).text_size(9).font_bold().text_color("#a993dc").frames(["z", "zz", "zzz", ""], 850)) : null;

    const waterReminder = isWaterTime(now) ? div().id("lg-water").absolute().left(8).top(8).px(7).py(3).gap(6).rounded(9)
      .flex().items_center().bg("#eaf6ff").border_1().border_color("#7fb6ff").text_size(10).font_bold().text_color("#3b6fb0")
      .child(t("water"))
      .child(div().id("lg-water-ok").px(5).py(1).rounded(6).bg("#7fb6ff").text_color("#ffffff").cursor_pointer()
        .on_click((_e, cx) => { markDrank(); cx.notify(); }).child(t("waterDone"))) : null;

    const hour = currentHour();
    const sk = sky(hour);
    const night = lightsDown(hour);
    const extraCount = Math.max(0, loungers.length - 4) + Math.max(0, urgent.length - 2);
    const showWin = wallBottom > 24 * U;
    const winU = U * 0.85;
    const winX = Math.max(8, couchX + 4 * U);
    const winY = Math.max(4, (wallBottom - wain - 24 * winU) / 2);

    this.started = true;

    return div().id("md-lounge-scene").flex_1().min_h(0).relative().overflow_hidden().bg(sc.floor)
      .children([
        ...warmup(),
        div().absolute().left(0).top(0).w(W).h(wallBottom).bg(sc.wall),
        div().absolute().left(0).top(wallBottom - wain).w(W).h(wain).bg(sc.wain),
        div().absolute().left(0).top(wallBottom - wain - U * 0.6).w(W).h(U).bg(sc.rail),
        div().absolute().left(0).top(wallBottom - U * 0.4).w(W).h(U).bg(sc.base),
        ...(showWin ? [
          div().absolute().left(winX).top(winY).w(30 * winU).h(26 * winU)
            .child(div().absolute().left(3 * winU).top(3 * winU).w(24 * winU).h(20 * winU).bg(sk.bottom).overflow_hidden()
              .child(div().absolute().left(0).top(0).w(24 * winU).h(11 * winU).bg(sk.top))
              .child(div().absolute().left(night ? 15 * winU : 5 * winU).top(3.5 * winU).size(4 * winU).rounded_full().bg(night ? "#f6f0d6" : "#ffe7a0")))
            .child(art("window", 0, 26 * winU, winU)),
        ] : []),
        art("rug", couchX - 2 * U, floorY + 2 * U, U),
        art("couch", couchX, floorY, U),
        art("cooler", coolerX, floorY, U),
        ...(W > 200 ? [art("plant", 2 * U, floorY, U * 0.85)] : []),
        ...(catEl ? [catEl] : []),
        ...chars,
        ...exitEls,
        ...(cakeHere ? [art("cake", cakeSpot.x - 1 * U, floorY + 1 * U, U)] : []),
        ...(courierEl ? [courierEl] : []),
        ...(night ? [div().absolute().left(0).top(0).w(W).h(H).bg("#2a2350").opacity(0.35 * sc.night)] : []),
        ...(waterReminder ? [waterReminder] : []),
        ...(loungers.length === 0 && urgent.length === 0 && !party ? [
          div().absolute().left(0).bottom(4).w_full().flex().justify_center()
            .child(div().px(8).py(2).rounded(8).bg(sc.card + "cc").text_size(9.5).text_color(sc.muted).child(t("lounge.quiet"))),
        ] : []),
        ...(extraCount > 0 ? [
          div().absolute().right(6).bottom(5).px(6).py(2).rounded(7).bg(sc.accent).text_size(9.5).font_bold().text_color("#ffffff")
            .cursor_pointer().on_click((_e, cx) => { this.mode = "list"; cx.notify(); }).child(`+${extraCount}`),
        ] : []),
      ]);
  }

  render(cx) {
    const sc = getScene();
    const allAgents = agents();
    const now = Date.now();
    setPresent(allAgents.map((a) => a.address));
    setAgentOrder(allAgents.map((a) => a.address));
    this.track(allAgents, now, cx);

    if (this.mode === "scene" && !this.ticking) {
      this.ticking = true;
      cx.timer.after(frameTick(TICK), (cx) => { this.ticking = false; cx.notify(); });
    }

    const rail = this.size.width < 115;
    if (rail) {
      const urg = allAgents.filter((a) => a.status === "blocked" || a.status === "done");
      return v_flex().id("md-lounge-rail").size_full().bg(sc.wall).py(8).gap(6).items_center()
        .on_size_change((sz, cx) => {
          const z = settings().zoom || 1;
          const next = { width: sz.width / z, height: sz.height / z };
          if (Math.abs(next.width - this.size.width) > 4 || Math.abs(next.height - this.size.height) > 4) { this.size = next; cx.notify(); }
        })
        .child(div().text_size(14).child("☕"))
        .children(urg.slice(0, 5).map((a) => div().id(`md-lrail-${a.address}`).size(26).rounded(8).flex().items_center().justify_center()
          .bg(STATUS[a.status]).text_size(11).font_bold().text_color("#ffffff").cursor_pointer()
          .tooltip(`${a.space_name} · ${a.title}`).on_click(() => run("pane.focus", { pane: a.pane }))
          .child(a.status === "blocked" ? "!" : "♡")));
    }

    return v_flex().id("md-lounge").size_full().bg(sc.wall)
      .on_size_change((sz, cx) => {
        const z = settings().zoom || 1;
        const next = { width: sz.width / z, height: sz.height / z };
        if (Math.abs(next.width - this.size.width) > 4 || Math.abs(next.height - this.size.height) > 4) { this.size = next; cx.notify(); }
      })
      .child(h_flex().flex_none().h(30).px(10).items_center().justify_between()
        .child(h_flex().gap(5).items_center()
          .child(div().text_size(11.5).font_bold().text_color(sc.muted)
            .child(this.mode === "scene" ? `☕ ${t("lounge.title")}` : `📋 ${t("lounge.list")}`))
          .when(allAgents.length > 0, (el) => el.child(
            div().px(5).h(15).rounded(6).flex().items_center().bg(sc.card).border_1().border_color(sc.cardBorder)
              .text_size(9.5).font_bold().text_color(sc.dim).child(String(allAgents.length)),
          )))
        .child(div().id("md-lounge-toggle").h(20).px(6).rounded(6).flex().items_center()
          .bg(sc.card).border_1().border_color(sc.cardBorder).text_size(10).text_color(sc.text)
          .cursor_pointer().hover((s) => s.opacity(0.85))
          .on_click((_e, cx) => { this.mode = this.mode === "scene" ? "list" : "scene"; cx.notify(); })
          .child(this.mode === "scene" ? "📋" : "🏠")))
      .child(this.mode === "scene" ? this.renderScene(allAgents, sc, now, cx) : this.renderList(allAgents, sc));
  }
}
