#!/bin/bash
# tools/slot.sh <command...>  Runs a command once the one slot is free, so parallel work never floods the CPU with browsers.
cd "$(dirname "$0")/.."; mkdir -p /tmp/ridgeline-slots
while :; do for s in 1; do
  d=/tmp/ridgeline-slots/$s
  if mkdir "$d" 2>/dev/null; then echo $$ > "$d/pid"; trap 'rm -rf "$d"' EXIT; nice -n 5 "$@"; exit $?; fi
  p=$(cat "$d/pid" 2>/dev/null); [ -n "$p" ] && ! kill -0 "$p" 2>/dev/null && rm -rf "$d"
done; sleep $((2 + RANDOM % 3)); done
