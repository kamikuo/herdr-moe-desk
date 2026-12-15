// Top bar (role: "top"): office ceiling bunting, folder-style tabs, live mini sky window,
// status summary, Files/Changes panel toggles, and settings trigger.
import { div, svg, image } from "gpui-kit";
import { h_flex } from "gpui-base";
import { spaces, panes, agents, run, openOverlay, theme, window, layout, settings } from "herdr";
import { getScene, getSceneName, syncSceneTheme, STATUS, sky, currentHour } from "./theme.js";
import { t } from "./i18n.js";

const clean = (s) => (s ?? "").replace(/^[^\p{L}\p{N}\p{Ps}\p{Pi}]+/u, "").replace(/^\[ [!.] \] /, "").trim();

function tabLabel(tab, lead) {
  const prog = lead?.program?.name;
  const base = tab.named ? tab.name : prog ?? "Terminal";
  if (!lead?.program?.agent) return base;
  const live = clean(lead.title);
  const path = /^[~/]|^[A-Za-z]:\\/.test((lead.title ?? "").replace(/^[^\p{L}\p{N}~/]+/u, ""));
  const telling = live && live !== lead.terminal && live !== prog && !path && !live.includes("@") && live.toLowerCase() !== lead.program.key;
  return (tab.name === prog || !tab.named) && telling ? live : base;
}

function findNode(node, id) {
  if (!node || typeof node !== "object") return null;
  if (node.id === id) return node;
  for (const c of node.children ?? []) {
    const found = findNode(c, id);
    if (found) return found;
  }
  return null;
}

function stopDrag(el) {
  return el.on_mouse_down("left", (_e, cx) => cx.stop_propagation());
}

export class TopBar {
  init(_props, cx) {
    this.width = 2400;
    this.hoveredTab = null;
    this.now = new Date();
    cx.timer.every(30000, (cx) => { this.now = new Date(); cx.notify(); });
  }

  togglePanel(which) {
    const root = layout();
    const panel = findNode(root, "panel");
    const body = findNode(root, "panel-body");
    const current = panel && !panel.hidden ? body?.active : null;
    if (current === which) {
      run("layout.hide", { id: "panel" });
    } else {
      run("layout.select", { stack: "panel-body", child: which });
      run("layout.show", { id: "panel" });
    }
  }

  miniWindow(sc) {
    const h = currentHour();
    const sk = sky(h);
    const night = Boolean(sk.stars);
    const hh = String(this.now.getHours()).padStart(2, "0");
    const mm = String(this.now.getMinutes()).padStart(2, "0");
    return h_flex().flex_none().items_center().gap(6).px(7).h(26).rounded(9)
      .bg(sc.card).border_1().border_color(sc.cardBorder)
      .child(div().relative().w(24).h(16).rounded(4).overflow_hidden().bg(sk.bottom).border_1().border_color(sc.ink)
        .child(div().absolute().left(0).top(0).w_full().h(9).bg(sk.top))
        .child(div().absolute().left(night ? 14 : 5).top(3).size(5).rounded_full().bg(night ? "#f6f0d6" : "#ffe7a0"))
        .when(night, (el) => el.child(div().absolute().left(4).top(4).size(2).rounded_full().bg("#fff7d6"))
          .child(div().absolute().left(9).top(9).size(1.5).rounded_full().bg("#fff7d6"))))
      .child(div().text_size(11).font_bold().text_color(sc.text).child(`${hh}:${mm}`));
  }

  render(_cx) {
    syncSceneTheme();
    const sc = getScene();
    const th = theme();
    const win = window();
    const allSpaces = spaces();
    const activeSpace = allSpaces.find((s) => s.active) ?? allSpaces[0];
    const allPanes = panes();
    const allAgents = agents();
    const tabs = activeSpace?.tabs ?? [];
    const root = layout();
    const panel = findNode(root, "panel");
    const body = findNode(root, "panel-body");
    const activePanel = panel && !panel.hidden ? body?.active : null;

    const working = allAgents.filter((a) => a.status === "working").length;
    const blocked = allAgents.filter((a) => a.status === "blocked").length;
    const done = allAgents.filter((a) => a.status === "done").length;
    const buntingSrc = `mods/moe-desk/scene/${getSceneName()}/bunting.svg`;

    const leftPad = win?.platform === "macos" ? 78 : 10;

    const iconBtn = (id, label, tip, active, onClick) => stopDrag(
      div().id(id).flex_none().h(26).px(8).rounded(8).flex().items_center().gap(4)
        .bg(active ? sc.accent : sc.card).border_1().border_color(active ? sc.accent : sc.cardBorder)
        .text_size(11).font_medium().text_color(active ? "#ffffff" : sc.text)
        .cursor_pointer().hover((s) => s.opacity(0.88)).tooltip(tip)
        .on_click(onClick).child(label),
    );

    const tabPills = tabs.map((tab) => {
      const lead = allPanes.find((p) => p.tab === tab.id && p.program?.agent) ?? allPanes.find((p) => p.tab === tab.id);
      const prog = lead?.program;
      const st = tab.status;
      const showClose = tabs.length > 1 && (tab.active || this.hoveredTab === tab.id);
      return stopDrag(
        h_flex().id(`md-tab-${tab.id}`).flex_none().h(28).max_w(190).px(9).gap(6).items_center().rounded(9)
          .bg(tab.active ? sc.card : sc.wall).border_1().border_color(tab.active ? sc.accent : sc.cardBorder)
          .text_size(11.5).text_color(tab.active ? sc.text : sc.muted).cursor_pointer()
          .hover((s) => s.bg(sc.card))
          .on_hover((h, cx) => {
            if (h) this.hoveredTab = tab.id;
            else if (this.hoveredTab === tab.id) this.hoveredTab = null;
            cx.notify();
          })
          .on_click((e) => {
            if (e.click_count >= 2) run("tab.rename", { id: tab.id });
            else run("tab.select", { id: tab.id });
          })
          .when(Boolean(prog?.icon), (el) => el.child(
            prog.tint ? svg(prog.icon).size(12).flex_none().text_color(tab.active ? sc.text : sc.dim)
              : image(prog.icon).w(12).h(12).flex_none(),
          ))
          .child(div().flex_1().min_w(0).truncate().when(tab.active, (el) => el.font_bold()).child(tabLabel(tab, lead)))
          .when(Boolean(st), (el) => el.child(
            div().size(7).flex_none().rounded_full().bg(STATUS[st] ?? STATUS.idle)
              .when(st === "blocked", (d) => d.loop("opacity", { from: 0.35, to: 1, period: 600 })),
          ))
          .when(showClose, (el) => el.child(
            stopDrag(div().id(`md-tab-x-${tab.id}`).size(15).flex_none().rounded(4).flex().items_center().justify_center()
              .text_size(10).text_color(sc.dim).hover((s) => s.bg(sc.hover).text_color(sc.text))
              .on_click((_e, cx) => { cx.stop_propagation(); run("tab.close", { id: tab.id }); })
              .child("×")),
          )),
      );
    });

    const buntingCount = Math.max(10, Math.ceil(this.width / 56) + 2);

    return div().id("md-topbar").size_full().relative().overflow_hidden().bg(sc.wall)
      .on_size_change((sz, cx) => {
        const z = settings().zoom || 1;
        const w = Math.ceil(sz.width / z);
        if (Math.abs(w - this.width) > 20) { this.width = w; cx.notify(); }
      })
      // Subtle bunting tiled all the way across the top ceiling edge.
      .child(div().absolute().left(0).top(0).w_full().h(10).overflow_hidden().opacity(0.65).flex()
        .children(Array.from({ length: buntingCount }, () => image(buntingSrc).flex_none().w(56).h(11))))
      .child(h_flex().size_full().pl(leftPad).pr(10).pt(6).gap(6).items_center()
        .child(iconBtn("md-sidebar-btn", "☰", t("top.sidebar"), false, () => run("layout.toggle", { id: "sidebar" })))
        .child(h_flex().flex_1().min_w(0).gap(5).items_center().overflow_hidden()
          .children(tabPills)
          .child(stopDrag(
            div().id("md-tab-new").flex_none().size(26).rounded(8).flex().items_center().justify_center()
              .bg(sc.card).border_1().border_color(sc.cardBorder).text_size(14).font_bold().text_color(sc.muted)
              .cursor_pointer().hover((s) => s.text_color(sc.text)).tooltip(t("top.newTab"))
              .on_click(() => run("tab.new", {})).child("+"),
          )))
        .when(working + blocked + done > 0, (el) => el.child(
          stopDrag(h_flex().id("md-status-summary").flex_none().h(26).px(8).gap(8).items_center().rounded(9)
            .bg(sc.card).border_1().border_color(sc.cardBorder).text_size(11).font_bold().cursor_pointer()
            .hover((s) => s.opacity(0.88)).on_click(() => run("agent.next"))
            .when(blocked > 0, (d) => d.child(h_flex().gap(3).items_center().text_color(STATUS.blocked)
              .child(div().size(6).rounded_full().bg(STATUS.blocked)).child(String(blocked))))
            .when(done > 0, (d) => d.child(h_flex().gap(3).items_center().text_color(STATUS.done)
              .child(div().size(6).rounded_full().bg(STATUS.done)).child(String(done))))
            .when(working > 0, (d) => d.child(h_flex().gap(3).items_center().text_color(STATUS.working)
              .child(div().size(6).rounded_full().bg(STATUS.working)).child(String(working))))),
        ))
        .child(this.miniWindow(sc))
        .child(iconBtn("md-files-btn", t("top.files"), t("top.files"), activePanel === "files", () => this.togglePanel("files")))
        .child(iconBtn("md-changes-btn", t("top.changes"), t("top.changes"), activePanel === "changes", () => this.togglePanel("changes")))
        .child(iconBtn("md-settings-btn", "⚙️", t("top.settings"), false, () => openOverlay({
          mod: "moe-desk", props: { role: "settings" }, kind: "popup", at: "pointer", width: 340, height: 335,
        })))
        .when(Boolean(win?.buttons), (el) => el.child(h_flex().flex_none().gap(4).ml(4)
          .child(iconBtn("md-win-min", "—", "Minimize", false, () => run("window.minimize")))
          .child(iconBtn("md-win-max", "□", "Maximize", false, () => run("window.maximize")))
          .child(iconBtn("md-win-close", "×", "Close", false, () => run("window.close"))))));
  }
}
