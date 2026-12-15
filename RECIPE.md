# Moe Desk

A full-window anime office layout for [Herdr](https://herdr.dev): every terminal pane sits inside a giant monitor above its own desk, with a sidebar Spaces + Mini Breakroom and a top ceiling bar.

![Moe Desk](preview.png)

## Layout structure

- `layouts/moe-desk.json`: full-window layout with `topbar` (46px), left `sidebar` (`spaces` + 248px `lounge`), central `stage` (`main` terminal panes with 5px bezel + 32px bottom `chin` header, directly above `floor` strip: 92px Cozy / 72px Compact), collapsible right `panel` (`files` / `changes`), and 28px bottom `status` row.
- `themes/moe-pastel.json`, `themes/moe-jirai.json`, `themes/moe-gothic.json`: matching light/dark terminal & UI themes synced automatically via `layout.set`.
- `mods/moe-desk/`:
  - `main.js`: dispatches layout `props().role` (`top`, `spaces`, `lounge`, `chin`, `floor`, `settings`).
  - `chin.js`: 32px monitor bottom bezel tinted in each agent's muted signature color (WCAG luminance-locked for crisp white text), live status LED/badge, pane action buttons, width reporting via `shared("moe-desk.paneWidths")`, and upper-pane tall stand continuation across vertical split gaps via `Popup`.
  - `floor.js`: seamless office wall/wainscot/floor beneath the monitors, binary split-tree column solver for horizontal/vertical/mixed splits, original-size desks & monitor stands, unclipped `Popup` head overlays so sitting coworkers naturally overlap the monitor's bottom edge, full walking animations (arrival, breakroom commute, moving-box departure, intern graduation), and visiting cat on empty desks.
  - `spaces.js`: local + remote grouped spaces with live status-posed `28×28` rounded-square agent headshots.
  - `lounge.js`: mini breakroom with live sky window, couch/cooler strolling, urgent cross-tab doorway alerts, hourly water reminder, and tea-time cake delivery.
  - `top.js` & `settings.js`: tiled ceiling bunting, folder tabs, mini sky clock, scene/language/desk-height/preview controls.
  - `doll.js`, `theme.js`, `i18n.js`: shared sprite sheets (7 characters × 16 hair colors), scene palettes, and `en` / `zh-TW` / `ja` translations.

## Install

```sh
./install.sh
herdr-app do layout.switch '{"name":"moe-desk"}'
```

## Done when

- `herdr-app check ~/.config/herdr-app/mods/moe-desk` passes.
- Every pane sits in a 5px-bezeled monitor above its own desk; dragging dividers moves desks in lockstep, and vertical splits route upper monitors' tall stands cleanly through the 14px gap.
- Agent monitors tint their chin and stand in each character's personal muted color with crisp white text; hovering a desk highlights its monitor.
- Switching between Pastel, Jirai-kei, and Gothic updates both office art and terminal theme immediately.
