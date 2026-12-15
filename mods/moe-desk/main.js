// Moe Desk: full-window Herdr layout where every live terminal sits inside a thick-bezel
// giant monitor with its original-size anime office desk resting outside on the floor below.
// Dispatches by props().role: "top", "spaces", "lounge", "chin", "floor", or "settings".
import { View } from "gpui-kit";
import { props } from "herdr";
import { TopBar } from "./top.js";
import { SpacesView } from "./spaces.js";
import { LoungeView } from "./lounge.js";
import { MonitorChin } from "./chin.js";
import { FloorStrip } from "./floor.js";
import { SettingsPopup } from "./settings.js";

const ROLES = {
  top: TopBar,
  spaces: SpacesView,
  lounge: LoungeView,
  chin: MonitorChin,
  floor: FloorStrip,
  settings: SettingsPopup,
};

export default class MoeDesk extends View {
  init(_p, cx) {
    const p = props();
    const Role = ROLES[p?.role] ?? MonitorChin;
    this.impl = new Role();
    if (this.impl.init) this.impl.init(p, cx);
  }

  render(cx) {
    return this.impl.render(cx);
  }
}
