# Adding a vehicle

Two files in `src/vehicles/<id>/`: `spec.ts` (a `Spec`) and `model.ts` (`() => Parts`). Read `types.ts` first, then `wagon/`, `rig.ts`, and the wagon's
geometry in `src/truck/` (`body.ts`, `chassis.ts`, `wheel.ts`, `cargo.ts`, `dims.ts`). That model is the quality bar. The garage finds new folders by itself.

**Tools.** `src/truck/geo.ts` is the whole modelling kit: draw flat outlines (`poly`, `rect`, `circle`), give them thickness and a bevel with `panel`
(holes allowed), lay them on a side of the car with `onSide/onFront/onRear/onTop`, plus `lathe`, `rod`, `tube`, `bend`, `box`; `kit.both` mirrors.
`gloss` 0 is matte, 0.5 paint, 1 chrome. `head: true` glows with the headlights, `tail: true` with lamps and brakes.
`buildWheel` in `src/truck/wheel.ts` gives the tyre in any size; with `disc: false` you add your own rim. `buildAxle` is the default live axle.
Do not edit shared files (`src/truck`, `rig.ts`, `types.ts`); if one is in your way, copy the function into your folder and say so in your report.

**Look.** Stylised but unmistakable: the real proportions, crisp panel gaps, a soft bevel on every edge, flat colours, no textures. Silhouette first, then the details
people recognise it by, then wear and personality (a jerry can, a rolled tarp, a spade), different from the wagon's luggage. No badges, logos, brand names or
readable text anywhere on the model. Seen mostly from behind and above at about 12 m, so roof, tail and load bed matter as much as the face. Interior: seats, dash and wheel visible through the glass.
Colours for vertices come from `hex` in `src/look/palette.ts` and `colors` in `dims.ts`, or your own hex values in the same muted, warm family.

**The workshop.** The player can change paint, bumpers, wheels, lamps, roof load and accessories. So `model.ts` exports `(paint: Paint) => Parts`, and:
- Use `paint.main` and `paint.second` for painted panels, never a fixed colour. List four to six schemes in `spec.paints`, the first is the default.
- `body` holds no bumpers, no roof rack, no luggage, no snorkel and no extra lamps. It must look finished without them: no holes, no floating brackets. The winch goes with the front bumper.
- Your own versions of those go in `bumperFront`, `bumperRear`, `roof` and `gear`. By default the vehicle shows them all, so they still make its first impression.
- Fill in `mounts` exactly (see `types.ts`): shared steel bumpers, light bars, racks, tents, awnings, snorkels and can holders are placed from those numbers.
- `mounts.spots` is where a driving lamp stands on your own front bumper. Set it unless the bumper is as deep as the workshop's.
- `roof` and `gear` get the fitted setup: keep long loads clear of roof lamps, and leave out what `fitted` replaces.
- Another part of the shared code may lift the body a few centimetres over bigger tyres. You need not do anything for that.

**Must hold.**
- Origin on the ground midway between the axles, front is -Z, wheels at `±track, radius, ±axle`.
- Wheels move up by `bump` and down by `droop` and the front ones steer by `lock`: they may not cut through arches, body or bumpers.
- No open undersides or see-through gaps from any angle, including below the horizon.
- Under 70k triangles all in, at most 14 draws.
- `half`, `front`, `rear`, `roof` and `hull` match the model. Hull points sit on real corners. Belly points as high as the real underbody.

**Check yourself** (dev server already runs on 5317; never start, stop or restart it, never kill processes you did not start):
- `node tools/shot.mjs "/viewer.html?asset=garage&car=<id>&az=215&el=12&dist=11&y=0.95&fov=28" shots/<id>/x.png 1280 720` for the turntable. `az` 0 looks at the tail, 180 at the nose, 90 at the right side.
  Extra flags: `flex=0.2` (articulation), `bump=0.2`, `steer=0.6`, `mud=0.7`, `lights=1`, `brake=1`, `night=1`. The console prints triangles and draws.
- `node tools/shot.mjs "/?map=valley&car=<id>&chase=1" ...` in the game. `node tools/drive.mjs '{"map":"desert","car":"<id>","steps":[{"t":4,"throttle":1,"shot":1}]}' shots/<id>/d` to drive it.
- `CAR=<id> node tools/route.mjs <map> shots/<id>/route 0` must say LOOKOUT REACHED on all five maps (valley forest jungle snow desert) with no rollovers and preferably no resets. Tune `spec.ts` if not.
- `CAR=<id> node tools/physics.mjs valley` should show no tree passed through and nothing thrown up.
- `node tools/setups.mjs <id> shots/<id>/setups.jpg` draws it in five workshop setups, front and back (`DIST=14` steps back). Nothing may float, sink in or poke through; fix `mounts` if it does.
- `npx tsc --noEmit` clean for your folder.
Look at your screenshots from at least eight angles and fix what looks wrong before you report. Compare with what you know of the real vehicle, feature by feature.
