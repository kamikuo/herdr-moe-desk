# Moe Desk

A full-window anime office layout for [Herdr](https://herdr.dev) — sibling project to [herdr-moe-office](https://github.com/kamikuo/herdr-moe-office).

Every live terminal pane sits inside a giant monitor standing right above its own desk, with coworkers walking between their desks and the sidebar breakroom.

![Moe Desk](preview.png)

## Features

- **Giant monitors right above each desk**:
  - Every pane has a sleek 5px monitor bezel, a personal-colored bottom chin (muted Morandi tone matching each coworker's hair color, neutral dark for plain shells), and a slim monitor stand resting directly on the tabletop.
  - Dragging split dividers moves every desk and stand in real time.
  - **Vertical splits (`split-down`)**: reconstructs the split layout so each upper monitor gets a tall rear stand rising from its desk behind the lower monitor and emerging cleanly through the 14px gap straight into the upper bezel.
  - Sitting coworkers' heads naturally overlap the bottom edge of their monitor without clipping.
- **Coworkers appear only where agents run**:
  - **Plain terminal**: clean empty desk with a warm desk lamp (occasionally visited by the office cat for a nap).
  - **Working**: coworker sits at her desk typing with her 2 signature desk trinkets; live sub-agents sit beside her on stools as interns.
  - **Blocked**: stands and waves (`!`); after 5 minutes cries `Help!!` with a flashing pink chin.
  - **Done**: cheers with hearts and sparkles until focused.
  - **Walking animations**: new or returning agents walk in from the left; long-idle agents (5 min+) walk left (`☕`) to the sidebar Breakroom; closed agents carry a moving box out; graduating interns bow and walk out.
- **Sidebar Spaces + Mini Breakroom**:
  - **Spaces list**: grouped by local and remote machines, showing live status-posed headshots of every running agent on the right of each space row (click an avatar to jump directly to her pane).
  - **Mini Breakroom**: live sky window, couch, water cooler, hourly hydration reminder, strolling between couch and cooler, urgent (`blocked` / `done`) agents from other tabs waving at the doorway, and tea-time cake deliveries when 3 agents finish within 5 minutes (or trigger from ⚙️). Toggle to a compact Agent List with one click.
- **Top bar & Settings (⚙️)**:
  - Ceiling bunting tiled across the full window, folder-style tabs, live mini sky clock, Files / Changes drawer toggles, and Settings for Scene (`Pastel`, `Jirai-kei`, `Gothic` dark mode — syncs both office art and terminal colors), Language (`English`, `繁體中文`, `日本語`), Desk height (`Cozy` / `Compact`), and preview triggers.
- **Bottom status bar**: workspace status + optional `quota` mod slot.

## Install

```sh
git clone https://github.com/kamikuo/herdr-moe-desk.git
cd herdr-moe-desk
./install.sh
herdr-app do layout.switch '{"name":"moe-desk"}'
```

> **Note:** The bottom status bar includes a slot for the `quota` mod (`layouts/moe-desk.json`). If you don't use `quota`, you can remove the `status-quota` block from `~/.config/herdr-app/layouts/moe-desk.json`.

## Privacy

- Runs no external programs and never goes online.
- Shares character assignment memory (`moe-office.cast` in `localStorage`) with [herdr-moe-office](https://github.com/kamikuo/herdr-moe-office), so agents keep the same look across both mods.
