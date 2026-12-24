#!/usr/bin/env bash
# Push site-export/ to an Origin repository (create the repo first).
set -euo pipefail
REPO="${1:-nathantendo/zerofanity.github.io}"
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
TMP="$(mktemp -d)"
cleanup() { rm -rf "$TMP"; }
trap cleanup EXIT

cd "$ROOT"
node scripts/export-origin-site.mjs

origin repo clone "$REPO" "$TMP"
rsync -a --delete "$ROOT/site-export/" "$TMP/"
cd "$TMP"
git add -A
if git diff --cached --quiet; then
  echo "No site changes to push."
  exit 0
fi
git commit -m "Update ZerøFanity marketing site"
git push origin HEAD

echo "Pushed to https://origin.cursor.com/${REPO}.git"