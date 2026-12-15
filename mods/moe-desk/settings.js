// Settings popup overlay (role: "settings"): switch scene theme (pastel/jirai/gothic),
// language, and preview controls (send idle to lounge, time of day, water break).
import { div } from "gpui-kit";
import { h_flex, v_flex } from "gpui-base";
import { props, closeOverlay, run, layout } from "herdr";
import { getScene, getSceneName, setSceneName, SCENE_NAMES, getDebug, patchDebug } from "./theme.js";
import { t, getLang, setLang, LANGS } from "./i18n.js";

const TIMES = [null, 12, 18, 22];

function findNode(node, id) {
  if (!node || typeof node !== "object") return null;
  if (node.id === id) return node;
  for (const c of node.children ?? []) {
    const found = findNode(c, id);
    if (found) return found;
  }
  return null;
}

function patchNodeSize(node, id, px) {
  if (!node || typeof node !== "object") return node;
  if (node.id === id) return { ...node, size: { px } };
  if (!Array.isArray(node.children)) return node;
  return { ...node, children: node.children.map((c) => patchNodeSize(c, id, px)) };
}

export class SettingsPopup {
  render(_cx) {
    const sc = getScene();
    const curScene = getSceneName();
    const curLang = getLang();
    const dbg = getDebug();
    const curLayout = layout();
    const floorPx = findNode(curLayout, "floor")?.size?.px ?? 92;
    const isCompact = floorPx <= 78;
    const setFloorPx = (px) => {
      if (curLayout && typeof curLayout === "object") {
        run("layout.set", { layout: patchNodeSize(curLayout, "floor", px) });
      }
    };
    const close = () => { if (props()?.overlay) closeOverlay(props().overlay); };

    const chip = (id, label, active, onClick) => div().id(id).h(24).px(8).rounded(7).flex().items_center()
      .bg(active ? sc.accent : sc.wall).border_1().border_color(active ? sc.accent : sc.cardBorder)
      .text_size(11).font_medium().text_color(active ? "#ffffff" : sc.text)
      .cursor_pointer().hover((s) => s.opacity(0.88)).on_click(onClick).child(label);

    return v_flex().id("md-settings").size_full().p(12).gap(10).bg(sc.card).text_color(sc.text)
      .child(h_flex().items_center().justify_between()
        .child(div().text_size(13).font_bold().child(`🎀 ${t("top.settings")}`))
        .child(div().id("md-set-close").px(6).py(2).rounded(6).text_size(11).text_color(sc.dim)
          .cursor_pointer().hover((s) => s.bg(sc.hover)).on_click(close).child("✕")))
      // Scene theme picker (also switches Herdr's terminal theme!)
      .child(v_flex().gap(5)
        .child(div().text_size(10.5).font_bold().text_color(sc.muted).child(t("settings.scene")))
        .child(h_flex().gap(5).children(SCENE_NAMES.map((name) =>
          chip(`md-sc-${name}`, t(`scene.${name}`), curScene === name, () => setSceneName(name)),
        ))))
      // Language picker
      .child(v_flex().gap(5)
        .child(div().text_size(10.5).font_bold().text_color(sc.muted).child(t("settings.lang")))
        .child(h_flex().gap(5).children(Object.keys(LANGS).map((code) =>
          chip(`md-lg-${code}`, LANGS[code], curLang === code, () => setLang(code)),
        ))))
      // Desk height picker
      .child(v_flex().gap(5)
        .child(div().text_size(10.5).font_bold().text_color(sc.muted).child(t("settings.deskSize")))
        .child(h_flex().gap(5)
          .child(chip("md-sz-cozy", t("settings.cozy"), !isCompact, () => setFloorPx(92)))
          .child(chip("md-sz-compact", t("settings.compact"), isCompact, () => setFloorPx(72)))))
      // Preview & quick controls
      .child(v_flex().gap(5)
        .child(div().text_size(10.5).font_bold().text_color(sc.muted).child(t("settings.preview")))
        .child(h_flex().gap(5).flex_wrap()
          .child(chip("md-dbg-lounge", `${dbg.forceLounge ? "☑" : "☐"} ${t("settings.forceLounge")}`, Boolean(dbg.forceLounge),
            () => patchDebug({ forceLounge: !dbg.forceLounge })))
          .child(chip("md-dbg-time", `${t("settings.time")}: ${t(`time.${dbg.hour ?? "auto"}`)}`, dbg.hour != null, () => {
            const idx = Math.max(0, TIMES.indexOf(dbg.hour ?? null));
            patchDebug({ hour: TIMES[(idx + 1) % TIMES.length] });
          }))
          .child(chip("md-dbg-water", t("settings.water"), false, () => patchDebug({ water: Date.now() })))
          .child(chip("md-dbg-party", t("settings.party"), false, () => patchDebug({ party: Date.now() })))
          .child(chip("md-switch-layout", t("top.layout"), false, () => { close(); run("layout.switch"); }))));
  }
}
