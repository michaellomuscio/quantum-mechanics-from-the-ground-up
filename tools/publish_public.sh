#!/bin/zsh
# Publish a clean snapshot of the course to the public GitHub repo. The private history in this repo is never pushed:
# the snapshot is taken from HEAD, the earlier 48-lesson draft is left out, and the built site goes in docs/ for Pages.
#   tools/publish_public.sh "commit message"      (run tools/release_v2.sh first so dist2/ is current)
set -euo pipefail
cd "${0:A:h}/.."
PUB="${PUB:-$HOME/projects/quantum-mechanics-from-the-ground-up}"
REPO="${REPO:-michaellomuscio/quantum-mechanics-from-the-ground-up}"
MSG="${1:-Update the course}"

[ -z "$(git status --porcelain)" ] || { echo "commit first: the snapshot is taken from HEAD"; exit 1; }
[ -f dist2/local/index.html ] && [ -d dist2/artifact/audio ] || { echo "build first: tools/release_v2.sh"; exit 1; }

TMP=$(mktemp -d)
git archive HEAD | tar -x -C "$TMP"
rm -rf "$TMP/content" "$TMP/dev.html" "$TMP/audio"           # edition 1, kept private
mkdir -p "$TMP/docs/audio"
cp dist2/local/index.html "$TMP/docs/index.html"             # the whole site in one page
cp dist2/artifact/audio/*.mp4 "$TMP/docs/audio/"             # compact narration (HE-AAC)
touch "$TMP/docs/.nojekyll"

mkdir -p "$PUB"
rsync -a --delete --exclude .git "$TMP/" "$PUB/"
rm -rf "$TMP"
cd "$PUB"
[ -d .git ] || { git init -q -b main; git remote add origin "https://github.com/$REPO.git"; }
git add -A
if git diff --cached --quiet; then echo "nothing changed"; exit 0; fi
git commit -q -m "$MSG"
git push -u origin main
du -sh .git docs | awk '{print "public repo " $2 ": " $1}'
