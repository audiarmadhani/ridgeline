#!/bin/bash
# tools/routes.sh <out folder> [seconds between frames] [maps]  Drives the maps, each cut into three parts that run side by side, and prints how each went.
# CARS="r1t lc250 ..." gives the maps different vehicles, in order. WHOLE=1 drives each map in one go, which also carries mud, winch and checkpoints across the cuts.
cd "$(dirname "$0")/.."; out=$1; mkdir -p "$out"; cars=($CARS); maps=${3:-valley forest jungle snow desert}; i=0; [ -n "$WHOLE" ] && n=1 || n=3
for m in $maps; do
  for p in $(seq $n); do CAR=${cars[$i]} tools/slot.sh node tools/route.mjs $m "$out/$m-$p" "${2:-0}" "{\"part\":[$p,$n]}" > "$out/$m-$p.log" 2>&1 & done
  i=$((i + 1))
done
wait
for m in $maps; do for p in $(seq $n); do echo "$m $p/$n: $(tail -1 "$out/$m-$p.log")"; grep -h "STUCK\|ROLLED\|gave up\|backed\|rror" "$out/$m-$p.log" | head -6 | cut -c1-180; done; done
