#!/bin/bash
# tools/sheet.sh <mapId> <prefix> [every]  Puts every nth autopilot frame of a map on one sheet: shots/progress/<mapId>-route.jpg
cd "$(dirname "$0")/.."
ffmpeg -loglevel error -y -framerate 1 -start_number 0 -i "shots/$1/$2-%d.jpg" -vf "select='not(mod(n,${3:-4}))',scale=640:-1,tile=3x4:padding=6" -frames:v 1 -q:v 3 "shots/progress/$1-route.jpg"
