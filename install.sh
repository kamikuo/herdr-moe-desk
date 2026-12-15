#!/bin/sh
# Installs Moe Desk (layout, themes, and mod) into Herdr and checks it.
set -e
cd "$(dirname "$0")"
HOME_DIR="${HERDR_APP_HOME:-$HOME/.config/herdr-app}"
mkdir -p "$HOME_DIR/layouts" "$HOME_DIR/themes" "$HOME_DIR/mods"
cp layouts/moe-desk.json "$HOME_DIR/layouts/moe-desk.json"
cp themes/moe-*.json "$HOME_DIR/themes/"
rm -rf "$HOME_DIR/mods/moe-desk"
cp -R mods/moe-desk "$HOME_DIR/mods/moe-desk"
herdr-app check "$HOME_DIR/mods/moe-desk"
