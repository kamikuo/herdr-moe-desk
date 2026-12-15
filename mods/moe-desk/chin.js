// Monitor bottom chin (role: "chin", position: "bottom", height: 32 inside each pane):
// Seamlessly continues the monitor bezel around the live terminal screen, tinted with
// each coworker's personal colour, and draws the tall stand continuation in the 14px gap
// beneath upper monitors in vertical splits.
import { div, svg, image } from "gpui-kit";
import { h_flex, Popup } from "gpui-base";
import { panes, agents, spaces, props, run, home, settings, shared, setShared, checking } from "herdr";
import { outfitColour } from "./doll.js";
import { getScene, monitorPalette, STATUS, ALARM_AFTER, machineOf } from "./theme.js";
import { t } from "./i18n.js";

function shortFolder(cwd) {
  if (!cwd) return "";
  const h = home();
  return cwd === h ? "~" : cwd.startsWith(h + "/") ? "~" + cwd.slice(h.length) : cwd;
}

function progIcon(p, size, color) {
  if (!p?.icon) return null;
  return p.tint ? svg(p.icon).size(size).flex_none().text_color(color) : image(p.icon).w(size).h(size).flex_none();
}

export class MonitorChin {
  init(_props, cx) {
    this.width = 0;
    this.hovered = false;
    this.idleSince = null;
    this.blockedSince = null;
    this.lastStatus = null;
    cx.timer.every(15000, (cx) => cx.notify());
  }

  btn(id, icon, command, args, color, hoverBg, hoverText) {
    return div().id(id).p(3).rounded(4).text_color(color).cursor_pointer()
      .hover((s) => s.bg(hoverBg).text_color(hoverText))
      .on_click((_e, cx) => { cx.stop_propagation(); run(command, args); })
      .child(svg(`mods/pane/${icon}.svg`).size(12));
  }

  render(_cx) {
    const paneId = props()?.pane;
    const allPanes = panes();
    const p = allPanes.find((x) => x.pane === paneId);
    if (!p) return div();

    const sc = getScene();
    const agent = agents().find((a) => a.pane === paneId) ?? null;
    const st = agent?.status ?? p.status ?? null;
    const now = Date.now();

    if (st) {
      let tabChanged = null;
      for (const s of spaces()) {
        const tb = (s.tabs ?? []).find((x) => x.id === p.tab);
        if (tb) { tabChanged = tb.changed_at; break; }
      }
      if (st !== "idle") this.idleSince = null;
      else this.idleSince ??= tabChanged ?? now;
      if (st !== "blocked") this.blockedSince = null;
      else this.blockedSince ??= (this.lastStatus === "blocked" || !this.lastStatus) ? (tabChanged ?? now) : now;
      this.lastStatus = st;
    } else {
      this.idleSince = null;
      this.blockedSince = null;
      this.lastStatus = null;
    }

    const alarmed = st === "blocked" && now - (this.blockedSince ?? now) > ALARM_AFTER;
    const title = p.title && p.title !== p.terminal && !/^t\d+$/.test(p.title) ? p.title : null;
    const name = p.name || ((p.program?.agent || p.program?.shell) && p.program.name) || title || p.program?.name || "terminal";
    const host = machineOf(p.terminal ?? p.pane);
    const statusLabel = st === "working" ? t("desk.working")
      : st === "blocked" ? (alarmed ? `😭 ${t("desk.help")}` : t("desk.blocked"))
      : st === "done" ? t("desk.done")
      : st === "idle" ? t("desk.idle")
      : null;

    const swatch = st && agent ? outfitColour(agent.address) : null;
    const deskHovered = shared("moe-desk.hoverPane") === paneId;
    const pal = monitorPalette(sc, swatch, p.focused, deskHovered);
    const bezelBg = alarmed ? "#c93b5b" : pal.bg;
    const textCol = alarmed ? "#ffffff" : pal.text;
    const mutedCol = alarmed ? "#ffffffcc" : pal.muted;
    const hoverBg = alarmed ? "#ffffff22" : pal.hoverBg;
    const hoverText = alarmed ? "#ffffff" : pal.hoverText;
    const pic = progIcon(p.program, 12, textCol);
    const isLight = !alarmed && pal.isLight;

    const accentH = 1;

    // In vertical splits, upper monitors draw the tall stand pole(s) crossing the 14px gap below them.
    const poles = shared("moe-desk.stands")?.[paneId] ?? [];
    const poleEls = poles.map((pole, pi) =>
      div().absolute().left(Math.round(pole.relX - pole.neckW / 2 - 4)).top(31).w(1).h(1)
        .child(Popup.new(`md-pole-${paneId}-${pi}`, div().w(1).h(1)).anchor("top_left").content(
          div().w(pole.neckW + 8).h(20).relative()
            // Top 6px clears this monitor's 5px outer border (+1px trigger overlap); bottom 14px bridges the gap.
            .child(div().absolute().left(4).top(6).w(pole.neckW).h(14)
              .bg(pole.bg).border_x_1().border_color(pole.ink)
              .child(div().absolute().left(Math.max(1, Math.round(pole.neckW * 0.22))).top(0)
                .w(Math.max(1.5, pole.neckW * 0.24)).h_full().bg(pole.stripe)))
            .when(Boolean(pole.own), (el) =>
              el.child(div().absolute().left(0).top(6).w(pole.neckW + 8).h(3).rounded_b(3).bg("#00000033"))),
        )),
    );

    return div().id(`md-chin-${paneId}`).relative().size_full().bg(bezelBg)
      .when(alarmed, (el) => el.loop("opacity", { from: 0.72, to: 1, period: 480 }))
      .on_size_change((sz, cx) => {
        const z = settings().zoom || 1;
        const w = Math.round(sz.width / z);
        if (Math.abs(w - this.width) >= 2) {
          this.width = w;
          if (!checking()) {
            const live = new Set(panes().map((x) => x.pane));
            const prev = shared("moe-desk.paneWidths");
            const next = {};
            if (prev && typeof prev === "object") {
              for (const [k, v] of Object.entries(prev)) if (live.has(k)) next[k] = v;
            }
            if (next[paneId] !== w) {
              next[paneId] = w;
              setShared("moe-desk.paneWidths", next);
            }
          }
          cx.notify();
        }
      })
      .on_hover((h, cx) => { this.hovered = h; cx.notify(); })
      .on_click(() => run("pane.focus", { pane: paneId }))
      // Subtle 1px recessed screen bevel directly beneath the terminal glass
      .child(div().absolute().left(0).top(0).w_full().h(accentH).bg(pal.accent))
      .child(h_flex().size_full().px(10).pt(1).gap(7).items_center()
        // Glowing power / status LED
        .child(div().size(8).flex_none().rounded_full().border_1().border_color("#00000055")
          .bg(st ? (STATUS[st] ?? STATUS.idle) : (p.focused ? "#88e0b8" : "#ffffff44"))
          .when(st === "working" || st === "blocked", (el) => el.loop("opacity", { from: 0.35, to: 1, period: st === "blocked" ? 500 : 1200 })))
        .when(Boolean(pic), (el) => el.child(pic))
        .child(div().flex_none().max_w(180).truncate().text_size(11).font_bold().text_color(textCol).child(name))
        .when(Boolean(host), (el) => el.child(
          div().flex_none().px(5).h(15).rounded(6).flex().items_center().bg(isLight ? "#2a1b2d22" : "#ffffff1f")
            .text_size(9.5).font_bold().text_color(textCol).child(`📡 ${host}`),
        ))
        .when(Boolean(statusLabel), (el) => el.child(
          div().flex_none().px(6).h(15).rounded(6).flex().items_center()
            .bg(pal.tint ? "#00000044" : (STATUS[st] ?? STATUS.idle) + "33")
            .text_size(9.5).font_bold().text_color(STATUS[st] ?? "#ffffff")
            .child(statusLabel),
        ))
        .when(p.zoomed, (el) => el.child(
          h_flex().id(`md-unzoom-${paneId}`).flex_none().h(16).px(6).gap(4).items_center().rounded(6)
            .bg(isLight ? "#2a1b2d" : (pal.tint ?? sc.accent)).text_size(9.5).font_bold().text_color("#ffffff").cursor_pointer()
            .on_click((_e, cx) => { cx.stop_propagation(); run("pane.zoom", { pane: paneId }); })
            .child(svg("mods/pane/unzoom.svg").size(10))
            .child(`${t("desk.zoomed")} (${allPanes.filter((o) => o.tab === p.tab).length})`),
        ))
        .child(div().flex_1().min_w(0).truncate().text_size(10).text_color(mutedCol)
          .child(p.branch ? `${shortFolder(p.cwd)} · ⎇ ${p.branch}` : shortFolder(p.cwd)))
        .child(h_flex().flex_none().gap(2).items_center().opacity(this.hovered ? 1 : 0.78)
          .child(this.btn(`md-sr-${paneId}`, "split-right", "pane.split", { direction: "right", pane: paneId }, mutedCol, hoverBg, hoverText))
          .child(this.btn(`md-sd-${paneId}`, "split-down", "pane.split", { direction: "down", pane: paneId }, mutedCol, hoverBg, hoverText))
          .child(this.btn(`md-zm-${paneId}`, p.zoomed ? "unzoom" : "zoom", "pane.zoom", { pane: paneId }, mutedCol, hoverBg, hoverText))
          .child(this.btn(`md-cl-${paneId}`, "close", "pane.close", { pane: paneId }, mutedCol, hoverBg, hoverText))))
      .children(poleEls);
  }
}
