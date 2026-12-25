#!/bin/bash
# tools/tile.sh <out.jpg> <columns> <picture ...>  Puts pictures on one sheet, in order.
out=$1; cols=$2; shift 2; n=$#; rows=$(( (n + cols - 1) / cols )); d=$(mktemp -d); i=0
for f in "$@"; do ln -s "$(cd "$(dirname "$f")" && pwd)/$(basename "$f")" "$d/$(printf %03d $i).jpg"; i=$((i + 1)); done
ffmpeg -loglevel error -y -framerate 1 -i "$d/%03d.jpg" -vf "scale=640:-1,tile=${cols}x${rows}:padding=6" -frames:v 1 -q:v 3 "$out"
rm -r "$d"
