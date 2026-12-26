#!/usr/bin/env bash
# bootstrap.sh — one command to make the studio runnable on a fresh machine.
#
#   bash tools/bootstrap.sh
#
# Installs: npm deps (@resvg/resvg-js) + a private ffmpeg via imageio-ffmpeg.
# No root, no apt, no browser download. Safe to re-run.
set -euo pipefail
cd "$(dirname "$0")/.."

say() { printf '\n\033[1m%s\033[0m\n' "$*"; }

say "1/4 · node"
node -e 'const [a,b]=process.versions.node.split(".").map(Number); if(a<20) {console.error("node >= 20 required, found "+process.versions.node); process.exit(1)}; console.log("   node "+process.versions.node+" ✓")'

say "2/4 · studio dependencies"
(cd studio && npm install --no-audit --no-fund)
echo "   @resvg/resvg-js installed ✓"

say "3/4 · ffmpeg"
if command -v ffmpeg >/dev/null 2>&1; then
  echo "   system ffmpeg: $(ffmpeg -version | head -1)"
else
  python3 -m venv .venv
  ./.venv/bin/pip install --quiet --upgrade pip
  ./.venv/bin/pip install --quiet imageio-ffmpeg
  echo "   private ffmpeg via imageio-ffmpeg ✓ (.venv)"
fi

say "4/4 · doctor"
node studio/cli.mjs doctor

cat <<'EOF'

Next steps
  node studio/cli.mjs render studio/scenes/demo.mjs --out renders/demo.mp4
  node studio/cli.mjs still  studio/scenes/demo.mjs --time 6 --out renders/still.png
  node studio/cli.mjs check
EOF
