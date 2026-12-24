# Making a map

The game is about reaching a fire lookout. You can see it from the start, you find your own way up, and arriving lights its beacon.
Difficulty is relaxed: obstacles look dramatic, but a careful player gets through on the first or second try.

Read `types.ts` (the contract), `valley/` (a finished map) and `ScatterKit` in `src/world/scatter.ts`.

## Rules
- A map lives in `src/maps/<id>/`: `map.ts`, `scatter.ts`, and any helper files. Change nothing outside it.
- `map.ts` and the helpers it imports may import only `src/world/noise.ts` and types. `scatter.ts` may import models and `src/world/height.ts`.
- `height()` is called over a million times at load and must stay fast; reject far away features early. It must be continuous out to 9 km.
- The land outside the 1024 m square is scenery: shape a readable, calm skyline. Fog eats everything past a kilometre.
- The engine digs the trail down to `trailGrade` and levels about 4 m of its width. It never fills, so fords stay fords.
- Physics limits: high range climbs about 24 degrees on grass, low range about 35 on dirt and 38 on rock, far less in mud and snow. Sideways, keep the driving line under 14 degrees. A ledge needs 7 m of width, a gap between solids 3.4 m, a hairpin 9 m of radius. Rocks up to 0.4 m can be driven over.
- Soft ground: 0.3 to 0.45 is a proper bog. The belly touches at about 0.45. Keep it nearly level, up to 40 m long, and put something to winch from (a tree or `kit.post(..., true)`) within 25 m of its far side.
- Water deeper than 0.7 m at a ford is too deep.

## The way (rewritten: the old routes were a dull climb up one hill)
The game is SLOW: high range tops out near 20 km/h, low range near 9. Progress is measured in obstacles, not metres. So:
- The way must wind and change its mind: drop to the water, cross it, follow a ledge above it, squeeze between rocks, dive into a hollow, double back on a hairpin, cross
  its own earlier line on a bridge. Climbing is at most half of it. Never more than about 60 m without a bend, an obstacle or a new view. 650 to 950 m in all.
- 10 to 14 `obstacles` per map, of at least 6 kinds, spaced 40 to 80 m, easy ones first, two set pieces that people will talk about, one of them within the first 200 m. Name the ones that matter ("Drowned Log Road") and give a short tip.
- At least three are places where the winch is the natural answer: deep mud, a pool, a steep pitch. The engine plants the posts.
- Physics limits below still hold, and everything must stay passable: careful driver, low range, locked diffs, winch.
- Use the engine's obstacles for the parts it knows; shape the rest (gorges, ledges, slot canyons, river beds, boulder fields) in `height()` and with solid rocks in `scatter.ts`.
- `finds`: three crates, each at the end of a short detour worth seeing (behind a waterfall, on a spit, under an arch).
- Reference pictures of the look and the kind of places: `refs/shots/sheet.jpg` and `refs/*.jpg`. Take ideas and mood, copy nothing.

## Look
Large calm shapes in flat colour, a few hues held together by coloured air. Texture is nearly absent. Shadows are coloured, never grey.
Things stand in groups with open ground between them. Big smooth boulders and trees shape the route.
Every map needs three or four memorable places along its route, each with a different feeling, and a first view that sells it.

## Checks
- `node tools/shot.mjs "/?map=<id>&dpr=1" shots/<id>/open.png 1600 900` opening view. `&cam=x,heightAboveGround,z&look=x,h,z&fov=50` looks from anywhere, `&time=dusk|night`, `&chase=1&at=x,z,heading` behind the truck.
- `node tools/route.mjs <id> shots/<id>/route 25` drives `route` with a careful autopilot and must print LOOKOUT REACHED with 0 rollovers, no resets and at most 2 lines saying STUCK. Add `'{"from":12}'` to start at a waypoint while working.
- Budget: `triangles` under 5.5 M and `calls` under 420 in the opening view, load under about 12 s on a quiet machine.
- `npx tsc --noEmit` has no errors in your folder.
