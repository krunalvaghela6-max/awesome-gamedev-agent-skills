# Credits

Every model, texture, font and sound in Thunder Shift, with its source and licence.

## Old Market (Phases 1 and 2 of `THUNDER_SHIFT.md`)

All scans and models below are from [Poly Haven](https://polyhaven.com), licence [CC0](https://polyhaven.com/license): free for any use, no credit needed. They were downloaded as 1K files, scaled down and packed into five pictures inside `index.html` (`marketData`).

### Scanned surfaces

| Used for | Poly Haven asset | Author |
|---|---|---|
| Painted plaster walls (tinted per house) | Blue Plaster Weathered | Amal Kumar |
| Red plaster walls | Red Plaster Weathered | Amal Kumar |
| Yellow plaster walls | Yellow Plaster | Rob Tuytel |
| Peeling walls | Peeling Painted Wall | Dimitrios Savva |
| Broken plaster over brick | Damaged Plaster | Amal Kumar |
| Ochre walls | Rough Plaster Broken | Rob Tuytel |
| Mossy walls | Worn Mossy Plasterwall | Amal Kumar |
| Plain old walls | Worn Plaster Wall | Dimitrios Savva |
| Pale brick | Worn Brick Wall | Amal Kumar |
| Dark brick | Brick Wall 10 | Dimitrios Savva |
| Ledges, kerbs, lintels | Dirty Concrete | Rob Tuytel |
| Tin roofs and sheds | Worn Corrugated Iron | Jenelle van Heerden, Dimitrios Savva |
| Roller shutters | Painted Metal Shutter | Dario Barresi, Rico Cilliers, Charlotte Baglioni |
| Rusted shutters | Rusted Shutter | Dimitrios Savva |
| Wood | Weathered Brown Planks | Dimitrios Savva, Rico Cilliers |
| Pavement | Concrete Pavement | Charlotte Baglioni |
| Road | Asphalt 02 | Rob Tuytel |

### Models

Models marked *picture* were photographed from the front (colour, slope and glass) and set into the walls as flat cards.

| Used for | Poly Haven asset | Author |
|---|---|---|
| Windows and doors (*picture*) | Modular Urban Apartments Facade | James Ray Cock |
| Windows, doors, wide shutter, vent (*picture*) | Modular Factory Facade | James Ray Cock |
| Narrow shutter (*picture*) | Rollershutter Door | MP |
| Small shutter (*picture*) | Rollershutter Window 02 | MP |
| Air conditioners | Exterior Aircon Unit | Monsta3D |
| Street cabinets | Utility Box 02 | James Ray Cock |
| Cars under covers | Covered Car | MP |
| Plastic chairs | Plastic Monobloc Chair 01 | Kuutti Siitonen |
| Cartons | Cardboard Box 01 | Rahul Chaudhary |
| Rubbish bags | Trashbag | Benny Weimer |
| Bins | Metal Trash Can | GurJas Studios |
| Gas cylinders | Small LPG Tank | Ulan Cabanilla |
| Barrels | Barrel 03 | Serhii Khromov |
| Sacks | Cement Bag | PierreB3D |
| Tyres | Old Tyre | MP |
| Lamps over doors | Industrial Wall Lamp | Kuutti Siitonen |

### Made for this game

Shop signs and posters (invented shops, drawn in code), manhole covers, houses, balconies, lamps, wires, scooters, people, dogs, the tea stall, the market stalls, the gate and the railway bridge. No real brand, logo or person is shown.

The four story cars are stand-ins until models are supplied. Their shapes are drawn in code for this game: the Monsoon uses the body of the game's own Marut GT; the silver coupe, the blue hatchback and Biscuit's delivery van are new. None copies a real car.

### Sounds

Every sound is worked out in code when the street opens (`voices`, `engineLoop`, `streetSound`): the four engines, gear changes, tyres, puddles, rain, wind, echo, pads and radio hiss. No recording is used, so there is no licence to follow. They are stand-ins for recorded engines.

Fonts on the signs, all under the [SIL Open Font License 1.1](https://openfontlicense.org): Baloo Bhai 2, Hind Vadodara, Anton, Lobster, Oswald, Tilt Neon. Only the drawn pictures are in the game, not the font files.

## Varuna Bay, the whole city (Phase 3)

Built with the parts above and these further [Poly Haven](https://polyhaven.com) assets, licence [CC0](https://polyhaven.com/license), scaled down into one more picture (`marketData.c`, `marketData.cg`).

| Used for | Poly Haven asset | Author |
|---|---|---|
| Rock beside Cloud Pass | Cliff Side | James Ray Cock, Jenelle van Heerden, Dario Barresi |
| Breakwater and shore stones | Coast Land Rocks 01 | Rob Tuytel, Rico Cilliers |
| Loose stones | Gray Rocks | Dimitrios Savva |
| Open ground and hills | Aerial Grass Rock | Rob Tuytel |
| Shipping containers | Container Side | Dimitrios Savva |
| Halls, stalls, steel sheets | Box Profile Metal Sheet | Amal Kumar |
| Bridge, retaining walls | Concrete Slab Wall 02 | Amal Kumar |
| Works and depot walls | Factory Wall | Rob Tuytel |
| Roadside trees (*picture*) | Island Tree 01, Island Tree 02 | Rob Tuytel, Rico Cilliers |
| Bushes (*picture*) | Searsia Lucida | James Ray Cock, Jenelle van Heerden |
| Ferns (*picture*) | Fern 02 | Rob Tuytel, Rico Cilliers |

Made for this game in code: all roads, hills, the sea, palms, the Sea Link bridge, cranes, the container ship, lorries, the lighthouse, the toll plaza, the tea stall, towers, hoardings and road signs. The company names on them (Marsh Freight, Bluewave Line and the others) are invented; no real brand is shown.

Sounds of the places (bridge hum, waves, wind on the pass, ship horn, train, dogs, cranes, distant horns) are worked out in code (`placeSound`). No recording is used.

## Voices (Phase 4)

| What | Source | Licence |
|---|---|---|
| All 202 lines in `audio/voice` | Spoken by [Kokoro-82M](https://huggingface.co/hexgrad/Kokoro-82M) by hexgrad, run on a computer with [kokoro-js](https://github.com/hexgrad/kokoro) and the [ONNX copy](https://huggingface.co/onnx-community/Kokoro-82M-v1.0-ONNX) | Apache-2.0 |

The words are from `THUNDER_SHIFT.md`. The voices are computer voices from the model's own list; none copies a real person. The model is not part of the game. `scripts/make-voices.mjs` makes missing files again. Clicks, hiss, echo and the siren are worked out in code (`tale`).

## Prologue and chapter 1 (Phase 5)

Nothing was taken from elsewhere. The music (`song`), all other cars and the police (`crew`, `law`), the lorry, the food box, the picture of the phone with the two hands (`still`), the crash, the splash and the siren are worked out in code. The tune of the prologue and all rhythms were written for this game.

## Chapter 2 (Phase 6)

Nothing was taken from elsewhere. The cars of Duchess, Hammer and Marsh's drivers, the people in the scenes, the lorry and the rules of the five missions (`crew`, `night`) are worked out in code.

## Chapter 3 (Phase 7)

Nothing was taken from elsewhere. The cars of Neon and the Professor, the drift, the camera poles, the fire, lightning and thunder, the burned garage and the drawn room of the scene `marsh_watches` (`tempest`) are worked out in code.

## Chapter 4 (Phase 8)

Nothing was taken from elsewhere. Dawn, the flood, Bash's lock-up, the inside of the lighthouse, the cloth, the car of Badge, the new figures, the piano, the cheer, the steps, doors, stick and starter are worked out in code. Static's voice is Tara's own computer voice, made lower in the page.

## Chapter 5 and the ending (Phase 9)

Nothing was taken from elsewhere. The cyclone, the power cuts, the trucks and their boxes, the ship, the raised bridge, the jump, the car of Gideon Marsh, the painted wall, the credits, and the two new pieces of music are worked out in code.

## The finish (Phase 10)

Nothing was taken from elsewhere. The night traffic, the phones and their light, the street races, the upgrades and their pages (`bay`) are worked out in code. The eight messages are computer voices like the others.

## Care (1.0.14)

Nothing was taken from elsewhere. The three ramps, the sound desk and the pages are worked out in code. Pip's line about the jump is a computer voice like the others. `find-skills` was only used to look for guidance.

## Open world (1.0.15)

Nothing was taken from elsewhere. Driving off the road, the height of the ground and the marks on the map are worked out in code.

## One world and the large map (1.0.16)

Nothing was taken from elsewhere: the picture of the land is computed from the game's own coast, hills and houses, no map service or satellite photo is used. `find-skills` was only used to look for guidance.

## PURSUIT and OUTRUN in the city (1.0.17)

No new files from others. The mode, its lights and its screens are drawn by the page's own code.

## Garage cars in the city and new bodies (1.0.18)

No new files from others. All eighteen cars are drawn by the page's own code. Their names are invented; they stand for kinds of sports cars and copy no real make, badge or model.

## New cars, rails and barriers (1.0.20)

No new files from others. The ten new cars were drawn in code with a PDF of sports cars, sent by the owner of the game, as a guide for kinds and proportions. None of its photos, names, makes or badges is in the game.

Version 1.0.21 (rooms behind windows, steel rails, new lamps, wheels and body edges) was written for this game. It uses no outside code, models or pictures.

## People (1.0.27)

| What | Source | Licence |
|---|---|---|
| Base body, its shape targets, bones and weights | [MakeHuman](https://github.com/makehumancommunity/makehuman), the files in `makehuman/data` | CC0 1.0 |

Faces, skin, eyes, hair, clothes, shoes, caps and poses were made in code for this game (`scripts/people`). No program code of MakeHuman is used,
no photo, and no real person is copied.

## The rest of the game

| What | Source | Licence |
|---|---|---|
| Barlow Condensed Bold | The Barlow Project Authors, <https://github.com/jpt/barlow> | SIL Open Font License 1.1 |
| DM Sans Bold | The DM Sans Project Authors, <https://github.com/googlefonts/dm-fonts> | SIL Open Font License 1.1 |
| Cars, tracks, shaders, effects | Written in code for this game | Same as this repository |
| Engine, tyre, rain and music sounds | Made in code while the game runs, no recordings | Same as this repository |
| Pictures `dusk`, `noon`, `midnight`, `cityscape`, `asphalt`, `aggregate`, `cliff`, `paddock`, `garage`, `harbor` and the small sheets `scanA`, `scanB`, `night`, `sunset`, `city` | Came with the first version of the game | **Not recorded.** Confirm the source or replace them before a public release |

## People in the street, drivers, harbour walls (1.0.28)

Six more people (a vendor, a clerk, a student, a docker, an older woman, a woman in a raincoat) come from the same CC0 base body of MakeHuman as the
fifteen above and were shaped and dressed in code (`scripts/people`). They show nobody real. Teeth, moving lips, the memory card, the paper slip, umbrella and phone
in their hands, and the doors, pipes and boxes on the harbour walls are worked out in code too. Nothing was taken from elsewhere.
