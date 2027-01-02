# Thunder Shift showcase design

> **The showcase film was removed on 2026-12-30** at the owner's request: its Garage button, V key,
> chapters, code panel and sounds. The first five sections below describe it for the record.
> The car materials it introduced stay in the game, and everything from "The same car on the road"
> onward still applies.

## Intent

A roughly 49 second film, opened from the Garage, that takes the player's own car apart
layer by layer. It gives players a reason to admire their car and something worth recording.

## What the player sees

Eleven chapters in a sunlit concrete garage, matching the reference the owner supplied:

1. **Layered car paint:** bare metal, primer, colour, flake, pearl, clear coat, water.
2. **Mesh and normals:** wireframe with the real polygon count, then surface directions.
3. **Albedo and roughness**
4. **Global illumination:** direct light only, then with bounce light.
5. **Render passes:** wire, clay, normal, albedo, roughness, direct and final in slanted strips.
6. **Full render**
7. **Refraction and reflection:** the headlight.
8. **Metal flakes and clear coat:** paint in close-up.
9. **Normal and bump maps:** tyre ribs and lettering.
10. **Anisotropic reflection:** wheel and brake disc.
11. **Final:** the car's name.

A panel shows the shader code that is drawing the picture, taken from the running source. It can
be switched off, and it is left out on screens too small to read it.

Tap pauses, drag orbits, a quick flick or the arrow keys change look, and Escape or the
close button returns to the Garage. Sound is made in code, is timed to each layer and follows
the sound setting.

## Constraints and non-goals

- Works in portrait and landscape, with fewer light samples and lower resolution on slow devices.
- Racing, story, saves and prices do not change.
- It runs live in WebGL. Reflection, refraction and bounce light are
  approximated, not path traced, so the sixth chapter is called Full render, not Path tracing.
- Without WebGL, the Garage shows a message instead of opening the showcase.

## Approaches

- **Garage showcase with its own renderer (chosen):** closest to the reference and cannot slow a race.
- **Upgrade the in-race car shader:** always visible, but costs frame time in every race.
- **Pre-rendered video:** best image quality, but cannot show the player's own car and paint.

## Builder's calls

- Soft shadows come from 15 (or 8) depth views plus one for the sun,
  rendered once when the showcase opens.
- A slow drag orbits and a fast flick changes layer, so the two gestures do not collide.
- Controls fade during playback so recordings stay clean. The close button stays faintly visible.

## The same car on the road

The showcase car is now the car that is driven, in menus, races and story scenes.

- **One source of materials.** `carToolGL` and `carSkinGL` hold every car material. Both the showcase shader and the road shader (`roadCarFS`) include that text, so they cannot drift apart.
- **Light comes from the place.** On the road the skin is lit by the level's sun, shadow, sky, captured street, street lamps and police lights instead of studio panels. Damage, dirt, rain and hot brakes still apply.
- **Baked openness.** `bakeShade` renders depth from fifteen directions once per body and stores one number per vertex. Half of each body is mirrored with inward normals, so both sides of a surface are tested.
- **Other cars.** Police, traffic and rivals use the same shader above the lowest quality setting. The player's car always uses it.
- **Fallback.** If a device cannot compile the road shader, the earlier car shader draws and the game continues. Mirrors and the depth pass keep the earlier shader for speed.
- **Limits.** Reflections are approximations, not traced rays. Frame rate has only been compared with software rendering.

Tests: `tests/web/thunder-shift-road-car.test.mjs`.

## Rounder bodies, six more cars and easier driving

- **Round corners.** `finishBody` bends the square ends of every body: corners sweep back, nose and tail lips roll over. It then averages the normals of neighbouring faces. Grilles, intakes and lamps lie on the curved surface instead of on flat plates.
- **Six original cars.** Marut GT, Vajra V12, Garud S, Naag E, Agni RX and Dhruva LM are described by numbers in `bodies`. They cover the usual arcade classes (street coupe, wedge supercar, wide coupe, electric, rally hatch, endurance). Names, shapes and light signatures are our own; no real car or other game's car is copied. Old saves keep their cars and gain these.
- **Auto driving.** `cfg.helper` is Off, Easy (default) or Full. Easy handles gas, braking, lane holding and hazards. Full also spends nitro. Anything the player presses wins.
- **Story captions.** Radio messages are a narrow caption in the left margin under the race figures, clear of the road and the buttons.

Tests: `tests/web/thunder-shift-driving.test.mjs`.

## Smooth on phones, more real places

- **Light copy.** Shadows, road reflections, bounce light and motion vectors draw `homeCar.lite` (about 9k triangles) instead of the full car (about 125k).
- **Skip the unseen.** Every pass tests a bounding sphere per road section against its own view or shadow volume (`inSight`). A test compares pictures with and without it.
- **Auto graphics.** `cfg.autoGfx` is the default. `pacing` averages real frame times during a race and moves through `gfxSteps` (detail level plus resolution). It aims for at least 47 frames per second, remembers the step, and gives detail back when the screen itself runs at 30 Hz. Phones start at Balanced. Setup still offers Mobile, Balanced and Full HD.
- **Facades.** Windows follow the wall direction, in three styles chosen from the building colour, with sills, blinds, tilted panes and lit rooms. Detail fades to its average before it can shimmer.
- **Ground and rock.** Slabs on pavements, worn road paint, dry asphalt by day, damp patches at dusk, sediment bands and relit relief on cliffs, plants in the canyon.
- **Paint.** Lower panels receive less sky light and the clear coat reflects a little more.

Tests: `tests/web/thunder-shift-phone.test.mjs`.

## Cars closer to real ones

Each technique of the reference film, checked against the car on the road:

- **Paint.** Flakes face up, so the colour is bright head on and darker at an angle, and tinted lacquer deepens with path length. Pearl is weaker, because it turned yellow paint green. Reflections are limited so that sunlit panels keep their colour instead of turning white.
- **Carbon** is satin, so splitters and sills no longer shine white.
- **Headlamps** have a curved clear cover (material 2.25), drawn in the glass pass. **Tail lamps** have a prism plate behind the red lens that shifts with the eye.
- **Bodywork.** Shoulder line and lower door crease pressed into the sides, louvres set into the panels, continuous pillars and trim, flush door handles. Loose rods, dive planes and thin lines on the doors are gone. Mid-engined cars have a gloss black roof.
- **Cabin.** A black floor reaches the glass, seats and wheel follow each car's roof, and a driver with a helmet sits on the right.
- **Cost.** Triangles per frame are unchanged at every graphics level, because shadows, mirrors and reflections still use the light copy.

Tests: `tests/web/thunder-shift-car-detail.test.mjs`.

## Graphics that fit every device

- **Measured first start.** The first start on a phone or computer times real frames behind the loading screen (`gfxMeasure`, at most about a second on slow machines) and `pickStep` chooses the highest step that leaves room for a race. The result is kept in the local save with the name of the graphics chip and is measured again on another device.
- **Eight steps.** They run from 540 pixels wide to Full HD. The lowest one also rests bounce light, contact shade, glow and motion blur. Fast phones may now go above Balanced; devices with little memory stop earlier.
- **Always watching.** Story scenes adapt as races do. A step that proved too slow is tried again once per race. Menus on capable devices move at 30 frames per second instead of 20.
- **Auto for everyone.** Older saves are switched to Auto once. Setup shows the current level and can still fix one.
- **Edge smoothing** now runs at every level, where it matters most at low resolution.
- **Limit.** Real phones and graphics chips have not been tested, only software rendering and simulated frame times.

## Truer cars and maps

- **Road.** Asphalt has chips of real size. Noon dries it completely, golden hour leaves water only in the hollows, night rain is unchanged. A dry road mirrors nothing, so noon skips the second drawing of the world.
- **Distance.** Haze is thinner and takes the colour of the sky behind it. The bay has two ranges of green hills instead of flat blue shapes.
- **Canyon.** Cliffs are smooth, eroded tables, walls and domes with ledges, stains and fallen blocks. The rock photo is no longer bent, which had made it look like wood. Shadows step off the surface by one shadow pixel, which removes the woven pattern on sunlit walls.
- **Streets.** Leaf trees with round crowns, fuller palms in olive green, buildings in stone, brick and concrete colours with a street level and balconies. Neon strips do not glow in daylight.
- **Car bodies.** Nose and tail turn the corner and meet the sides without a step. Lamps, vents and grilles are laid on that surface (`lay`). The rear bumper rises toward the wheels, so the tyres show. Splitter, exhausts and light lines have believable sizes, the plate is white, and tail lamps light the road only in the dark.
- **Cost.** Triangles per frame against the version before: 9 to 14% fewer at noon, about the same otherwise, 7% more in the canyon at dusk and night. At the lowest level a frame took 3% (Sunset Bay, dusk) to 6% (Neon Port, night) longer in software rendering, so its resolution went from .56 to .54.

## Roadside life, road wear and film colour

OpenMontage was the guide for this round. It makes videos, not game graphics, so nothing of its code or models is in the game (its licence is AGPL-3.0, and its free model kits are cartoon-like). Used from it: the quality rules for 3D worlds (large, middle and small detail; no big object that reads as a bare box; many kinds of things) and its colour grading tool, run on real game frames to choose a look.

- **Things at the roadside** (`dress`). Parked cars, vans and lorries, containers, cafe tables under parasols, benches, bins, bus shelters, newspaper boxes, road signs, power lines, cacti, boulders, boats and quay cranes. Each claims its place (`claim`), so nothing stands inside a house or on the road.
- **Side streets** at the crossings of Iron Harbor are asphalt with kerbs and parking bays.
- **Road wear.** Repaired patches, black tyre marks, drains at the kerb and leaves at the edge, in the road shader. Off at the lowest level.
- **Lacquer.** The colour no longer turns green or violet at the edges, white stays white, flakes fade with distance, and panels reflect a clean sweep of sky above a dark road.
- **Film colour** (`filmPrint`). Blacks a little lifted, whites a little held back, warm by day and at dusk, neutral at night. Chosen from six graded versions of the same frames.
- **Cost.** Roadside things are drawn within 92, 150 or 230 m depending on the level, and are left out of far shadows and reflections. Triangles per frame rise by 2 to 17%. At the lowest level a frame took 1 to 4% longer in software rendering, so its resolution went from .54 to .53. Not measured on a real phone.

## Android and Windows apps

- **One game, two thin apps** in `games/thunder-shift/apps`: an APK around Android's WebView and an EXE around Edge WebView2. Both carry the page inside and need no internet. Its README covers building, signing and testing.
- **Old browsers.** The page avoids syntax newer than Chrome 83, so a phone from 2020 with an old WebView starts it.
- **Title as a picture.** The logo with its soft shadow is drawn once per screen size and copied after that. The Android 14 emulator's browser lost the word THUNDER when it was drawn in every frame.
- **A canvas that dies.** The Android 14 emulator's browser sometimes swaps in a canvas on which nothing shows,
  with no error: buttons over a black world. The game reads one pixel after a change, then ever more rarely,
  and asks for a new canvas in the same frame when it is transparent. The emulator test now measures the
  brightness of the world itself, because the buttons alone looked fine.
- **Limit.** Checked on Windows Server 2025 and on Android 11 and 14 emulators, all without a graphics chip. Speed on real phones and computers is not measured.

## Old Market, the look test

Phase 1 of `games/thunder-shift/THUNDER_SHIFT.md`: one street at night in rain, one car, full reflections. The game keeps its own engine; every older mode is unchanged.

- **Where.** Home screen, button OLD MARKET, or the address with `#old-market`. It is route 4 inside the engine but not one of `courses`, and `cfg` gets the old choices back on leaving. `save()` never stores the street.
- **Street** (`marketPath`, `oldMarket`). 315 m along z with two bends that hide the far end. It joins its own start, so driving never stops. Fourteen house designs from one kit (`house`), an open tea stall, narrow alleys, nine lamps 35 m apart.
- **Pictures** (`marketData`). Seventeen scanned surfaces, fifteen photographed windows, doors and shutters, and drawn signs in five WebP sheets, 1.9 MB. Sources are in `CREDITS.md`.
- **Light** (`bakeStreet`). At start, every corner of the street collects the light of the lamps near it, with shadows from houses, awnings and balconies, plus its main direction, so scanned relief still catches the light. The car gets the eight nearest lamps live (`lampsNear`).
- **Wet ground** (`marketFS`). A second drawing of the street from below the road is sharp in puddles and drawn out into streaks on rough stone. The fastest level keeps it at a small size; only the emergency step drops it.
- **Air** (`mistFS`). Halos at lamps, steam from drains, drops landing near the car, and storm cloud lit by the town instead of a moon.
- **Camera.** 62 degrees slow, 78 at top speed.
- **Cost.** Small parts stop being drawn at 46 m, middle ones at 80 m (`byGrade`). In software rendering a frame took 10 to 35% less time than Sunset Bay in rain, depending on the level. Real graphics chips have not been measured; the street shows its own frame rate at the top left.
- **Stand-ins.** The storm-grey car is the Marut GT body until the owner supplies a model. People, dogs and scooters are built in code. Sounds are the older ones.

## Old Market, driving

Phase 2 of `games/thunder-shift/THUNDER_SHIFT.md`: the whole loop, four story cars, physics, camera and engine sound. Finished when one lap is fun without rivals and each car feels different. It replaces the 315 m street of Phase 1; every older mode is unchanged.

- **Loop** (`lap`, `marketLay`, `marketPath`). 2100 m, 60 places of 35 m, filled by 20 different stretches (`tileSet`): gate, covered bazaar, red shutter before the third corner, railway bridge, bends and corners. A stretch is built once and drawn at several places with other wall colours, lit windows and road marks. The plan's z axis runs the other way round from the engine's.
- **Opening.** `marketOpen(car)` builds the loop in steps and shows how far it is; nothing else is drawn meanwhile. Without a car it shows the car screen first. `marketFree` drops it when the graphics chip is lost.
- **Cars** (`storyCars`, `carStep`). One rigid body on four tyres that share grip between turning and driving, with load transfer, gears and body movement. Only the list differs between cars. Bodies 12 to 14 are used nowhere else; `size` draws a car smaller, `plain` leaves out racing parts.

| Car | Top speed | 0 to 100 | Easy lap | Character |
|---|---|---|---|---|
| Monsoon | 330 km/h | 3.1 s | 59 s | four driven wheels, little lean, sharp |
| Silver coupe | 255 km/h | 5.2 s | 66 s | rear wheels, steps out under gas or handbrake |
| Blue hatchback | 185 km/h | 8.5 s | 75 s | front wheels, light, runs wide |
| Delivery van | 150 km/h | 12.5 s | 83 s | tall, leans most, slow gears |

- **Help** (`marketDrive`). Easy follows `raceLine`, a smooth line worked out once, and slows for bends by itself; the player's steering moves the car off that line, and gas or brake keys always win. The other levels keep the older settings. Walls take speed but never stop the car for good; a car that stays stuck is put back in its lane.
- **Camera** (`marketCamera`). 62 degrees slow, 78 fast. Five views; the bonnet view shows the real bonnet and drops on the lens. No view leaves the street.
- **Sound** (`voices`, `engineLoop`, `marketSound`). Four loops per car, each with gas and lift-off, blended by engine speed and load; gear changes per car; tyres on wet stone, deeper water, rain on the roof, a street echo. `puddle` repeats the shader's water on the processor, so the rush comes where water is drawn.
- **Screen.** Clock from 3:40 a.m., lap, best lap per car, speed, small round map. M shows the whole loop, L the lights, C the views, Space the handbrake, Shift the boost. The frame rate moved to the pause screen.
- **Saved.** `cfg.oldMarket` (best laps) and `cfg.storyCar`; garage choices come back on leaving.
- **Stand-ins.** All four car bodies, all sounds, people, dogs and scooters.

## Varuna Bay, the city

Phase 3 of `games/thunder-shift/THUNDER_SHIFT.md`: all roads, six zones, twelve story places, loading in blocks. Finished when the car can go from the East toll plaza to the lighthouse and on to the city line with no loading screen, holes or floating objects. Missions, traffic, police and saving follow in later phases. Old Market's own mode and every older mode are unchanged.

- **Plan of the roads** (`net`, `buildNet`). Thirteen roads as lists of points two metres apart, with height, bend and bank. `outside(x,z)` tells how far a place lies outside everything a car can use; junctions, yards and solid things are all part of that one answer, so walls, ground and houses follow the same line. The plan's z axis runs the other way round from the engine's.

| Road | Plan | Built |
|---|---|---|
| Freight Highway | 6.3 km | 6.61 km, with 220 m past the toll plaza |
| Cloud Pass to the tea stall | 4.2 km, nine hairpins, 260 m | 3.98 km, nine hairpins, 250 m; city line at 4.27 km, the road ends at 4.61 km |
| Neon Mile | 1.8 km | 1.87 km |
| Ring Road | 1.7 km | 1.75 km |
| Sea Link | 2.3 km | 2.54 km |
| Breakwater Road | 1.7 km | 1.69 km |
| Old Market loop | 2.1 km | 2.10 km, the same stretches as in Phase 2 |
| Mill Road, Dock Road, Bay Street, Garage Lane | two lanes | .77, 1.16, .38 and .50 km |
| Kitchen Lane, the underpass | not given | .20 and .06 km, so that both places can be driven to |

- **Blocks** (`tiles`, `makeTile`, `stream`). About 500 pieces, 60 m of road each with the houses on both sides, instead of squares of 250 m: a piece then belongs to one road and is ready sooner. Helper threads build them from the page's own script (`helperSource`), the nearest and those on the way ahead first; one finished part per frame goes to the graphics card. Radius 215, 300 or 370 m by graphics level. Behind it stands a simple copy of the whole city (`buildFar`) with its lamps. Without helper threads the page builds the pieces itself.
- **Drawing order.** Near pieces from front to back, then the simple land, so hidden ground costs nothing. The land beyond 560 m is drawn first with its own depth range.
- **Weather by place** (`skies`, `weather`). Fog, rain and wind differ by zone: clear bay, thick cloud from 62 to 226 m on the pass, dry above it. No rain falls under the railway bridge or the toll roof.
- **The way ahead** (`way`, `extend`, `choose`). One line in the car's lane, always 900 m long. Steering before a junction picks the next road on that side; a place chosen on the large map picks the roads by itself (`costTo`). A car that turns round keeps to its side of the middle barrier until the next junction.
- **Walls** (`cityWalls`, `solid`, `midway`). Yard objects such as containers, lorries and tables are boxes listed in `buildYards`. A test builds the pieces and looks for ground under every metre of road and for anything standing on a road without a box.
- **Rescue.** Sea, behind a wall or stuck: back on the last road within two seconds.
- **Map.** The large map with the twelve places came earlier than planned (Phase 4), because choosing a road needs it. It marks the way but gives no mission.
- **Stand-ins.** The opening span of the bridge does not move. Trucks, scooters, parked cars and people do not move. The car park roof on Neon Mile cannot be driven on. The highway ends in the dark behind blocks after the toll plaza, and the pass behind blocks after the city line. All sounds are worked out in code.

## The story engine

Phase 4 of `games/thunder-shift/THUNDER_SHIFT.md`: mission files, voices, subtitles, the 3:00 clock, the map, saving. Finished when every voice file exists and mission 1 plays from start to end. Rivals, police and missions 0 and 2 to 6 follow in Phase 5. The home button VARUNA BAY opens the story; Old Market and every older mode are unchanged.

- **Where the story lives.** Only in data, never in the code: `data/world.json` (twelve places, seven chapters with their weather), `data/missions/m00.json` to `m25.json`, `data/voice.json` (cast and 202 lines) and `audio/voice/*.mp3`. `node scripts/pack-story.mjs` writes them into `index.html` between two marks; `--check` says whether the page is up to date. A test compares every line with the plan.
- **A mission file** holds what the plan asks for, plus `limit` in seconds, `teach` (hints for keys and for touch), `scenes` (shots with camera, target, lens and lines, measured from a place) and `ready`. All 26 files are complete as data; only m01 has `ready`, and the light of m02 says that it comes with the next update.
- **The runner** (`tale`). `drive` counts time and way, `due` decides when a line is said, `win`, `lose`, `finish`. The parts of later phases answer through `T.events`. The car stands still while a card or a scene is on (`holds`), and the pieces of road at the next place are built meanwhile (`ahead`), so a scene never shows a hole.
- **Mission 1.** 4.98 km on the built roads instead of 4.8. Light rain, blue hatchback, 2:45 to 3:00 in 225 seconds. Easy driving without a hand on the wheel arrives after 2 min 23 s, at 2:54. Two scenes, 10 and 20 seconds, both can be skipped; it is saved before they start. The drive goes on where the second one ends.
- **Voices.** Made on this computer with Kokoro-82M: 202 files, 9 min 39 s, 2.9 MB. Speech recognition heard every file and its words were compared with the plan. Radio is 300 to 3400 Hz, slightly overdriven, with a click at both ends; Static is also four semitones lower with quiet hiss; the garage and the underpass have an echo. While someone talks, music goes down 8 dB and engines 4 dB. Free lines never come twice in five minutes and never over another line.
- **Subtitles.** On by default, with the speaker's name, at the top between clock and map, two lines at most, so the road stays free. Settings has Voices and Subtitles.
- **Clock** (`T.clock`). One minute of the night is 15 seconds. Free driving runs from 2:30 to 4:30 and starts again; a mission sets its own hour, and scenes and pauses stop it. The clock is gold from 3:00 to 3:40. From 3:00 the radio and the far sounds are quieter; at 3:40 one siren is heard everywhere.
- **The light** (`beam`). White, over the start of the next mission, seen from the whole city, with a mark on both maps. Driving through it starts the mission.
- **Saving** (`cfg.tale`). Missions done, hour, car and place, after a mission, on leaving and every time the game saves. A damaged save starts the story again instead of failing. "Story from the start" asks twice.
- **Cost.** The page grew from 10.8 to 14.8 MB. In software rendering a frame takes as long as in Phase 3; opening the city takes about half a second more.
- **Stand-ins.** The voices are clear but do not act much; a better recording with the same name replaces one. People have no moving faces or hands. Bash and Pip stand still. All four cars and all sounds other than voices are stand-ins as before.

## The prologue and chapter 1

Phase 5 of `games/thunder-shift/THUNDER_SHIFT.md`: missions 0 to 6, rivals, police, the first cutscenes. Finished when somebody who has not read the plan can finish it alone. Checked by a driver that never touches a key: with easy driving it finishes every mission from the prologue to the silver coupe, races after three tries at most. Old modes are unchanged.

- **Races** (`race`). A mission with `course` is driven along one laid line; `grid`, `gates`, `laps`, `rivals` and `marks` come from its file. Grid with a slow camera, three, two, one, places and laps at the top left, two soft lamps at the finish. No arrows on the road.

| Mission | Built | Player who only steers | With boost |
|---|---|---|---|
| 0 The Bridge | 3.3 km from Neon Mile, truck at the first tower | the accident comes after about 41 s | the same |
| 1 The First Drive | as in Phase 4 | arrives | arrives |
| 2 First Thunder | two laps, five others, 4.2 km | 5th of 6, third on the next try | 1st to 3rd |
| 3 Learn the Rain | twelve gates in 3.9 km, 3:00 | 2:00 | 1:57 |
| 4 Biscuit, No. 8 | two laps the other way round | loses by 10 m twice, then wins | wins by 50 to 90 m |
| 5 Shift Over | 180 s, then 10 s out of sight | free after 5:00 to 6:30, because the police slowly fall back | free after 3:25, hiding with lights off |
| 6 Tick and Tock, No. 7 | 3.3 km to the lighthouse and back | wins | six of eight ways of using it win at once, the others lose by 2 m and win on the third try |

- **Other cars** (`crew`). The physics of the player (`carStep`), one mind for all: look ahead on the racing line, brake for the bend, keep a hand's width from the next car. Biscuit cuts inside; the twins hold the player back and change places at the four cranes; Zero never makes a mistake. Under pressure for four seconds the others brake late and run wide. Catch-up help is 6 % at most. After a lost race the others are 1.5 % slower at the next try, 6 % at most, and catch up less; the panel says to use the boost if it was hardly used.
- **Police** (`law`). They see 120 m, less with lights off, never through houses. Heat rises after 30, 75, 130 and 190 seconds: two cars that box in, roadblocks with a gap, spikes and interceptors, Inspector D'Souza. Out of sight, a search of ten seconds. Four seconds at a standstill beside them is an arrest; outside a mission the drive goes on a few streets away. Patrols come after mission 5, not between 3:00 and 3:40. Money is part of Phase 10, so an arrest costs none yet. When a car stands where the camera would be, the camera rises over it.
- **The accident** (`fall`). At 1294 m of the Sea Link the page takes the wheel: the lorry without lights, the swerve past it, the wall, slow motion from the water, black at the impact, rain alone, the title, two years later. The truck never touches the car, and nothing in the picture says who did. The broken wall exists only in this mission (`era`).
- **Scenes.** `message` is a drawing made on a second small canvas (`still`): bench, hands, cracked phone. `m04_key`: two bonnets and a steaming food box in front of Biscuit's Kitchen. `silver_coupe`: eyes open, and Pip's car stands before the garage. All can be skipped; the mission is saved before.
- **Music** (`song`). Drums and notes worked out in code and placed on sixteen steps to the bar by a clock that looks 0.3 s ahead. Races 140 beats a minute and three layers, 146 on the last lap. The prologue has its own tune, for mission 25 to bring back. A chase is hand drums from 150 to 174 beats a minute with the heat; out of sight only a pulse is left. Nothing plays on black. Free driving stays almost silent.
- **Repaired on the way.** Scene cameras stood still in the running game since Phase 4; a test now watches the page's own loop. A line that answers another is heard before a scene begins. The street lamps' light in the water was a white patch when seen from the surface.
- **Cost.** The page grew by 0.1 MB. Free driving takes as long per frame as in Phase 4; five cars right ahead add about 3 %. A step of the whole race takes 0.1 to 0.2 ms.
- **Changed numbers.** m00: 3.3 km, and Monsoon rolls at 112 km/h from the first second. m03: 3.9 km. m04 to m06: rival speeds as in `world.json`. Police: speeding is noticed above 105 km/h in the streets, 165 on wide roads.
- **Not there yet.** The light night traffic of the plan (20 to 40 ordinary cars near the player, four models). The streets hold rivals and police only.
- **Stand-ins.** All cars of rivals and police, the lorry, the hands and the bench in the message, the people at the garage and in the kitchen, all sounds, the computer voices.

## Chapter 2, Trucks Without Lights

Phase 6 of `games/thunder-shift/THUNDER_SHIFT.md`: missions 7 to 11, fog, trucks, the drag race. Finished when all five can be won and lost correctly. `tests/web/thunder-shift-chapter2.test.mjs` wins and loses each of them. Chapter 1, free driving and the old modes are unchanged.

- **Special rules** (`night`). All five run on built roads with the race engine of Phase 5. The mission file says what is different: `truck`, `ram`, `drag`, `fog`, `soft`.

| Mission | Built | How it is won | How it is lost |
|---|---|---|---|
| 7 Follow the Dark | 1.86 km, a lorry without lamps with its own table of speeds | stay 25 to 80 m behind it, to the empty checkpoint | nearer than 25 m or farther than 80 m for a few seconds |
| 8 The Tea Stall at the Top | 3.95 km up Cloud Pass | at the top within 3:00; a player who only steers needs about 2:26 | time runs out |
| 9 Duchess, No. 6 | 3.92 km down in thick fog | first at the highway; she brakes early for bends | second. A driver who presses nothing loses once, then wins |
| 10 Marsh's Drivers | 6.2 km, three cars that ram | arrive; a red arrow says from where, moving aside avoids it | the car is at 0 % |
| 11 Hammer, No. 5 | best of three over the straight, gears by hand | change gear in the green and use boost | two runs lost |

- **Fair play.** After a lost try everything is a little softer, up to the fourth. With easy driving the car keeps behind the truck, but reacts late, so brake and boost still matter. Rams never come together. Veer never rams back.
- **Gears.** Space, or the button Gear in place of Handbrake. The green lies between 86 and 98.5 % of the red line. A clean change is quick and pushes for 0.9 s; at the limit the car changes by itself, slowly.
- **Scenes.** `empty_post`, the checkpoint with nobody in it; `summit`, Duchess with her flask; `m11_key`, Hammer says what the trucks carry while one passes.
- **Repaired on the way.** The light at the foot of Cloud Pass was only noticed from the pass itself; now also from the highway beside it.
- **Changed numbers.** Lengths: 1.86, 3.95, 3.92 and 6.2 km instead of 1.9, 4.2, 4.2 and 6.3. Speeds and strength of Duchess, Hammer and the rams as in `world.json`.
- **Stand-ins.** The cars of Duchess, Hammer and Marsh's drivers, the lorry, all people (no moving faces or hands), all sounds, the computer voices. Night traffic is still missing.

## Chapter 3, Burned

Phase 7 of `games/thunder-shift/THUNDER_SHIFT.md`: missions 12 to 16, drift scoring, the garage fire. Finished when the garage stays burned in free driving after mission 16. `tests/web/thunder-shift-chapter3.test.mjs` wins and loses each mission and looks at the garage afterwards. Everything before is unchanged.

- **Special rules** (`tempest`). The mission file says what is different: `drift`, `battle`, `gates`, `ghost`, `fire`, `leap`, `before`.

| Mission | Built | How it is won | How it is lost |
|---|---|---|---|
| 12 Go Live | the bay road up and down, 2:30 | 50,000 points: hold Drift and steer from side to side | time runs out |
| 13 Neon, No. 4 | three rounds of 60 s, Neon a few metres ahead | more points in two rounds | two rounds lost; whoever only holds Drift loses at first |
| 14 Blind Spot | 9.9 km, six camera poles | past each at over 200 km/h, within 5:00 | one camera too slow, or time. No camera ever flashes |
| 15 The Professor, No. 3 | 9.0 km round the city, 3:30 | faster than the ghost's 3:30; he passes after 46 s without a sound and touches nobody | his time is up |
| 16 Burned | 2.8 km from the garage to the pier, four cars that push from behind | arrive; the last metres are a film: across the yard, a jump out, the car goes into the bay | the car is at 0 % |

- **The drift.** While Drift is held in 12 and 13 the car follows the road and its nose hangs up to 38 degrees to the side. Steering swings it over. The tyres of the driving model take over when the button is let go. Points are speed times angle; a chain counts up to four times and breaks at a wall, a car, or after 1.2 s without a drift. Outside these two missions the button is the handbrake as before.
- **The fire.** Seen in a rear mirror that appears for this mission in landscape, and as light on the lane. A scene comes before the drive (`before`); a second try starts at the wheel.
- **The garage.** One tile of the city has a second state. It is chosen from the save, so it also holds after a restart of the game. Playing mission 16 again shows the garage whole.
- **Lightning.** In this chapter, every 9 to 24 s, with thunder worked out in code. Much weaker when the device asks for less motion.
- **Scenes.** `marsh_watches`, a drawn room where a man from behind watches pictures that were kept from the player's own drive; `neon_video`, the bridge as it was that night, as a reflection in a window and then as film; `bash_confesses`; `pier`.
- **Fair play.** After a lost try 12 and 13 give more points, 14 asks for 5 km/h less, the ghost takes 2 s longer, the pushes cost less, up to the fourth.
- **Repaired on the way.** In front of the container pier there was land where the sea belongs. The container ship lies 28 m farther along the quay, and one piece of the kerb is missing, where the car goes through. No rain falls inside the garage in scenes.
- **Changed numbers.** Mission 15 is 9.0 km instead of 7.8, because the built loop is longer; his 3:30 stay. Mission 14 is 9.9 km instead of 9.7, 16 is 2.8 km instead of 3.0. Two of the cameras stand on the Neon Mile only 100 m apart, because the car needs the rest of the road to be fast again after the ring road.
- **Stand-ins.** The cars of Neon, the Professor and Marsh's drivers, all people (no moving faces or hands), the drawn room, fire, thunder and all sounds, the computer voices. Night traffic is still missing.

## Chapter 4, Monsoon

The rain has stopped. The streets stand under water, the sky is grey. `dawn.js` keeps the light and the water, `foley.js` the sounds of things. Missions, places, lines and pictures of the scenes are data as before.

| Mission | What | Won | Lost |
|---|---|---|---|
| 17 Borrowed Keys | 2.6 km from Biscuit's kitchen to the end of the Neon Mile, in the food van against four racers | first place | second or worse. Without Boost the van loses |
| 18 What Bash Kept | the Sea Link at 5:40, no clock, no opponent | arrive | cannot be lost |
| 19 Head On | 4:00 against Inspector D'Souza alone, any road | the four minutes are over | four seconds at a standstill beside her |
| 20 Badge, No. 2 | 6.2 km from the toll plaza to the harbour gate; after 20 s three police cars come, for the player only | before Badge | behind Badge, or arrested. A computer driver who only holds Boost won 22 of 27 first tries, without Boost 1 of 8 |
| 21 Static | 3.3 km from the kitchen to the lighthouse in 2:15, three cars that push | arrive | time, or the car is at 0 % |

- **Dawn and flood.** `dawn` and `flood` in the chapter: two numbers that the road, the sky, the sea, the mist and the cars read. Mission 18 asks for full daylight. Puddles are deeper and hold the wheels a little, at most about 1.5 m/s of speed per second at 144 km/h. Every other chapter and mode has both at 0 and looks as before.
- **The reveal.** It has to work with closed eyes: a car door, gravel, the sea, an iron door that shuts the sea out, 22 steps on iron while the hiss of a radio grows, three on wood, a line in Static's voice that turns into another voice halfway, the click of the radio, a chair, a stick, a dragged foot. The test `who Static is can be heard with closed eyes` holds this order, and that the words on the screen say "Static" until the voice has changed.
- **The disguise.** Tara's own recording, four semitones lower with the radio in front of it, made in the page while the game runs (`foley.shifted`). In mission 21 it slips once on the road (`mask: slips`) and comes off in the tower (`mask: off`).
- **Scenes.** `van_keys`, `finish_line` (the six beaten ones on the pavement), `under_the_cover`, `siren_off`, `m21_key`. New words for shots: `path` and `looks` (a camera that walks), `sounds`, `steps`, `bed`, `siren`, `start`. New for people: `pose`, `walk`, `shots`. A figure is always seen from behind, from the side or far away.
- **The cloth.** A sheet laid over the real shape of Monsoon, read from her body, and pulled off along her length.
- **New places.** Bash's lock-up on a small quay beside the first metres of the Sea Link, and the inside of the lighthouse, which stands by itself under the rock where nobody drives.
- **Police that keep up.** `hunt` and `chief` in a mission: they know where the player is, and drive faster while they are far. Chases outside these missions are unchanged. In a race a patrol car that holds the player at a crawl for a second and a half gives way for three seconds (`ease`).
- **Fair play.** As in chapter 3, 17, 20 and 21 get a little easier after each lost try, up to the fourth.
- **Changed numbers.** Mission 17 is 2.6 km instead of 2.7, 20 is 6.2 km instead of 6.3. The four racers in 17 drive at 76 % and at most 113 km/h, or nobody could beat them with a van.
- **Stand-ins.** The car of Badge, all people (no moving faces or hands), the crowd's cheer, the piano, all sounds, the computer voices. Night traffic is still missing.

## Chapter 5, The Last Shift, and the ending

Phase 9 of `games/thunder-shift/THUNDER_SHIFT.md`: missions 22 to 25, the cyclone, five trucks, the bridge jump, the credits. Finished when 22 to 24 play as one night with no menu between them. `tests/web/thunder-shift-chapter5.test.mjs` wins and loses them and watches that no menu opens. `last.js` (`finale`) holds the rules, `gale.js` (`squall`) the weather.

| Mission | Built | How it is won | How it is lost |
|---|---|---|---|
| 22 Zero, No. 1 | 17.2 km, Old Market, Cloud Pass, Sea Link, without a break | first at the place where Tara fell | second. Without Boost the race is lost |
| 23 Eight Names, One Road | five trucks on five roads | 1, 2 and 5: stay right behind until the rivals block the road. 3: push from the right while Hammer leans on it. 4: brake in front of it | a truck gets away |
| 24 The Bridge Again | 5.6 km from the docks, a gap of 30 m in the bridge | over the gap at 200 km/h or more, then get in front of Marsh and hold the brake | slower than that, too far behind, or Marsh reaches the end |
| 25 Forty Minutes | 6.3 km to the city line, the credits over the road | arrive | cannot be lost |

- **One night.** `stages` in a mission file: each has its own road, clock, target and lines. From one to the next, and from 22 to 24, the picture only goes dark for a moment. The game remembers the last stage (`tale.save.stage`), so nobody drives 17 km twice.
- **The cyclone.** Low fast clouds, spray across the long bridge, gusts from the other side, and power cuts: lamps and windows go dark for 6 to 10 s and come back with one blink. Mission 25 is the one clear night, with a moon.
- **The jump.** The road before the gap is lifted, the camera moves behind and to the side, the fall is a little slower than life. Marsh lands hard and can only do 146 km/h afterwards.
- **Marsh.** While the player brakes in front of him his car loses strength and does not get it back. A long press of the brake is enough, whoever only follows loses him.
- **The wall.** After mission 25 the eight names under the bridge are painted over and only the rule is left. The cars of Zero, Badge, the Professor, Neon, Hammer, Duchess, Tick and Biscuit can be chosen, and police are on the road all night.
- **Clock.** In 22 to 25 it follows the way, not the seconds, so it is 3:40 at the city line for a slow and a fast driver.
- **Fair play.** As before, everything gets a little easier after each lost try, up to the fourth.
- **Changed numbers.** The jump asks for 200 km/h, and 4 km/h less after each lost try.
- **Stand-ins.** The cars of Zero and Marsh, the ship, all people (no moving faces or hands), all sounds and the music, the computer voices. Night traffic came with Phase 10.

## The finish: voice notes, street races, upgrades, traffic

Phase 10, the last one: finished when the whole game can be played from the first drive to the city line without an error on High and Low. Everything here is data in the `bay` part of `data/world.json`; `bay.js` holds the rules. `tests/web/thunder-shift-finish.test.mjs` checks it.

- **Money.** A mission pays 200 and 40 more for each one after it, once. An arrest costs a tenth of the money, at least 100 and at most 1 500, never more than there is.
- **Upgrades.** Three levels each for engine (power +6, +12, +18 %), tyres (grip +3, +6, +9 %), brakes (+8, +16, +25 %) and Boost (burns 10, 20, 30 % slower and fills faster). They belong to the driver, not to the car, and the other drivers' cars never get them. All twelve cost 24 400.
- **Street races.** Old Market, Harbour, Freight Highway, Cloud Pass, Neon Mile, Sea Link, each at a golden light on the road and as often as one likes, after mission 2. First gets the prize, second half, third a quarter. The rivals drive cars like the player's, a little weaker (0.85). From 3:00 to 3:40 the prize is double and there are no police; outside it, and all night after mission 25, a patrol joins after 16 seconds.
- **Voice notes.** Eight phones lie at the edge of the road and give a blue light. Driving past slowly is enough. They can be heard again from the pause menu. The last one is there only after mission 21.
- **Traffic.** 20, 28 or 36 cars near the player on Low, Medium and High, 8 on Cloud Pass, none in missions, races or the cyclone. They keep their lane and their speed; a car that is hit becomes a real body and stays behind. Easy driving stays behind a slow car and passes when the other lane is free. It can be switched off in Settings.
- **Pages.** Upgrades, races and voice notes hang in the pause menu, and fit an upright phone. A gamepad starts a street race with Y, the keyboard with Enter.
- **Changed numbers.** The Harbour phone lies at the fence of the pavement and the one of the car park in front of the car park on Neon Mile, because the roof cannot be driven on. The race on Sea Link runs on to Neon Mile, 3.7 km.
- **Repaired.** In mission 23 the second truck never counted as stopped when it was played right after the first; the floodlights of the dock cranes ended in a hard line on the road.
- **Not used then.** Pip's line for a long jump: free driving got its jumps with 1.0.14.
- **Stand-ins that stay.** All cars, people (no moving faces or hands), sounds and music are made in code, the voices are computer voices, the four traffic cars are simple shapes.

## Care: version 1.0.14

After the plan was complete the game was checked against the game skills in this repository (game feel, audio, saving, interface, playtest) and six gaps were closed. `tests/web/thunder-shift-care.test.mjs` checks them.

- **Two copies of the save.** The spare one (`apextide.offline.4.spare`) follows after every finished mission and otherwise at most once a minute, without the ghost laps. A save that cannot be read is replaced by it and kept aside as `.damaged`; a single damaged value falls back to its default.
- **Sound levels.** All sounds, music, voices, engine and effects: 100, 75, 50, 25 % or off. Every sound now runs through one desk (`bus`), with a limiter at the end.
- **Shakes and flashes.** Full or Soft. Until it is touched the setting of the phone or computer counts.
- **Subtitles.** Off, On, or Large (1.4 times).
- **Play again.** Every finished mission can be driven again from the pause menu. The story is put aside meanwhile (`tale.back`): nothing is paid, nothing moves on, and money, car, clock and place are as before afterwards, also when the game is closed in the middle. "Story from the start" is now called Start over.
- **Three ramps.** On Neon Mile (one) and Freight Highway (two), in the lane next to the middle of the road, only in free driving. The place of each is data (`ramps` in `data/world.json`). Easy driving never drives onto one by itself; whoever chooses that lane flies 38 m from a slow start and about 70 m at 160 km/h. The longest jump is kept, and Pip has something to say from 30 m on. Traffic changes lanes before a ramp.

## Open world and driving by hand: version 1.0.15

Asked for: go anywhere on the map, and no automatic driving. `tests/web/thunder-shift-open-world.test.mjs` checks both.

- **The player drives.** "Auto driving" and "Auto gas" start off, and older saves lose them once (`cfg.handOn`). Both can be switched on again in Setup. "Steering assist" still catches slides but no longer turns the wheel along the road unless Auto gas is on. The first two missions begin with a hint for the gas (`"hand": true` in their `teach`).
- **Free drive.** A new button on the home screen opens the city at once, without a mission first. The next mission waits in its light.
- **Off the road.** In free driving (`wild`, not in missions, races or scenes) the edge of the road is no wall any more. What stops the car is what stands there: the houses (their boxes come from the helper thread that places them), trees, lamp posts, people, parked trucks, billboards, rails, the sea wall and the water. The wheels follow the drawn slope beside each road. Soft ground has 80 % of the grip and brakes a little. The car is only put back when it is stuck for four seconds.
- **The highway rail** has an opening of 26 m every 260 m on each side.
- **The map.** Any spot can be touched: the way there is shown, a second touch removes the mark. A spot in the water moves to the closest road. The coast on the large map is now drawn with all its points; before it was cut too coarsely.
- **Found on the way.** The box of a house had lost its angle (`s` was overwritten by the distance along the road), so trees could be planted inside houses. Trees now keep clear. The layout of the houses is unchanged.
- **What stays closed.** The hills north of the highway (only Cloud Pass itself), the bridge, the houses of Old Market and all interiors. The blocks far behind the roads are simple boxes with windows; they were made to be seen from the road.

## One world and the large map: version 1.0.16

Asked for: all maps as one world, a very realistic map, mark a place and see on the map where to drive. `tests/web/thunder-shift-one-world.test.mjs` checks it.

- **One world.** The four old circuits lie in Varuna Bay now, as districts with houses, lamps, wet roads and their own look: Sunset Bay (palms, small hotels), Copper Pass (trees, boulders), Neon Port (towers), Iron Harbor (sheds, containers). They keep the shape of the circuit, with softer hills and flat junctions. Eight new roads join them to the city: Beach Road, Shore Lane, Copper Road, Tower Lane, Port Road, Dockside Lane, Iron Road, Harbor Lane (these names are new; the plan has none for them). Old Market was part of the city before. In missions nobody is led over the new roads, so their courses are unchanged.
- **The large map** (`atlas`). The land is painted once by the helper thread as a picture from above: sea by depth, shore, meadows, woods, hills lit from the north-west, town. Over it come the roof and shadow of every house from the real layout, the roads by rank and their names. Drag, wheel or two fingers move and grow it; + and - and "where am I" are buttons; keys: arrows, +, -, Enter, Esc. The drive waits while it is open.
- **Marks.** A touch on any spot, place or district sets the mark. The map stays, shows the way and its length, and DRIVE closes it. `districts` in `data/world.json` holds the six district names.
- **On the way.** A small card at the top names the next turn, its distance and its road, or says "Turn round" when the other direction is more than 400 m shorter. A marker stands over the goal, the round map shows the line in the same blue. None of it in missions.
- **Home screen.** FREE DRIVE is now OPEN WORLD. The separate Old Market laps stay as MARKET LAPS. PURSUIT and OUTRUN still ran on the old separate circuits in this version (see 1.0.17).
- **Changed numbers.** The second hill of Freight Highway (6 000 m road, from 4 300 m) ends at 5 200 m instead of 5 760 m, because Iron Road joins at 5 411 m.
- **Repaired.** A mark was lost silently when the player steered near a junction (since 1.0.15); it stays now until it is reached or removed. The camera climbed over the car at kerbs and on slopes in free driving. A covered parked car could stand in a junction.
- **Speed.** Houses and streets the haze has swallowed are no longer drawn: 17 to 29 % fewer triangles in the wide views, with no visible difference in the pictures compared.

## PURSUIT and OUTRUN in the open city: version 1.0.17

Asked for: join PURSUIT and OUTRUN to the open world. `tests/web/thunder-shift-runs.test.mjs` checks it. The code is one part (`spree`), all places, times and points are data (`runs` in `data/world.json`).

- **Both are free driving with a purpose.** Every road, yard and shortcut of Varuna Bay may be used. The map, the blue line and the turn card of 1.0.16 lead to the exit or the next checkpoint, a blue column of light stands over it. The police are those of the story, with roadblocks and spikes. Story light, street races and phones are hidden meanwhile.
- **PURSUIT.** Reach the exit in time. Six runs of 1.8 to 4.3 km: Old Market to the toll plaza, Neon Mile to the depot, Sunset Bay to the lighthouse, Neon Port to Cloud Pass, Toll plaza to Iron Harbor, Copper Pass to the highway. The best time of each run and level is kept. NEXT RUN goes on to the following one.
- **OUTRUN.** 44 checkpoints lie over the whole city; the next one is chosen at random among those 450 to 1 050 m away by road (or the closest to that), never one of the last nine (at the end of a dead end an older one may come again). Each gives time by its distance, a little less every time. Score: one point a metre, 250 a checkpoint, 400 a wrecked patrol car, 50 a near miss.
- **Levels.** Rookie, Pro and Expert (Setup, Patrols) change the time, the number of patrols and the highest heat (3, 4, 5).
- **Takedowns.** A patrol car takes damage when the player brings the speed, much more with Boost. Two or three hard hits wreck it: it spins out, smokes and stays behind, Boost is refilled a little. Only here; in the story the police cannot be wrecked.
- **The end** is the exit, the clock, or an arrest (four seconds standing still beside a patrol car). There is no damage meter in the city.
- **Money.** Both pay a little into the purse of the city (250 to 500 for an escape). Missions, clock and place of the story are not touched.
- **Where.** The two buttons on the home screen, or RACES in the pause menu of free driving. Setup, Place still offers the four closed circuits with the old rules (roadblock gaps, pick-ups, EMP, damage), and the garage starts them as TRACK PURSUIT and TRACK OUTRUN, because the garage cars belong to the circuits.
- **Repaired.** Easy driving could stay behind a wrecked car for ever; it now pushes past. It also braked too late for a slower car in a bend; it now looks along the road instead of straight ahead (24 stretches of 70 seconds: never more than two light touches). On an upright phone the prizes of the street races lay under "After mission 2".
- **Speed.** Same places, 1.0.16 against 1.0.17: no measurable difference in any of the four views, at Low and High.

## Garage cars in the city, new bodies, clear controls, a visible blow: version 1.0.18

Asked for: drive the garage cars in the open world; direction buttons so that any place can be reached; another shape for the cars; more sports cars; find the stutters; show properly how the truck hits the car. `tests/web/thunder-shift-garage-city.test.mjs` checks it.

- **Garage to city.** OPEN WORLD in the garage opens Varuna Bay with the chosen car, in its paint, with its wheels, spoiler and upgrades. All garage cars also stand in the list of cars of the city (pages with arrows), and in PURSUIT and OUTRUN. Story missions still put the player into the car of the mission; afterwards the garage car is back.
- **Six new cars:** Surya F6 (rear engine, flat six), Meru T6 (saloon-based coupe), Cheetah V10, Hamsa V8 (long bonnet), Airavat W16, Toofan VX. Eighteen in all. They follow kinds of sports cars, not models: no real make, name, badge or exact shape is used.
- **New shapes.** All twelve older bodies were reshaped: roof, glass and pillars are one skin, sharper creases, real wheel height, side openings for mid-engine cars, new lamps, mirrors and seals. The cars of the story have the new roof too.
- **Controls.** Left and right at the left thumb; Gas (up) above Brake (down) at the right thumb, which becomes Reverse when the car stands; Boost and Handbrake beside them. The same places upright, sideways and on the circuits. Reverse now reaches 40 km/h (11 m/s) and starts after 0.1 s.
- **The blow on the bridge (prologue).** About 1.3 seconds of slow picture from outside, low beside the wall: the dark cab fills one side, the car is thrown against the stone, with a burst of light, sparks, pieces of bodywork and spray. Then the old camera for the wall and the fall. Who drove stays hidden, as the plan demands. Changed numbers: the truck stands 1.7 m closer to the wall (`x` 2.05 to .35 in `m00`). The box of every lorry for contacts is now as long as the lorry looks (13.84 m, not 15.8 m), so contact happens where it is seen.
- **Hits elsewhere.** Hard contact with another car or a lorry throws sparks and shards at the point of contact.
- **Stutters found and removed.**
  - The test for a dead Android canvas stopped the graphics chip every 16 seconds for as long as the game ran. It now gets rarer for good.
  - The first close look at each kind of car in the traffic built its body and its baked shade during the drive. Traffic and police cars are now made behind the loading picture; for all others the shade is worked out in slices of about two milliseconds.
  - The next car in the garage took 175 ms to answer on the test computer, now 13 ms: a light form stands there at once, the full one follows when the finger rests.
- **Speed.** Same four places, 1.0.17 against 1.0.18: within 2 % at Low and High.

## Clear toll lanes and finished fronts: version 1.0.19

Asked for: the toll plaza pillar stands between camera and car; the front of every car looks unfinished. `tests/web/thunder-shift-front.test.mjs` checks both.

- **Toll plaza.** The ten roof pillars stood in the driving lanes (x ±10.2 and ±21 m, five metres before and behind the booths). They now stand on the islands (x 0, ±11.85, ±22.65 m, 6.3 m before and behind). Nothing between 0.6 and 4.2 m height stands in any of the eight lanes.
- **Headlamps** were flat plates on the nose. They are larger and sweep back over the wing, with a black frame, bright rails, bigger lenses and light strips under clear glass.
- **Grilles and side openings** have a raised collar with the mesh lying deep behind it, and different bars: upright blades, thin or bright crossbars, plain mesh. The Meru T6 has one pointed grille instead of two.
- **Bumper and bonnet.** A dark skirt joins the bumper to a splitter that follows its curve (before, a wide loose tray). The bonnet shows its shut line all round. Every car wears a SHIFT plate in front.
- **Repaired.** Two small black gaps between nose and bonnet, in all shapes since the first ones.
- **Cost.** About 2 % more corners in the full model, 6 % fewer in the light copy used for other cars.

## The story opens cars and districts, marked roads, ten new cars: version 1.0.20

Asked for: missions that open cars and new parts of the map, a world that changes with it; roads with dividers, because the player could not see where the road goes; the ten cars of a PDF as models, and the older cars in the same manner. `tests/web/thunder-shift-opens.test.mjs` checks it.

- **What opens when** is data (`unlocks` in `data/world.json`). Four cars are there from the start (Pavan S3, Raijin S, Tempest V8, Agni RX); each of 24 missions opens one more. Seven districts open after missions 2, 3, 4, 8, 10, 13 and 14: Sunset Bay, Neon Mile with Ring Road, Copper Pass, Cloud Pass, Neon Port, Iron Harbor, Sea Link. Old Market, the docks, the mill and Freight Highway are always open.
- **In the world.** Red and white barriers with lamps close a road that is not open yet, and say which mission opens it. Afterwards they are gone and an arch with lights marks the way in. Traffic, the blue line, the free runs and the street races keep to open roads. Whoever ends a mission inside a closed district can drive out of it. Every mission can be reached over the roads that are open by then.
- **On the screens.** A lock and the mission number in the garage, in the list of cars and on the map; the message after a mission names the new car and the new area. Closed circuits are skipped in Setup.
- **Older saves** keep their missions, and the cars that were chosen in the garage and in the city. Other cars and districts follow the finished missions.
- **Roads.** White rails with yellow posts and red plates along the edges (closed on the outside of every bend), dividers with black and yellow kerb on the wide roads, a keep-left post with a blue disc at each divider end, glowing chevrons in sharp bends, brighter edge lines and yellow middle lines that stay visible on wet asphalt. Dividers are new on Ring Road, Sunset Bay, Copper Pass, Neon Port and Iron Harbor.
- **Ten new cars,** 28 in all: Pavan S3, Bhairav GT, Arjun R6, Trishul GT, Baaz S, Samrat W16, Jwala H8, Kaal V12, Vidyut X4, Vayu RS. They follow the kinds and proportions of the cars in the PDF; names are invented, and no make, badge or photo is used.
- **All 28** have a pointed or upright nose, a narrower waist, wider rear wings, dark openings behind the wheels, vents in the bonnet, sill lines, coloured brake calipers and, where it suits, a dark roof, two colours or coloured wheels. The bodies are less round at the ends than before.
- **Rails open** every 110 to 260 m and wherever open land lies beside the road, and never cross the mouth of a joining road.
- **Repaired.** The game stopped when a patrol was sent while the player stood far from every road (since free driving exists). On steep land the car followed the ground too late and hung up to 0.8 m above it. The way to a goal in the mouth of a road was never found, for example to the starts of missions 8 and 11. Four rear plates stood behind the exhausts.
- **Changed numbers.** OUTRUN starts in Old Market until Ring Road is open. Speeds of the new cars: 286 to 345 km/h.
- **Speed.** Same four places, 1.0.19 against 1.0.20: within 4 % at Low and High.
- **Known.** With Easy driving on (off by default), the car still touches other traffic now and then in Old Market, as in 1.0.19.

## 1.0.21: cars and maps look more real

What made the cars look wrong, and what was done:

- The bend at the nose and tail (`carWarp`) folded back over itself where the corner was short. That tore headlamps and left stray patches and broken lines. Its depth is now limited to 0.77 of the corner length, so it never folds.
- Screen reflections let a car mirror its own skin. Hits closer than 5.2 m on car materials are ignored, and screen corner shade is skipped on cars, which carry their own baked shade.
- Disc grooves were also drawn on the spokes. They are now on the disc only, and spokes widen into the rim.
- Lamps have a bezel, a hollow mirror and a glass projector ball (material 13.3). Lamps are also lifted over any panel that stands above them.
- Arches have one smooth rolled edge. The flat side slab became a gloss black rocker. Bonnet and side now use the same 150 divisions.
- Near shadows on Medium and High use nine weighted samples instead of four or eight.

Maps:

- On Medium and High, front windows closer than about 95 m show a real room by interior mapping: back wall, ceiling lamp, furniture, curtains. Glass fronts share one room over three bays. Low keeps the simpler windows.
- Shop panes show shelves that move against the frame.
- Street rails are a galvanised W-beam with a hand tube on steel posts. Reflectors went from 13 x 19 cm to 7.5 x 10.5 cm.

Measured on the test computer against 1.0.20, the same four places: Low 156 to 294 ms (was 156 to 297), Medium 420 to 688 ms (was 414 to 686), High 764 to 1196 ms (was 766 to 1204). These are software-rendered times, useful only for comparison.

## 1.0.22: lighter for phones

The player reported that the game was still not smooth. The earlier speed checks used a software renderer, where the number of pixels decides. On a phone the number of corners matters too: the fast setting sent 1.3 to 2.3 million corners for each picture, almost as many as the best one, so a smaller picture did not help.

- Cars: equal corners are stored once (420,000 became 87,000). In small pictures a slim copy is drawn. Lamps and number plate at the back keep their detail.
- City: triangles of each piece are sorted by size, and those under about half a pixel are left out (one pixel on the fast setting).
- Cars far away, in the wet road and in the light pass use a coarse copy. Lamps are sent by cells of 400 m.
- A dent bends the shared corners only: 220 ms became about 70 ms with the processor slowed five times. In small pictures the full body is not bent at all.
- Places of uniforms are asked once while loading.
- Auto graphics steps down below 52 pictures a second (was 46). At the lowest step, a phone that stays below 42 gets an even 30.

Corners in one picture, smallest picture size, before and after, on loop, neon and highway: Low 2.30, 1.26, 1.55 million became 0.95, 0.65, 0.89. Medium 2.76, 1.35, 1.64 became 1.56, 0.83, 1.10. High 3.08, 1.46, 1.68 became 2.23, 1.16, 1.42. `tests/web/thunder-shift-load.test.mjs` keeps a limit on it.

Not measured on a real phone. The processor's share of the work changed little.

## 1.0.23: gas by itself, and a boost that pushes

The player asked for no gas button, gas that starts as soon as the controls are used, and reported that the car does not speed up with Boost.

- Cause: Gas and Boost were both under the right thumb. Boost without gas gave no drive at all: a car at 72 km/h slowed to 53 in five seconds. With gas it gained only 6 to 18 km/h.
- Automatic gas (`foot`, touch buttons and gamepad): the first touch sets the car off and it keeps going. The brake slows it, holding it backs up, and a car stopped with the brake waits for the next touch. Races start by themselves. In the mission behind the truck the car keeps the pace of the truck. The keyboard keeps W.
- Setup, "Auto gas": With controls (new, default), Always, Off. The gas button is only shown with Off.
- Boost stands above the brake, shows how full the bottle is, and says "Filling" when empty. It gives gas as well, works from 1.5 m/s (was 4) and pushes the car with 4.2 m/s² more, fading out 12 % above the top speed. Monsoon from standing, four seconds: 120 km/h with gas, 182 with Boost.
- Exhaust pipes keep clear of the number plate (Vortex R and others), and the fin of Dhruva LM is carbon like its wing.

## 1.0.24: an even rhythm

Boost was fine; the game should run smoother still. A long drive with the processor slowed four times showed that the average picture was quick, but single pictures took very long.

- A knock stopped the picture. Every touch of a wall or kerb bent the whole car at once, and every earlier knock was worked out again with it: 55 to 209 ms, longer the more knocks there were. Now the pushes of earlier knocks are kept, the work is spread over pictures (about 1.6 ms each) in a second buffer, and the finished body takes the place of the old one. The dents are the same as before. A lamp goes dark as a whole, by what happened to its corner.
- Screens of 90, 120 and 144 Hz got pictures as fast as the phone could make them: uneven, and it heated the phone. The rhythm of the screen is measured. 90 Hz shows every picture, 120 and 144 every second one. Time in the game goes forward in whole calls of the screen.
- Auto graphics looked at the mean only. One late picture in ten did not count, though it is seen as a jerk. Now 7 % late pictures in three windows running take one step down (twice per race at most). At the lowest step more than 20 % late gives a calmer even rhythm, never below 30. A step that failed twice is not tried again on that device. Every device is measured anew once.
- Work that used to fall into one picture is spread out: the search for a place for a patrol car, the line of a new car (corners already worked out are kept), large city pieces (256 KB per picture), rear mirror and instruments (now in different pictures).
- Made while loading instead of during the drive: coarse copies of the other cars, road lines of the round map, the programs for rubber marks and smoke.

Same drive of 1,500 pictures on the loop road, processor slowed four times, before and after: slowest picture 209 and 36 ms, slowest one in a hundred 109 and 22 ms. The highway had few knocks and is unchanged (16 ms). The average picture costs the same as before.

`tests/web/thunder-shift-smooth.test.mjs` checks the dents, the rhythm at 60, 90, 120 and 144 Hz with a made-up clock, and the steps down.

Not measured on a real phone.

## Version 1.0.25: a home screen for racing, one brake button, circuits twice as long, steady edges

Asked for: take Open World, Market laps and Start story off the home screen, bigger maps and longer racing tracks, more realistic cars
and maps, handbrake and brake in one button, and only NOS, Thunder and Drift for the right thumb in a race.

**Home.** `RACE` is the large button and starts the chosen circuit in the last kind of race that was not a police run (`cfg.plain`).
`OPEN WORLD`, `MARKET LAPS` and `START STORY` (the chapter campaign) are gone, and so is `OPEN WORLD` in the garage. Their code, saves and
tests stay, so they can come back. The story of Varuna Bay, Pursuit and Outrun keep their buttons.

**One button (`oneBrake`).** Held straight it brakes, from standing it drives backwards, held with the steering above 6 m/s it slides, and
a gap of less than 0.35 s in the steering does not end the slide. Space, S and the gamepad's trigger and bumper do the same. In the drag race the
button is the gear lever. Drift and NOS lie side by side, Thunder above them. Two touch hints of missions 1 and 7 now name this button.

**Circuits.** New centre lines, the first part of Iron Harbor (quay, bridge) and its viaduct where they were:

| | before | now |
|---|---|---|
| Sunset Bay | 1.69 km | 3.30 km |
| Copper Pass | 2.12 km | 4.11 km |
| Neon Port | 2.02 km | 3.80 km |
| Iron Harbor | 2.77 km | 4.50 km |

No part comes closer than 110 m to another. Drift goals and the clocks of the old campaign grow with the length (`longer()`). Best times
and ghosts of the short circuits are kept but not compared (`key()` begins with `b`). The small map is larger: 19 % of the width instead of
14 %. The city of Varuna Bay has the size it had. Weld, a grid for free ground (`roomAt`) and packing pieces when they come into sight keep
the cost down: Copper Pass 137 MB of corners become 60 MB, and it is built in 0.51 s against 0.36–0.45 s for the short one.

**Steady edges (`calmEdge`).** There was no smoothing of edges, so lines thinner than a pixel (gaps between panels, railings, cables,
windows) broke into black dots, worst on the low steps that phones use. Now every picture is taken a fraction of a pixel beside the last
and laid over it, moved back by the camera and by the nearest four cars, and limited to the colours around each point so nothing trails.
Rain, sparks and smoke are drawn afterwards. Two small passes: 4 to 9 % more drawing time with the software renderer. Still menus draw ten more
pictures after a change so they settle too. The sharpening of the low step rose from .25 to .7, of the others from .6 to .75.

## Version 1.0.26: forwards and backwards in every race

Asked for: going forwards and backwards in a race as in the open city. On the circuits the car could only stand still, and with automatic
gas there was nothing on the screen that said how to drive on.

Hold the brake and drift button (or S, Space, the gamepad's trigger) when the car stands: after 0.18 s it drives backwards, 9 m/s² up to
13 m/s (47 km/h), with steering. Let go and it rolls out; gas or NOS stops it and drives on. While the car stands or goes backwards
the thumb finds `Forward` above `Reverse`, in races and in the city; as soon as it drives, `Forward` makes room again and the race is back to
NOS, Thunder and Drift. The speed is shown with an `R`. A rival behind stops the car, and a lap is never counted twice. The cars still
follow the track: on the circuits nobody turns round or leaves the road, that remains for Varuna Bay. In the drag race the button stays the gear.

## Version 1.0.27: real people, and a driver to choose

Asked for: characters in the game that look so real that people want to play.

**Fifteen people.** Veer, Tara, Pip, Bash, D'Souza, Zero, Marsh and the eight rivals have bodies, faces, eyes, single locks of hair, clothes and
hands with fingers. They come from the CC0 base body of MakeHuman, shaped and dressed in code (`scripts/people`). One person is 13 000 to
16 500 corners plus 8 700 to 15 400 of hair, a light copy for far away and for Low is 5 000 to 7 700. About 330 kB each; the page grows from
15.3 to 22 MB. They are unpacked one by one when needed and at most four are kept.

**The module `people`.** `want(id)` unpacks, `corners(d,lite)` lists the corners and builds hair from locks, `skin(c,pose,w)` bends them over 52 bones.
A pose is made of directions, so it fits everybody: `stand`, `cheer`, `fist`, `give`, `flask`, `stick` and eight steps. Positions are stored in
1/2000 dm; finer steps overflowed for the tallest (a test now measures everybody). `crew.figure` uses these people in all story scenes and
at the races; a scene stays black until they are ready. Without `DecompressionStream`, 32-bit indices or WebGL the old figures return.

**Driver.** Home has a fifth button, `DRIVER`. The page shows the person in front of the car: turn by dragging, look at the face, choose.
Veer, Pip, Bash, Biscuit, Neon and D'Souza are open from the start, the others after their mission (`people` in `data/world.json`). Tara is not
listed before mission 21, because that would give the story away. The chosen driver stands by the car on home and garage and cheers after
a win. Breathing, glances and blinking are worked out 22 times a second. In the story Veer stays the driver. Inside a driving car
nobody is seen.

**Light.** New materials in the car shader: skin (soft red edge of the shade, pores), lips, eyes, hair (two bands of light along the locks), cloth,
leather.

Not measured on a real phone.

### Map, rain and story faults (1.0.27)

- **Map.** The automatic gas counted as a held "up" key and pushed the open map north. Only WASD, the arrows and a pad stick (dead zone 0.25) move it now; fingers and mouse drag it freely at every size, `hold()` lets every place come to the middle of the screen.
- **Rain.** The old sound was 5200 sharp knocks (kurtosis 6.4). Now 4 s of even noise with a seamless loop and 16000 swelling drops (kurtosis under 3); the phone audio buffer went from 0.04 to 0.09 s.
- **Dividers.** On the Freight Highway and the Sea Link the wall in the middle was solid but never drawn (3602 of 9462 m of divided road); only its amber plates floated over the asphalt. It is built with the tiles now. The first camera of mission 22 moved to the right side of it.
- **Garage.** Uncle Bash and Pip in the doors are the people of the story now, also in free driving, until the garage burns (`home_()` in the story module; scenes m01 garage and m06 silver_coupe name them).
- **Scenes.** The speaker's name no longer lies across the edge of the picture (`shelf()`), the phone with Neon's film is held by a hand, Zero holds out a small car camera that can be seen.
- Tests: `tests/web/thunder-shift-fixes.test.mjs`; map, rain and divider tests fail on 1.0.26.

## Version 1.0.28: the story is acted, and the city has people

Asked for: what could still be better, above all in the story. Seven things, all without a new line of text and without a change of plot.

**They speak.** `tale.mouth()` measures how loud the line is now (fifty values a second; without sound a beat from the clock) and gives `{who,open}`. The jaw turns up to
10.5 degrees and behind the lips are a dark hollow and two rows of teeth. `manner()` adds breath, blinking, a hand that moves while speaking and a look from everybody
toward the speaker. `live()` bends one body per picture, at most the four nearest within 24 m, and nothing with calm motion.

**Scenes.** Mission 4's key scene shows Veer and Biscuit. Lines that were heard over an empty road after missions 6, 9, 15 and 20 are now scenes with the same words
(`thursday_map`, `quarter_past`, `one_call`, `roster`). Missions 2, 3, 5, 10 and 14 open with a picture of under nine seconds without words (`before`); a second try
skips it, and so does the Skip button.

**Drivers.** `aboard()` seats a real upper body in every driving car within 38 m, hands at the wheel: Veer in the story, the chosen driver in free driving, rivals in their own
cars. Nobody sits there when the scene has him outside, and nobody can be made out in the grey car, because that would give the story away. Vans, lorries and trucks have no visible driver.

**The street.** Six new people stand where the simple figures stood, the nearest 8 within 95 m, on Low 4 within 60 m (not 5 within 70 as first tried). The simple
figures remain outside the open city and without WebGL.

**Iron Harbor.** `dressWall()` in `city3.js` puts side doors under lamps, drainpipes, power boxes, vents, notices, a painted foot and two pipes on the plain walls of sheds,
posts and barbed wire on the yard walls. They are details: only near tiles have them.

**Cost.** One street person is about 12 500 triangles near, 5 200 to 7 600 in the light copy and about 2 000 in a third, coarse one (`small`, corners within 4 cm joined). The coarse
copy is drawn beyond 8, 26 and 50 m (Low, High, Ultra), on Low always in reflection and light, and for the driver behind the glass. Who sits in a car is left out of reflection and
shadow, people beyond 12, 30 and 45 m too; the blur pass and the car's small mirror picture leave all people out. Without this the loop on Low asked for 1.53 million corners and the
limit of 1.25 million in `thunder-shift-load.test.mjs` failed; now it holds (1.18 million before people stood there). Script time is the same as in 1.0.27. The page grows from 21.9 to
23.5 MB. Not measured on a real phone.

Tests: three new ones in `tests/web/thunder-shift-people.test.mjs`. Four mission tests wait longer after the finish, because the last lines are now in a scene, and the helper `mission` skips an opening picture with the player's button.

## Version 1.0.29: calmer on phones

Asked for: smoother on the phone still. Nothing was taken out of the game.

| What | Before | Now |
| --- | --- | --- |
| Screen rhythm in the Android app | whatever the phone uses (90 or 120) | the mode nearest to 60 at the same size (`calmScreen`) |
| Browser on a 90 Hz phone | aims at 90 and strips the picture for it | an even 45 first, then the picture gives (`swift`, `cfg.gfx.calm`) |
| Instrument canvas while driving, handheld, Auto | 1700 px wide at every step | 1280 at steps 1–2, 1450 at 3–4, 1700 above; menus and the map always 1700 |
| Large blocks of memory in the city | 236 MB | 144 MB: decoded pictures leave after the upload and are decoded again if the card loses them |
| Rain rings at the lowest step | 30 a second | 15 a second |
| Far houses, street lamps | tested all, every picture | nearby list, gathered every 60 m |
| Settings, Graphics | Auto · Mobile | also the step (1–8) and the pictures a second of the last drive |

**A fault found on the way.** `pack()` measured a piece of race track after its small faces were laid aside. The size came out too small and the piece could vanish at the
edge of the picture. It is measured first now. The test for this ran into the edge smoothing, which moves 2 % of the pixels by itself; that is off in the test.

Processor time of a picture is the same as before within the noise of the measurement (about 12 ms at a fifth of the speed of the test machine). Not measured on a real phone.

Tests: three new ones in `tests/web/thunder-shift-phone.test.mjs`.
