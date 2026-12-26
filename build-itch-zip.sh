#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
mkdir -p dist
rm -f dist/tapak-slap-rush-itch.zip
zip -r dist/tapak-slap-rush-itch.zip index.html style.css game.js logic.js assets/logo.png >/dev/null
unzip -l dist/tapak-slap-rush-itch.zip
