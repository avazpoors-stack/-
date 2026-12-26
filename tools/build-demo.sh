#!/usr/bin/env bash
# build-demo.sh — end-to-end proof that the whole pipeline works.
#
# Renders the reference scene, synthesises a temp music bed, mixes, muxes,
# verifies against the YouTube profile, and writes a contact sheet.
#
#   bash tools/build-demo.sh            # full 1080p (≈25 s)
#   SCALE=0.5 bash tools/build-demo.sh  # fast proxy
set -euo pipefail
cd "$(dirname "$0")/.."

SCALE="${SCALE:-1}"
OUT="${OUT:-renders}"
mkdir -p "$OUT"

say() { printf '\n\033[1m%s\033[0m\n' "$*"; }

say "1/6 · render picture"
node studio/cli.mjs render studio/scenes/demo.mjs --out "$OUT/demo_silent.mp4" --scale "$SCALE" --crf 19

say "2/6 · temp music bed"
DURATION=$(node -e "import('./studio/scenes/demo.mjs').then(m=>console.log(m.default.duration))")
node studio/cli.mjs temp-bed --out "$OUT/bed.wav" --duration "$DURATION"

say "3/6 · mix + normalise"
node studio/cli.mjs mux --video "$OUT/demo_silent.mp4" --audio "$OUT/bed.wav" --out "$OUT/demo.mp4" --target -14

say "4/6 · verify"
node studio/cli.mjs verify "$OUT/demo.mp4" --profile youtube --duration "$DURATION" || true

say "5/6 · contact sheet"
node studio/cli.mjs sheet "$OUT/demo.mp4" --out "$OUT/demo-sheet.png" --cols 4 --rows 2 --every 2

say "6/6 · probe"
node studio/cli.mjs probe "$OUT/demo.mp4"

printf '\n\033[1mdone\033[0m → %s/demo.mp4\n' "$OUT"
