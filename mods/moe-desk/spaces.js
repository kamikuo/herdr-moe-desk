// Spaces sidebar panel (role: "spaces"): grouped by machine (local + remote).
// Spaces show their color mark + name on the left, and expressive status headshots of every
// live agent in that space on the right (clickable to jump straight to that agent's pane).
import { div, svg } from "gpui-kit";
import { h_flex, v_flex, ScrollHandle } from "gpui-base";
import { spaces, agents, run, pickFolder, theme, settings } from "herdr";
import { dollSprite, warmup, hash, setPresent, BOX, PERSON } from "./doll.js";
import { getScene, getSceneName, STATUS, IDLE_TO_LOUNGE, getDebug, spaceColor } from "./theme.js";
import { t } from "./i18n.js";

const AVATAR = 28;
const HEAD_P = 1.5; // zoomed out enough to show full head, face, chin and shoulders cleanly
const STATUS_ORDER = { blocked: 0, done: 1, working: 2, idle: 3 };

function statusBg(st) {
  const dark = getSceneName() === "gothic";
  if (st === "working") return dark ? "#2a384f" : "#e8f3ff";
  if (st === "blocked") return dark ? "#4a2835" : "#ffe6ec";
  if (st === "done") return dark ? "#244239" : "#e2f7ee";
  return dark ? "#332940" : "#f2ecfa";
}

function statusBadge(st, sleeping, sc) {
  const base = (bg) => div().absolute().right(-1).bottom(-1).size(12).rounded(4)
    .bg(bg).border_1().border_color(sc.card).flex().items_center().justify_center()
    .text_size(8.5).font_bold().text_color("#ffffff");
  if (st === "working") {
    return base("#4f8fe6")
      .child(svg("mods/workspace-chrome/spinner.svg").size(8).text_color("#ffffff").spin(900));
  }
  if (st === "blocked") {
    return base("#e8586f").child("!").loop("opacity", { from: 0.4, to: 1, period: 550 });
  }
  if (st === "done") {
    return base("#3f9a7a").child("♡");
  }
  if (st === "idle" && sleeping) {
    return base("#947ccc").child("z");
  }
  return null;
}

function agentAvatar(a, sleeping, size, sc, key) {
  const p = HEAD_P * (size / AVATAR);
  const bw = PERSON * p, bh = BOX * p;
  const st = a.status;
  const ring = STATUS[st] ?? STATUS.idle;
  const anim = st === "working" ? "typing" : st === "blocked" ? "blocked" : st === "done" ? "cheer" : sleeping ? "sleep" : "idle";
  const topOff = (st === "done" ? -1.0 : -2.5) * (size / AVATAR);
  const badge = statusBadge(st, sleeping, sc);
  return div().id(key).relative().flex_none().size(size).cursor_pointer()
    .tooltip(`${a.space_name}${a.tab_name ? ` · ${a.tab_name}` : ""} (${st})`)
    .on_click((_e, cx) => { cx.stop_propagation(); run("pane.focus", { pane: a.pane }); })
    .child(div().relative().size_full().rounded(7).overflow_hidden()
      .bg(statusBg(st)).border_2().border_color(ring)
      .when(st === "blocked", (el) => el.loop("opacity", { from: 0.55, to: 1, period: 550 }))
      .child(div().absolute().left((size - bw) / 2).top(topOff).w(bw).h(bh)
        .child(dollSprite(a.address, anim, 1, p, hash(a.address), 8)))
      .when(st === "idle", (el) => el.child(div().absolute().left(0).top(0).size_full().bg("#5a4a63").opacity(sleeping ? 0.18 : 0.08))))
    .when(Boolean(badge), (el) => el.child(badge));
}

export class SpacesView {
  init(_props, cx) {
    this.width = 258;
    this.scroll = ScrollHandle.new();
    this.warming = false;
    this.idleSince = {};
    cx.timer.every(30000, (cx) => cx.notify());
  }

  track(list, allSpaces, now) {
    const changed = {};
    for (const s of allSpaces) for (const tb of s.tabs ?? []) changed[tb.id] = tb.changed_at;
    const live = new Set(list.map((a) => a.address));
    for (const k of Object.keys(this.idleSince)) if (!live.has(k)) delete this.idleSince[k];
    for (const a of list) {
      if (a.status !== "idle") delete this.idleSince[a.address];
      else this.idleSince[a.address] ??= changed[a.tab] ?? now;
    }
  }

  newSpace(machine) {
    if (machine) {
      run("space.new", { machine });
      return;
    }
    pickFolder({ prompt: t("spaces.new") }).then((folder) => {
      if (folder) run("space.new", { folder });
    });
  }

  render(cx) {
    const sc = getScene();
    const th = theme();
    const list = spaces();
    const allAgents = agents();
    const now = Date.now();
    const dbg = getDebug();
    setPresent(allAgents.map((a) => a.address));
    this.track(allAgents, list, now);

    // Group live agents by space, sorted by urgency.
    const bySpace = new Map();
    for (const a of allAgents) {
      if (!bySpace.has(a.space)) bySpace.set(a.space, []);
      bySpace.get(a.space).push(a);
    }
    for (const arr of bySpace.values()) {
      arr.sort((x, y) => (STATUS_ORDER[x.status] ?? 9) - (STATUS_ORDER[y.status] ?? 9));
    }

    // Warm up character sprite sheets once without keeping an idle animation timer running.
    const warmEls = warmup();
    if (warmEls.length && !this.warming) {
      this.warming = true;
      cx.timer.after(120, (cx) => { this.warming = false; cx.notify(); });
    }

    const rail = this.width < 115;

    const groups = [];
    const byKey = new Map();
    for (const s of list) {
      const key = s.machine ?? "";
      if (!byKey.has(key)) {
        const g = { machine: s.machine, items: [] };
        byKey.set(key, g);
        groups.push(g);
      }
      byKey.get(key).items.push(s);
    }

    if (rail) {
      return v_flex().id("md-spaces-rail").relative().size_full().bg(sc.wall).py(8).gap(6).items_center()
        .on_size_change((sz, cx) => {
          const z = settings().zoom || 1;
          const w = sz.width / z;
          if (Math.abs(w - this.width) > 4) { this.width = w; cx.notify(); }
        })
        .children(warmEls.length ? [div().absolute().left(0).top(0).size(1).overflow_hidden().opacity(0).children(warmEls)] : [])
        .children(list.map((s) => div().id(`md-rail-${s.id}`).relative().size(32).rounded(9).flex().items_center().justify_center()
          .bg(s.active ? sc.card : "#00000000").border_1().border_color(s.active ? sc.accent : "#00000000")
          .cursor_pointer().tooltip(s.name).hover((st) => st.bg(sc.card))
          .on_click(() => run("space.select", { id: s.id }))
          .child(div().size(18).rounded(5).bg(spaceColor(s.id)).flex().items_center().justify_center()
            .text_size(10).font_bold().text_color("#ffffff").child((s.name || "?").slice(0, 1).toUpperCase()))
          .when(Boolean(s.status) && s.status !== "idle", (el) => el.child(
            div().absolute().right(2).top(2).size(7).rounded_full().bg(STATUS[s.status]).border_1().border_color(sc.wall),
          ))));
    }

    const isSleeping = (a) => a.status === "idle" && (dbg.forceLounge || now - (this.idleSince[a.address] ?? now) >= IDLE_TO_LOUNGE);

    return v_flex().id("md-spaces").relative().size_full().bg(sc.wall)
      .on_size_change((sz, cx) => {
        const z = settings().zoom || 1;
        const w = sz.width / z;
        if (Math.abs(w - this.width) > 4) { this.width = w; cx.notify(); }
      })
      .children(warmEls.length ? [div().absolute().left(0).top(0).size(1).overflow_hidden().opacity(0).children(warmEls)] : [])
      .child(h_flex().flex_none().h(34).px(12).items_center().justify_between()
        .child(div().text_size(11.5).font_bold().text_color(sc.muted).child(t("spaces.title")))
        .child(div().id("md-space-add").h(22).px(7).rounded(7).flex().items_center()
          .bg(sc.card).border_1().border_color(sc.cardBorder).text_size(10.5).font_medium().text_color(sc.text)
          .cursor_pointer().hover((s) => s.opacity(0.85)).on_click(() => this.newSpace(null))
          .child(t("spaces.new"))))
      .child(v_flex().id("md-spaces-list").flex_1().min_h(0).px(8).pb(8).gap(6).overflow_y_scrollbar().mode("hover").track_scroll(this.scroll)
        .when(list.length === 0, (el) => el.child(div().p(10).text_size(11).text_color(sc.dim).child(t("spaces.empty"))))
        .children(groups.map((g) => v_flex().gap(3)
          .child(h_flex().px(6).pt(4).pb(1).items_center().justify_between()
            .child(div().text_size(10).font_bold().text_color(sc.dim)
              .child(g.machine ? `📡 ${g.machine}` : `🏠 ${t("spaces.local")}`))
            .when(Boolean(g.machine), (el) => el.child(
              div().id(`md-add-remote-${g.machine}`).px(4).rounded(4).text_size(11).text_color(sc.dim)
                .cursor_pointer().hover((s) => s.bg(sc.hover).text_color(sc.text))
                .on_click(() => this.newSpace(g.machine)).child("+"),
            )))
          .children(g.items.map((s) => {
            const ags = bySpace.get(s.id) ?? [];
            return h_flex().id(`md-sp-${s.id}`).px(8).py(5).gap(7).rounded(9).items_center()
              .bg(s.active ? sc.card : "#00000000").border_1().border_color(s.active ? sc.accent : "#00000000")
              .cursor_pointer().hover((st2) => st2.bg(sc.card))
              .on_click((e) => {
                if (e.click_count >= 2) run("space.rename", { id: s.id });
                else run("space.select", { id: s.id });
              })
              .child(div().size(12).flex_none().rounded(4).bg(spaceColor(s.id)))
              .child(v_flex().flex_1().min_w(0).gap(1)
                .child(div().truncate().text_size(12).when(s.active, (d) => d.font_bold()).text_color(sc.text).child(s.name))
                .when(Boolean(s.branch), (el) => el.child(div().truncate().text_size(9.5).text_color(sc.dim).child(`⎇ ${s.branch}`))))
              .when(ags.length > 0, (el) => el.child(
                div().flex().flex_wrap().justify_end().gap(4).max_w(Math.max(AVATAR, this.width - 108))
                  .children(ags.map((a) => agentAvatar(a, isSleeping(a), AVATAR, sc, `md-av-${s.id}-${a.address}`))),
              ));
          })))));
  }
}
