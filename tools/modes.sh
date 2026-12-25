#!/bin/bash
# tools/modes.sh [map]  The four parts of tools/modes.mjs at the same time.
cd "$(dirname "$0")/.."; m=${1:-valley}; t=$(mktemp -d)
for p in menu shop trip arrive; do tools/slot.sh node tools/modes.mjs $m shots/modes $p > "$t/$p" 2>&1 & done; wait
for p in menu shop trip arrive; do echo "== $p"; /bin/cat "$t/$p" | cut -c1-240; done
