# Thunder Shift: Forty Minutes

Dec 30, 2026

Thunder Shift is an open-world story racing game that runs in the browser. This one document holds everything Claude Code needs to build it: story, map, missions, voice lines, look, sound and build order.

## Start here: using this with Claude Code

1. Save this document as `THUNDER_SHIFT.md` in the main folder of the game.
2. Open Claude Code in that folder and paste the first prompt below.
3. Play the result. When it feels right, ask for the next phase in the same way.

**First prompt**

```text
Read THUNDER_SHIFT.md completely before doing anything.
Then look at the existing game in this folder and tell me in 10 lines:
what already works, what we keep, and what must change.
After that, build Phase 1 from the "Build order" section only.
Stop when its check passes, and show me how to run it.
```

**Every next prompt**

```text
Read THUNDER_SHIFT.md again. Build Phase 2 only.
Stop when its check passes, and tell me what is still a placeholder.
```

Do not ask for the whole game in one prompt. An open world, 26 missions and about 200 voice lines need to be built and played in steps, or the quality drops.

## Rules for Claude Code

- Look at the existing game first. Keep what works, and never delete working features without asking.
- Follow the story, names, places and lines exactly as written here. Do not invent new plot.
- Build one phase at a time, in order. A phase is finished only when its check passes.
- Never show a car, building or sound as final when it is a placeholder. List placeholders at the end of every phase.
- Test by running the game, not only by reading code. Take screenshots at night, in rain and at speed, and compare them with “Realistic look”.
- If the frame rate drops below target, fix that before adding anything new.
- Use no real car brands, logos, songs or famous people.
- Keep a `CREDITS.md` with the source and licence of every model, texture and sound.
- Numbers in this document are starting values. Change them when playing proves something better, and write down what changed.

## The story in short

At 3:00 every morning, the police of Varuna Bay change shifts. For forty minutes there is not one patrol car on the road. Street racers call it the Thunder Shift.

Two years ago, Tara Rana was the fastest driver in the city. She went off the Sea Link bridge in the middle of a race, and the police called it an accident. Now her younger brother Veer gets a message from her old number: “They lied about the bridge. Come home.”

To learn the truth, Veer must climb the Board, a wall with the names of the city’s eight best racers. The Board has one rule: **the loser owes the winner one true answer.** Beat a rival, ask one question. Each answer leads closer to the person who wanted Tara gone.

**The big secret:** the races are a cover. Marsh Freight, the city’s biggest trucking company, pays for those forty minutes. While everyone complains about the racers, its trucks carry fake brake parts through the empty streets. The racers were never the storm. They were the thunder that hid it.

## The city: Varuna Bay

Varuna Bay is a coastal city in monsoon season. Every race happens at night on wet roads, and the weather builds with the story, from light rain to a full cyclone.

| Zone | What it looks like | Best for |
| --- | --- | --- |
| Old Market | Narrow lanes, closed shutters, neon signs in the puddles | Circuits |
| Harbour | Containers, cranes, wet concrete | Sprints, following trucks |
| Freight Highway | Six lanes, heavy trucks, long straights | Drag races, highway fights |
| Cloud Pass | Mountain hairpins, thick fog | Uphill and downhill duels |
| Neon Mile | Glass towers, hotels, wide corners | Drifting |
| Sea Link | A long bridge over the bay, strong side wind | The prologue and the finale |

*The document has a drawn map here. The same places and roads are listed below with exact positions.*

The whole map is open from mission 1, with no loading screens and no locked areas.

### Story places

Positions are in metres. The map centre is (0, 0), x grows to the east and z grows to the south.

| No. | Place | Position (x, z) | What the player sees |
| --- | --- | --- | --- |
| 1 | The Board | (-700, 120) | A dry railway underpass. Eight names in white paint on brick, one of them scratched out. Water drips, a single lamp flickers. |
| 2 | Bash’s garage | (-1100, -350) | Two-door workshop, tin roof, warm yellow light, a covered shape at the back. Burned black after mission 16. |
| 3 | Biscuit’s kitchen | (-380, 20) | Tiny late-night food shop with steam and plastic chairs. Veer’s base after the fire. |
| 4 | Harbour gate | (-1550, 950) | Steel gate, floodlights, Marsh Freight sign, wet concrete. |
| 5 | Empty police checkpoint | (-1880, 100) | Barrier up, lights on, cold coffee on the desk, nobody inside. |
| 6 | Container pier | (-2300, 1500) | Containers stacked four high, cranes, black water at the edge. |
| 7 | Old lighthouse | (-2750, 2100) | End of a stone breakwater. The lamp is dead, but one small window glows. |
| 8 | Summit tea stall | (-200, -2670), 260 m high | Tin stall above the clouds. The whole city glitters below. |
| 9 | City line | (-400, -2890) | A road sign, “Leaving Varuna Bay”, and an open road behind it. |
| 10 | Where Tara fell | (1300, 1850) | Middle of the Sea Link. New barrier panels, dried flowers tied to a post. |
| 11 | Marsh Freight depot | (1700, 2830) | Windowless warehouse, rows of trucks with no plates. |
| 12 | East toll plaza | (2880, -900) | Eight empty booths, green arrows, first view of the skyline. |

**Roads that join them**

| Road | Main points (x, z), joined by smooth curves | Size |
| --- | --- | --- |
| Old Market loop | (-690, -235), (-110, -235), (-110, 235), (-690, 235) | 2.1 km, two narrow lanes |
| Freight Highway | (-1550, 950), (-1900, -200), (-1300, -900), (500, -1000), (2900, -900) | 6.3 km, six lanes |
| Cloud Pass road | From the highway at (300, -990), nine hairpins to the summit (-200, -2670), then (-400, -2890) | 4.2 km to the summit, two lanes |
| Neon Mile | (200, 450) to (2000, 650), along the seafront | 1.8 km, four lanes |
| Ring road | (2000, 650), (2500, 0), (2500, -910) | 1.7 km, four lanes |
| Sea Link | From Neon Mile at (1200, 560), (1300, 1850), (1400, 2750), then the depot | 2.3 km, four lanes. The middle span opens for ships. |
| Breakwater road | (-1550, 950), (-2000, 1300), (-2300, 1500), (-2550, 1750), (-2750, 2100) | 1.7 km, two lanes |
| Link roads | Garage to the loop at (-690, -75). Loop (-320, -235) to the highway (-180, -975). Loop (-690, 200) to Harbour gate. Loop (-110, 235) to Neon Mile (200, 450). | Two lanes each |

## Characters

| Name | Role | Who they are |
| --- | --- | --- |
| Veer Rana, 23 | The player | Fixes trucks in a small inland town. Quiet, stubborn, and faster than he knows. |
| Tara Rana, 28 | Veer’s sister | The old No. 1. Drove a storm-grey coupe called Monsoon. |
| Static | Voice on the radio | Guides Veer through every race with a disguised voice. Knows every corner in the city. |
| Pip Fernandes, 24 | Mechanic | Talks too much and is never wrong about an engine. |
| Uncle Bash, 61 | Garage owner | Built Tara’s cars and helped raise both kids. He is hiding something. |
| Inspector Leena D’Souza | Police | Starts work at 3:40 sharp. Hates street racing, and hates unanswered questions more. |
| Zero (Lucan Drey) | No. 1 on the Board | Tara’s old racing partner. Has not lost since the night of the bridge. |
| Gideon Marsh | Main villain | Owner of Marsh Freight. Gives money to hospitals and smiles in every photo. |
| Captain Boyd Fenn | Corrupt police | Writes the shift roster that keeps the roads empty. |

**Keep this hidden from players until mission 21:** Static is Tara. She survived the fall.

## The Board: eight rivals

| No. | Rival | Personality | Car | Race |
| --- | --- | --- | --- | --- |
| 8 | Biscuit (Dominic Pereira) | Delivers food by day, eats before every race | Orange hot hatch, food box still on the roof | Two-lap circuit, Old Market |
| 7 | Tick and Tock (Ana and Ivo Marek) | Twins who finish each other’s sentences | Two matching white coupes | Two-against-one sprint, Harbour |
| 6 | Duchess (Celeste Arnaud) | 58, former rally champion, always in driving gloves | Dark green classic rally coupe | Downhill duel, Cloud Pass |
| 5 | Hammer (Goran Petrov) | Used to drive trucks for Marsh, says little | Black V8 muscle car, steel bumper | Best-of-three drag race, Freight Highway |
| 4 | Neon (Sana Qureshi) | Streams every race to three million followers | Pink and silver drift car | Drift battle, Neon Mile |
| 3 | The Professor (Emeka Obi) | Engineer who designed the city’s traffic cameras | Silent white electric hypercar | Time attack across the city |
| 2 | Badge (Cole Fenn) | The police captain’s son, never once arrested | Stripped-down police interceptor | Race where the police chase only Veer |
| 1 | Zero (Lucan Drey) | Calm, polite, tired of winning | Matte black hypercar, no number plate | Three-stage race, whole city |

Veer’s own cars change with the story: an old blue hatchback in Chapter 1, a silver coupe in Chapters 2 and 3, a borrowed delivery van in mission 17, then Monsoon until the end.

## Prologue: The Bridge

The player starts in the best car in the game, and loses it.

It is 3:21 AM, two years ago, in heavy rain. The player is Tara, driving Monsoon across the Sea Link with Zero close behind. The race feels easy. Then a truck with no lights appears across the lanes.

- **Zero (radio):** You’re quiet tonight.
- **Tara:** I found something, Lucan. After this race, I’m telling everyone.
- **Zero:** Then lift off, Tara. Just this once.
- **Tara:** You’ll have to catch me first.

Tara swerves around the truck. Metal slams into metal. Monsoon breaks through the barrier and falls towards the black water.

The screen goes dark. Only rain. Then a phone buzzes, and the title appears: **THUNDER SHIFT**. Two years later, Veer reads the message from his dead sister’s number.

**Do not show who hit her.** Fill the mirrors with rain and spray, so players blame the truck until mission 13.

## Chapter 1: First Thunder

**Weather:** light rain. **Car:** old blue hatchback.

Veer drives home in a car nobody respects. Uncle Bash wants him gone by morning. Pip wants to rebuild his engine. Then a voice called Static breaks into his car radio and offers to guide him onto the Board.

| No. | Mission | What the player does | What happens |
| --- | --- | --- | --- |
| 1 | Home Again | Reach Bash’s garage before 3:00. Teaches steering, braking and boost. | Veer sees Tara’s name scratched off the Board. |
| 2 | First Thunder | Finish in the top three of six in Old Market. | The crowd laughs at the hatchback until the last corner. |
| 3 | Learn the Rain | Hit 12 checkpoints while Static calls the corners. | Static knows a shortcut that only Tara ever used. |
| 4 | Biscuit, No. 8 | Win a two-lap duel. | Veer learns who pays for the races. |
| 5 | Shift Over | The clock hits 3:40. Escape the police for three minutes. | Inspector D’Souza reads his plate: “Rana. I know that name.” |
| 6 | Tick and Tock, No. 7 | Beat both twins. They take turns blocking. | “Every Thursday someone sends us a map. It doesn’t say where to race. It says where not to.” |

**Key scene, after mission 4**

- **Biscuit:** You raced *that*? My delivery scooter has more power.
- **Veer:** Then why did I finish first?
- **Biscuit:** (laughs) Fair. Board rules. One question, one true answer.
- **Veer:** Who pays for all this? The lights, the prize money?
- **Biscuit:** Huh. Nobody ever asks that. An envelope comes every month, with a Marsh Freight stamp. We thought he was a fan.

**Chapter reward:** Pip finishes the silver coupe.

## Chapter 2: Trucks Without Lights

**Weather:** steady rain and fog. **Car:** silver coupe.

Veer takes the twins’ map and goes exactly where racers are told not to go. He finds trucks driving in the dark, and learns what his sister found.

| No. | Mission | What the player does | What happens |
| --- | --- | --- | --- |
| 7 | Follow the Dark | Follow a truck with no lights through the Harbour. Stay close, but out of its mirrors. | It rolls through a police checkpoint with nobody in it. |
| 8 | Cloud Pass | Climb the mountain inside the target time. | Duchess waits at the top with a flask of tea: “Your sister braked later. Not by much.” |
| 9 | Duchess, No. 6 | Win a downhill duel in thick fog. | “Marsh trucks climb this road every Thursday at quarter past three. Tara asked me the same thing. Six days later she was gone.” |
| 10 | Hammer’s Road | Survive the Freight Highway while three cars try to ram Veer off it. | Hammer notices that Veer never rams back. |
| 11 | Hammer, No. 5 | Win a best-of-three drag race. | Hammer tells him what is inside the trucks. |

**Key scene, after mission 11**

- **Veer:** What do the trucks carry?
- **Hammer:** Brakes. Fake ones. I drove them for four years. Then a city bus didn’t stop at a red light. My brother was the driver.
- **Veer:** And the police never look?
- **Hammer:** In other cities a shift change takes five minutes. Here it takes forty. You race, people complain, police write reports about racers. Nobody writes about trucks.
- **Veer:** We’re the cover.
- **Hammer:** You’re the thunder, boy. Loud enough to hide the storm.

## Chapter 3: Burned

**Weather:** heavy rain and lightning. **Car:** silver coupe, lost in mission 16.

Veer finally gets proof of what happened on the bridge. It costs him everything he has.

| No. | Mission | What the player does | What happens |
| --- | --- | --- | --- |
| 12 | Go Live | Reach the target drift score on Neon Mile while the viewer count climbs. | Three million people now know Veer’s face. So does Marsh. |
| 13 | Neon, No. 4 | Win a three-round drift battle. | Neon gives him her uncut video of the bridge. The truck only blocked the road. Zero pushed Tara off. |
| 14 | Blind Spot | Pass six traffic cameras at over 200 km/h. | Not one records him. Someone switches them off every night at 3:00. |
| 15 | The Professor, No. 3 | Beat the lap time of a car that makes no sound. | “Who told Marsh that Tara had proof?” The Professor gives him a phone number. It belongs to Bash’s garage. |
| 16 | Burned | Escape Marsh’s men through the back streets and reach the harbour. | The garage burns. Veer jumps clear as the silver coupe goes into the water. |

**Key scene, before mission 16**

- **Veer:** Whose number is this, Uncle?
- **Bash:** I owed Marsh money. He said he only wanted to talk to her.
- **Veer:** You called him.
- **Bash:** One call. I have heard that phone ringing every night for two years.
- *(Headlights sweep across the garage door. Too many engines.)*
- **Bash:** Out the back. Go. Veer, GO!

## Chapter 4: Monsoon

**Weather:** the rain stops. Grey skies, flooded streets, everyone waiting for the big storm. **Car:** delivery van, then Monsoon.

Veer has no car, no garage and no one he trusts. The rivals he beat are the ones who come to help.

| No. | Mission | What the player does | What happens |
| --- | --- | --- | --- |
| 17 | Borrowed Keys | Win a street race in Biscuit’s delivery van. | The funniest race in the game. Rivals he beat stand at the finish line, cheering. |
| 18 | What Bash Kept | Drive Monsoon across the empty Sea Link at dawn. No timer, no opponent. | Bash pulled Tara’s car from the bay and spent two years rebuilding it. He hands over the keys, then goes to the police to confess. |
| 19 | Head On | Hold off Inspector D’Souza for four minutes. | She blocks the last exit, then turns off her siren: “Bash told me everything. Now bring me proof.” |
| 20 | Badge, No. 2 | Win while the police chase only Veer. | “My father writes the roster for Marsh. This Thursday is the last run. After that, everyone who knows goes quiet.” |
| 21 | Static | Cross the city to the old lighthouse before Marsh’s men trace the radio signal. | Veer finds out who Static is. |

**Key scene, after mission 21**

Veer climbs the lighthouse stairs. A woman stands at the radio, leaning on a walking stick. She speaks without the disguise.

- **Tara:** You still brake too early into Old Market.
- **Veer:** ...Tara?
- **Tara:** A fishing boat found me. My leg will never work a clutch again. And if Marsh knew I was alive, he would have come for you next.
- **Veer:** Two years. We buried an empty box.
- **Tara:** I know. Be angry with me on Friday. On Thursday, I need you to drive.

## Chapter 5: The Last Shift

**Weather:** full cyclone. **Car:** Monsoon.

Missions 22 to 24 happen in one night, on Thursday, between 3:00 and 3:40. Keep the clock on screen the whole time.

| No. | Mission | What the player does | What happens |
| --- | --- | --- | --- |
| 22 | Zero, No. 1 | Win one long race with no break: Old Market, Cloud Pass, then the Sea Link. | Veer wins by a car length, at the exact spot where Tara fell. |
| 23 | Eight Names, One Road | Stop five Marsh trucks on five different roads before they get away. | Every rival returns to block a road or open a path. Neon streams it live, and the whole city sees what is inside. |
| 24 | The Bridge Again | Chase Gideon Marsh over the Sea Link and jump the gap as the bridge opens for his ship. | Monsoon lands. Marsh runs out of road. D’Souza is waiting at the far end at 3:39. |

**Key scene, after mission 22**

- **Zero:** Board rules. Ask.
- **Veer:** Why did you hit her?
- **Zero:** Marsh told me to scare her. One tap, she lifts off, she stays quiet. But Tara never lifted off in her life.
- **Veer:** And you kept her place on the wall.
- **Zero:** I kept it so that someone would have to come through me to reach the truth. *(He holds out a memory card.)* My car’s camera. Marsh’s voice is on it too.
- *(Truck lights appear at the end of the bridge.)*
- **Zero:** Go. I’ll hold this side.

## Ending: Forty Minutes

Marsh and Captain Fenn are arrested. Zero gives himself up on the bridge. The police roster is fixed, and the Thunder Shift is over.

One week later, at 3:00 AM, the sky is clear for the first time in the game. D’Souza finds Veer beside Monsoon.

- **D’Souza:** Street racing. Dangerous driving. One jumped bridge. I have a warrant for whoever drives this car.
- **Veer:** So arrest me.
- **D’Souza:** (checks her watch) My shift starts at 3:40.

**Mission 25, Forty Minutes:** drive out of the city before 3:40. Tara sits in the passenger seat and calls the corners in her own voice. The credits play over the drive, and free roam continues afterwards with every car unlocked.

**Last shot:** Biscuit paints over the eight names on the Board. He leaves only the rule: *the loser owes the winner one true answer.*

**After the credits:** a mountain road, another city. The radio crackles with a voice nobody knows. “Is this the driver from Varuna Bay? We have a problem with our nights too.”

## Mission routes

Times, distances and scores are starting values. Tune them after playing, but keep the order and the story events.

| Mission | Type | Route | To win |
| --- | --- | --- | --- |
| 0 The Bridge | Story race | Neon Mile to the middle of the Sea Link | Scripted. The crash always happens. |
| 1 Home Again | Timed drive | East toll plaza to Bash’s garage, 4.8 km | Arrive in 3:45 |
| 2 First Thunder | Circuit | Old Market loop, 2 laps, 5 rivals | Top three |
| 3 Learn the Rain | Checkpoints | Garage, Old Market, end of Neon Mile, 3.6 km | 12 gates in 3:00 |
| 4 Biscuit | Duel | Old Market loop in reverse, 2 laps | Finish first |
| 5 Shift Over | Police escape | Starts at the Board, any route, 2 police cars | Survive 3:00, then stay out of sight for 10 seconds |
| 6 Tick and Tock | Sprint | Harbour gate to the lighthouse and back, 3.4 km | Beat both twins |
| 7 Follow the Dark | Follow | Container pier to the empty checkpoint, 1.9 km | Stay 25 to 80 m behind the truck |
| 8 Cloud Pass | Time trial | Highway to the summit, 4.2 km uphill | Under 3:00 |
| 9 Duchess | Duel | Summit to the highway, 4.2 km downhill in fog | Finish first |
| 10 Hammer’s Road | Survival | Harbour gate to East toll plaza, 6.3 km, 3 ramming cars | Arrive before the car is wrecked |
| 11 Hammer | Drag race | 800 m straight on the highway | Win two of three |
| 12 Go Live | Drift score | Neon Mile, both directions, 3.6 km | 50,000 points in 2:30 |
| 13 Neon | Drift battle | Neon Mile, three rounds of 60 seconds | Win two rounds |
| 14 Blind Spot | Speed cameras | 3 cameras on the highway, 2 on Neon Mile, 1 on the Sea Link | Over 200 km/h at all six in 5:00 |
| 15 The Professor | Time attack | Old Market, Neon Mile, ring road, highway, Old Market, 7.8 km | Beat his ghost at 3:30 |
| 16 Burned | Escape | Garage, back streets, Harbour gate, container pier, 3.0 km | Reach the pier edge with 4 Marsh cars behind |
| 17 Borrowed Keys | Sprint in a van | Biscuit’s kitchen to the end of Neon Mile, 2.7 km, 4 rivals | Finish first |
| 18 What Bash Kept | Free drive | Across the Sea Link at dawn, 2.3 km | Reach the other side |
| 19 Head On | Police chase | Starts on Neon Mile, any route, D’Souza alone | Hold her off for 4:00 |
| 20 Badge | Sprint | East toll plaza to Harbour gate, 6.3 km, 3 police cars chase only Veer | Finish first |
| 21 Static | Timed drive | Biscuit’s kitchen to the lighthouse, 3.3 km, 3 Marsh cars | Arrive in 2:15 |
| 22 Zero | Three-stage race | Old Market lap, Cloud Pass up and down, middle of the Sea Link, 16.5 km | Finish first. Save after each stage. |
| 23 Eight Names, One Road | Stop the trucks | Five trucks on five roads (table below) | Stop all five |
| 24 The Bridge Again | Chase | Harbour gate, Neon Mile, Sea Link, south shore, 5.6 km | Jump the 30 m gap at 200 km/h or more, then block Marsh |
| 25 Forty Minutes | Free drive | The Board, Cloud Pass, city line, 6.5 km | Cannot be lost |

**The five trucks in mission 23**

| Truck | Road | Who helps | How it stops |
| --- | --- | --- | --- |
| 1 | Neon Mile | Neon | She parks sideways across the lanes. Push the truck towards her. |
| 2 | Old Market | Biscuit | Food vans close every side street. Force the truck into the dead end. |
| 3 | Freight Highway | Hammer | He leans on one side. Hit the other side until it stops. |
| 4 | Breakwater road | Tick and Tock | They take the left and right. Brake in front of it. |
| 5 | Cloud Pass | Duchess | She waits in the fog uphill. Chase the truck to her. |

The Professor switches every camera back on. Badge clears the police radio. Zero holds the south end of the bridge.

## Open world rules

### The 3:00 clock

The Thunder Shift is a game system, not only a story idea. In free roam the night runs from 2:30 to 4:30 and repeats. One game minute lasts 15 real seconds.

- **2:30 to 3:00:** police patrol the city. Racing starts a chase.
- **3:00 to 3:40:** every police car leaves the road. Street races open and prize money doubles.
- **3:40:** one siren rises across the whole city. Police return at once, D’Souza first.
- **Missions:** the clock is set by the story and pauses in cutscenes.
- **After mission 24:** the clock stays on screen, but patrols never leave again. The 40-minute gap is gone.

### Free roam

- The next story mission shows as one white light beam on its real place, and as an icon on the map. The player drives there to start it.
- Six open street races, one per zone, can be repeated for money.
- Traffic is light at night: 20 to 40 cars near the player, fewer on Cloud Pass.
- Falling in the sea or getting stuck puts the car back on the last road within two seconds.
- The game saves after every mission and every collectable, in the browser.

### Tara’s voice notes

Eight old phones are hidden in the city. Each plays a note that Tara recorded before the bridge. They are optional, and together they tell her side of the story.

| ID | Where | Tara says |
| --- | --- | --- |
| note_01 | Behind the Board | “Day one. Someone pays for our races. I asked who. Everybody laughed.” |
| note_02 | Rooftop car park, Neon Mile | “Veer called today. I said I was busy. I was sitting here, looking at the sea.” |
| note_03 | Harbour fence | “One truck. No lights, no plates. I followed it for nine minutes and nobody stopped it.” |
| note_04 | Under the East toll plaza | “A brake pad fell off the truck. I broke it in half with my hands.” |
| note_05 | Summit tea stall | “Duchess says I ask too many questions. She poured me tea anyway.” |
| note_06 | Yard behind Bash’s garage | “I told Uncle Bash everything tonight. I feel lighter.” |
| note_07 | Viewpoint at the Sea Link | “Lucan is afraid of something. He won’t say what.” |
| note_08 | Lighthouse steps, after mission 21 | “If you’re hearing this, little brother, you took the long way. Good. It’s the best road in the city.” |

### Police

| Heat | What comes |
| --- | --- |
| 1 | One patrol car follows |
| 2 | Two cars, and they try to box Veer in |
| 3 | Roadblocks with a gap to find |
| 4 | Spike strips and fast interceptors |
| 5 | Inspector D’Souza in person |

Breaking line of sight starts a 10-second search. Lights off and engine low makes Veer harder to find. Being stopped for four seconds means arrest: the player loses some money and restarts nearby.

### Rivals

- Rivals drive the same physics as the player and follow a racing line. They brake late, lift in rain and make mistakes when pressured.
- Catch-up help stays small: at most 6% speed up or down, never visible.
- Each rival has one habit players can learn. Biscuit cuts inside, the twins swap places, Duchess brakes early, Hammer wins the start, Badge pushes, Zero never makes the first mistake.

### Cars

| Car | Top speed | 0 to 100 km/h | Feel |
| --- | --- | --- | --- |
| Blue hatchback | 185 km/h | 8.5 s | Front-wheel drive, light, honest |
| Silver coupe | 255 km/h | 5.2 s | Rear-wheel drive, slides on purpose |
| Delivery van | 150 km/h | 12.5 s | Tall, leans, funny |
| Monsoon | 330 km/h | 3.1 s | Planted, loud, a little scary |
| Biscuit, twins, Duchess | 195 to 240 km/h | 5 to 8 s | Close to Veer’s car in that chapter |
| Hammer, Neon, The Professor | 250 to 270 km/h | 3.5 to 5 s | Each better than Veer at one thing |
| Badge, Zero | 300 to 330 km/h | 3 to 3.4 s | Zero equals Monsoon exactly |

Money buys three upgrade levels each for engine, tyres, brakes and boost. Upgrades carry over to the next story car.

### Controls and screen

- **Keyboard:** arrow keys or WASD to drive, Space for handbrake, Shift for boost, C for camera, L for lights, M for map, Esc for pause.
- **Also:** gamepad support, and touch steering on phones.
- **On screen while driving:** speed, small round map, clock and position. Nothing else unless the mission needs it.
- **Subtitles** are on by default, with the speaker’s name.

## Voice cast

Every line in this document is spoken aloud. Claude Code can make all of them for free on the computer with Kokoro, an open text-to-speech model that runs in Node.js and needs no account ([kokoro-js](https://app.unpkg.com/kokoro-js@1.2.1/files/README.md)).

| Character | Kokoro voice | Speed | How they speak |
| --- | --- | --- | --- |
| Veer | am_puck | 0.95 | Low, dry, few words. Never shouts. |
| Tara | af_bella | 1.0 | Warm and quick, a smile in it |
| Static | af_bella, disguised | 0.92 | Same voice as Tara, pitched down, heavy radio effect |
| Pip | af_kore | 1.12 | Fast, excited, honest |
| Uncle Bash | bm_george | 0.85 | Slow, tired, kind |
| Inspector D’Souza | bf_emma | 0.95 | Calm and exact. Quieter when angry. |
| Zero | bm_fable | 0.88 | Soft, polite, sad |
| Gideon Marsh | am_onyx | 0.9 | Friendly businessman, cold underneath |
| Biscuit | am_michael | 1.1 | Jokes with his mouth full |
| Tick | af_aoede | 1.05 | Bright, clipped |
| Tock | am_liam | 1.05 | Finishes Tick’s sentences at once |
| Duchess | bf_isabella | 0.9 | Elegant, amused |
| Hammer | am_fenrir | 0.82 | Deep, short sentences |
| Neon | af_sarah | 1.1 | Streamer energy, serious only in mission 13 |
| The Professor | bm_lewis | 0.95 | Precise, polite |
| Badge | am_eric | 1.05 | Cocky, then small |
| Police dispatch | af_nova | 1.05 | Flat radio voice |
| Marsh’s driver | am_echo | 1.0 | Rough, in a hurry |
| Unknown voice, after the credits | bm_daniel | 0.92 | Calm, far away |

**Effects**

- **Radio lines:** cut the sound below 300 Hz and above 3,400 Hz, add light distortion and a short click at the start and end.
- **Static:** the radio effect, plus pitch 4 semitones lower and quiet hiss. In mission 21, fade all of it away during the first line at the lighthouse. That change is the reveal.
- **In person:** no effect, with a little room echo in the garage, the underpass and the lighthouse.

**Upgrade later:** Kokoro is clear but does not act strongly. For the seven big scenes, better voices can replace the files one by one. Same file name, no code change.

## Voice script

Each line has an ID, and the sound file uses the same name, for example `m04_01.mp3`.

The key scenes in the chapters above are voiced too. Their lines are numbered from top to bottom: `m04_key_01`, `m04_key_02` and so on. The number is the mission named in the scene title. The ending scene is mission 25, and the prologue uses `m00_key_01`. Words in brackets are stage directions and are never spoken.

### Prologue and Chapter 1

| ID | Speaker | Line | When |
| --- | --- | --- | --- |
| m00_01 | Zero | Left lane is flooded. Don’t be a hero. | Race starts |
| m00_02 | Tara | A flooded lane is just a fast lane nobody else wants. | Straight after |
| m00_03 | Tara | Truck! No lights! | Truck appears |
| m00_04 | Veer | They lied about the bridge. Come home. | Reads the message after the title |
| m01_01 | Veer | Two years away, and this road still has the same potholes. | Start |
| m01_02 | Pip | Veer? Is that the old hatchback? I can hear it from here! | Halfway, by phone |
| m01_03 | Uncle Bash | You shouldn’t have come. One night. Then you go. | Arrives at the garage |
| m01_04 | Pip | Ignore him. He cleaned your room. | Straight after |
| m01_05 | Veer | Who scratched her name off? | Looks at the Board |
| m02_01 | Biscuit | Oh look, somebody brought a museum! | On the grid |
| m02_02 | Static | Don’t answer him. Don’t look at your radio either. Just drive. | Countdown |
| m02_03 | Static | Brake at the red shutter. Not before. | Third corner |
| m02_04 | Pip | You did it! You did it in that! | Finish |
| m03_01 | Static | Rain hides the road. So listen to me instead. | Start |
| m03_02 | Static | Left at the fountain, then through the arch. | Gate 7 |
| m03_03 | Veer | Nobody uses that arch. Only my sister did. | Inside the arch |
| m03_04 | Static | Then she had good taste. | Straight after |
| m04_01 | Biscuit | Two laps. Loser buys dinner. I know a guy. I am the guy. | On the grid |
| m04_02 | Static | He eats when he’s nervous. He’s eating now. | First lap |
| m04_03 | Biscuit | Hey! That’s my line! Get off my line! | Veer overtakes |
| m04_04 | Biscuit | My own streets. My own streets! | Veer wins |
| m05_01 | Police dispatch | All units, shift is live. Three forty. Racing reported in Old Market. | Clock hits 3:40 |
| m05_02 | Inspector D’Souza | Blue hatchback. Pull over now, and this stays a short night. | First contact |
| m05_03 | Static | She doesn’t get tired. Break her line of sight, then lights off. | After 30 seconds |
| m05_04 | Inspector D’Souza | Rana. I know that name. | Veer escapes |
| m06_01 | Tick | One of us blocks. | On the grid |
| m06_02 | Tock | And one of us wins. | Straight after |
| m06_03 | Static | They swap places at every crane. Go when they cross. | First crane |
| m06_04 | Tock | He went between us! | Veer passes both |
| m06_05 | Tick | Nobody goes between us. | Straight after |
| m06_06 | Tick | Every Thursday someone sends us a map. | After the race |
| m06_07 | Tock | It doesn’t say where to race. It says where not to. | Straight after |
| m06_08 | Pip | Close your eyes. Okay, open! One silver coupe. I cried twice building it. | Back at the garage |

### Chapters 2 and 3

| ID | Speaker | Line | When |
| --- | --- | --- | --- |
| m07_01 | Veer | The map says stay out of the harbour. So that’s where I’m going. | Start |
| m07_02 | Static | No lights, no plates. Stay back. Twenty-five metres, no closer. | Truck moves |
| m07_03 | Static | Too close! Drop back! | Player gets too near |
| m07_04 | Veer | There’s a police checkpoint. The barrier’s up, and there’s nobody in it. | End |
| m08_01 | Duchess | Young man, I don’t race strangers. Reach the top in three minutes, and we’ll be introduced. | Start, by radio |
| m08_02 | Static | Second gear for the hairpins. Let the car breathe. | First hairpin |
| m08_03 | Duchess | Your sister braked later. Not by much. Tea? | Summit |
| m09_01 | Duchess | Fog is honest, dear. It only hides things from people who hurry. | On the grid |
| m09_02 | Static | Watch her brake lights. When they vanish, turn. | Second hairpin |
| m09_03 | Duchess | Oh, very good. Very good indeed. | Veer overtakes |
| m09_04 | Duchess | Marsh trucks climb this road every Thursday at quarter past three. Tara asked me the same thing. Six days later she was gone. | After the race |
| m10_01 | Marsh’s driver | Wrong road, silver car. | First hit |
| m10_02 | Static | Three behind you. They want you angry. Don’t be. | After 20 seconds |
| m10_03 | Veer | I’m not hitting back. I’m just leaving. | Halfway |
| m10_04 | Hammer | You could have put my driver in the wall. You didn’t. Come and race me. | Finish, by radio |
| m11_01 | Hammer | Straight road. No tricks. No talking. | On the line |
| m11_02 | Pip | Shift near the top of the red. Near it, not in it! | First run |
| m11_03 | Hammer | One each. | If the score is 1-1 |
| m11_04 | Hammer | Good car. Good hands. | Veer wins |
| m12_01 | Neon | Three million people are watching, so please, be interesting. | Start |
| m12_02 | Neon | Okay, silver car! The chat is losing its mind! | Half the points |
| m12_03 | Pip | You’re famous! That’s good, right? That’s not good. | Finish |
| m12_04 | Gideon Marsh | Rana. Of course there would be another one. | Marsh watches the stream alone |
| m13_01 | Neon | Three rounds. The crowd shouts, but the numbers decide. | Start |
| m13_02 | Neon | Wider! They came here for smoke! | Second round |
| m13_03 | Neon | I’ve never shown this to anyone. I was on the bridge that night, and I kept filming. | After the race, camera off |
| m13_04 | Veer | The truck never touched her. | Watching the video |
| m13_05 | Neon | No. Look at the car behind her. | Straight after |
| m13_06 | Veer | Zero. | Video freezes on the matte black car |
| m14_01 | Static | Six cameras. Pass each one over two hundred. Let’s see who is watching. | Start |
| m14_02 | Pip | Nothing. No flash, no record. It’s like you’re a ghost. | Third camera |
| m14_03 | Veer | Six cameras, and every one of them is asleep. | Finish |
| m15_01 | The Professor | I built every camera in this city. I would like to know who blinds them. | Start |
| m15_02 | The Professor | You will not hear me overtake. Most people find that upsetting. | First minute |
| m15_03 | The Professor | Statistically, that should not have happened. | Veer wins |
| m15_04 | Veer | Who told Marsh that Tara had proof? | After the race |
| m15_05 | The Professor | One phone call, the night before she fell. Here is the number. I am sorry. | Straight after |
| m15_06 | Pip | Veer. That’s our number. | Quietly, by phone |
| m16_01 | Marsh’s driver | Get the silver car! Don’t let him reach the water! | Chase starts |
| m16_02 | Pip | I’m out, I’m safe! The garage is burning. Veer, don’t come back here! | After 40 seconds |
| m16_03 | Static | There’s no road left. The pier, Veer. Jump clear. Now! | Last 200 metres |
| m16_04 | Veer | That was the last thing I had. | On the pier, watching the bubbles |

### Chapters 4 and 5 and the ending

| ID | Speaker | Line | When |
| --- | --- | --- | --- |
| m17_01 | Biscuit | She pulls left, the door sticks, and she smells of onions. Be nice to her. | Hands over the van keys |
| m17_02 | Tick | Is he racing | On the grid |
| m17_03 | Tock | a food van? | Straight after |
| m17_04 | Hammer | Go on, van. | Last corner |
| m17_05 | Veer | Why are you all here? | Finish line, engine off |
| m17_06 | Duchess | You asked us questions, dear. Nobody ever does. | Straight after |
| m18_01 | Uncle Bash | I pulled her out of the bay the week after. Piece by piece, I put her back together. | Lifts the cover off Monsoon |
| m18_02 | Veer | You built this to say sorry. | Straight after |
| m18_03 | Uncle Bash | No. There’s no car big enough for that. I built her so you could finish it. | Gives him the keys |
| m18_04 | Uncle Bash | I’m going to the police now. I should have gone two years ago. | Walks away into the light |
| m19_01 | Inspector D’Souza | Grey coupe. That car is supposed to be at the bottom of the bay. | First contact |
| m19_02 | Inspector D’Souza | You drive like her. I chased her for three years. | Halfway |
| m19_03 | Inspector D’Souza | Bash told me everything. Now bring me proof. | Siren off, face to face |
| m19_04 | Veer | Why should I trust you? | Straight after |
| m19_05 | Inspector D’Souza | Because I’m the only one who shows up at three forty. | Straight after |
| m20_01 | Badge | Funny thing about sirens. They never follow me. | On the grid |
| m20_02 | Police dispatch | All units, grey coupe only. Repeat, grey coupe only. | First minute |
| m20_03 | Badge | You’re cheating! How are you cheating? | Veer overtakes |
| m20_04 | Badge | My father writes the roster for Marsh. This Thursday is the last run. After that, everyone who knows goes quiet. | After the race |
| m20_05 | Badge | He’s my dad. I didn’t want to know. | Straight after |
| m21_01 | Static | Veer, they’ve found my signal. Keep driving. Don’t come here. | Start |
| m21_02 | Veer | Where are you? | Straight after |
| m21_03 | Static | I said don’t. | Straight after |
| m21_04 | Pip | I’ve got it! The old lighthouse! Go, go, go! | After 15 seconds |
| m21_05 | Static | You never did listen. | Lighthouse in sight, the disguise slips |
| m22_01 | Zero | Good evening, Veer. She talked about you. | On the grid |
| m22_02 | Tara | Brake at the red shutter. Not before. | Old Market, third corner, her real voice |
| m22_03 | Zero | Nobody has stayed this close since her. | Cloud Pass |
| m22_04 | Tara | This is the bridge. Watch your right side. Please. | Enters the Sea Link |
| m22_05 | Veer | This is where she fell. This is where it ends. | Last 500 metres |
| m23_01 | Neon | We’re live. Good evening, everyone. Let me show you some trucks. | Start |
| m23_02 | Biscuit | Old Market is closed tonight! Kitchen’s orders! | Truck 2 |
| m23_03 | Hammer | This one is mine. This is for my brother. | Truck 3 |
| m23_04 | Tick | Left side. | Truck 4 |
| m23_05 | Tock | Right side. | Truck 4 |
| m23_06 | Duchess | I have the mountain, dear. Nobody passes me in fog. | Truck 5 |
| m23_07 | The Professor | All cameras are awake. Do smile, Mister Marsh. | Third truck stopped |
| m23_08 | Badge | Dispatch, this is Cole Fenn. The captain’s orders are fake. Ignore them. | Fourth truck stopped |
| m23_09 | Hammer | Open the doors. Let them see. | All five stopped |
| m24_01 | Gideon Marsh | Do you know how many people I employ? You’re a boy in a dead girl’s car. | Chase starts |
| m24_02 | Veer | She’s not dead. She’s on the radio. | Straight after |
| m24_03 | Tara | Hello, Gideon. | Straight after |
| m24_04 | Gideon Marsh | Raise the bridge! Raise it now! | Sea Link in sight |
| m24_05 | Tara | Don’t lift off, Veer. I never did. | Before the jump |
| m24_06 | Inspector D’Souza | Gideon Marsh, step out of the car. It’s three thirty-nine. I came in early. | Marsh is blocked |
| m25_01 | Tara | This seat is too far back. Who’s been sitting here? | Gets into the car |
| m25_02 | Pip | Bring it back in one piece! Or don’t. We’ll build another. | Start |
| m25_03 | Tara | Left. Now right. It’s longer than you think. | Cloud Pass |
| m25_04 | Veer | I know these corners now. | Straight after |
| m25_05 | Tara | I know you do. I missed saying it. | Straight after |
| m25_06 | Unknown voice | Is this the driver from Varuna Bay? We have a problem with our nights too. | After the credits |

### Lines for any race and free roam

Play these when the moment fits. Never repeat the same line within five minutes, and never talk over a story line.

Record the `gen_static` lines twice: once as Static, and once as Tara without the disguise. The game uses Tara’s version from mission 22 onwards.

| ID | Speaker | Line | When |
| --- | --- | --- | --- |
| gen_static_01 | Static | Left coming. | Left corner |
| gen_static_02 | Static | Right coming. | Right corner |
| gen_static_03 | Static | Hairpin. Patience. | Hairpin |
| gen_static_04 | Static | Standing water. Hold it straight. | Large puddle |
| gen_static_05 | Static | There’s a gap on the right. Use it. | Shortcut |
| gen_static_06 | Static | You’re faster than him. Prove it. | Close second place |
| gen_static_07 | Static | Breathe. You have time. | Player falls behind |
| gen_static_08 | Static | That’s it. That’s exactly it. | Clean fast section |
| gen_static_09 | Static | Get up. Go again. | After a crash |
| gen_static_10 | Static | Three o’clock. The roads are yours. | Clock hits 3:00 |
| gen_static_11 | Static | Five minutes left. Think about going home. | Clock hits 3:35 |
| gen_pip_01 | Pip | That noise is new. I don’t like new noises. | Heavy damage |
| gen_pip_02 | Pip | New parts are in! Come and see! | Upgrade available |
| gen_pip_03 | Pip | Did you just jump that? Did you jump my car? | Long jump |
| gen_veer_01 | Veer | Come on. Come on. | Close finish |
| gen_veer_02 | Veer | Not tonight. | Escapes police |
| gen_veer_03 | Veer | Nice car. Shame about the corner. | Rival crashes |
| gen_disp_01 | Police dispatch | Suspect vehicle heading north. All units respond. | Chase, going north |
| gen_disp_02 | Police dispatch | Roadblock is set. Do not let him through. | Heat 3 |
| gen_disp_03 | Police dispatch | We’ve lost visual. Search the side streets. | Player hides |
| gen_disp_04 | Police dispatch | Suspect is gone. Stand down. | Player escapes |
| gen_dsz_01 | Inspector D’Souza | I’ll take this one myself. | Heat 5 |
| gen_dsz_02 | Inspector D’Souza | Engine off. Hands on the wheel. | Player is stopped |

## Cutscenes

Every cutscene runs inside the game, in the same city, with the same cars, rain and light. Gameplay and story must look like one thing, so no pre-made video is used.

Real faces are the hardest thing to make believable in a browser. Film people the way a good director hides a small budget: from behind, in silhouette, in a wet window, or as hands on a wheel. The voice carries the feeling.

| Scene | Place | What the camera shows |
| --- | --- | --- |
| Prologue crash | Middle of the Sea Link | Behind Monsoon, then slow motion from the water as it falls. Cut to black on impact. Rain only. |
| The message | Dark workshop, inland town | Close on a cracked phone lighting up beside oily hands. |
| First look at the Board | The Board | Slow move along eight names. Stop on the scratched one. |
| Biscuit’s answer | Old Market | Two bonnets facing each other, steam from the food box between them. |
| Hammer’s answer | Freight Highway | Two men as silhouettes against passing truck lights. |
| Neon’s video | Neon Mile car park | A phone screen reflected in the window. The video plays small, then fills the screen. |
| Bash confesses | Bash’s garage | Bash with his back to us. Headlights slide across the wall one by one. |
| Garage fire | Bash’s garage | Seen in the mirror while driving away. The player stays in control. |
| Under the cover | Bash’s lock-up by the Sea Link | The cloth slides off Monsoon in one slow pull. No music until the engine starts. |
| The lighthouse | Old lighthouse | Stairs from Veer’s eyes. A woman at the radio, lit from behind. |
| Zero’s answer | Sea Link | Two cars stopped at the new barrier. A small memory card in a wet palm. |
| Marsh stops | South shore | Monsoon across the road, wipers still moving. One police car arrives slowly. |
| The last drive | City line | Monsoon passes the sign. The camera stays behind and watches the lights go. |

**Rules:** 20 to 60 seconds each, always skippable, and the drive starts from the exact position where the scene ends.

## Realistic look

Night, rain and wet roads do most of the work. They hide simple geometry and turn every lamp into a reflection.

### Weather and colour by chapter

| Chapter | Rain | Sky and fog | Main light |
| --- | --- | --- | --- |
| Prologue | Heavy, sideways | Black sky, spray everywhere | White headlights, cold bridge lamps |
| 1 | Light | Clear air, low clouds | Orange street lamps, shop signs |
| 2 | Steady | Thick fog on the mountain | Green-white harbour floodlights |
| 3 | Heavy, lightning | Dark blue, flashes | Hotel and tower lights, then fire |
| 4 | None, streets flooded | Flat grey dawn | Soft daylight, mirror-like water |
| 5 | Cyclone | Fast low clouds, spray | Power cuts. Headlights are often the only light. |
| Ending | None | Clear, stars | Moonlight, city glow behind |

### What makes it look real

- **Roads:** scanned asphalt material with cracks, patches, faded paint and tyre marks. A puddle mask makes low spots smooth and mirror-like while the rest stays rough.
- **Reflections:** screen-space reflections on wet roads and car paint, at half resolution and medium quality. Where they fail at screen edges, fall back to a reflection image captured per zone.
- **Car paint:** a clear coat over metallic colour, real glass, glowing brake lights, water drops on the body, dirt that builds up during a race.
- **Rain:** streaks near the camera, splashes on the road, spray behind tyres that grows with speed, drops on the lens in the bumper camera.
- **Street lamps:** one every 35 metres, with a soft glow in the wet air. Only the nearest eight cast real light on moving cars.
- **Buildings:** at least 12 modular designs per zone, with balconies, pipes, wires, signs, air conditioners and lit windows at random. No plain boxes within 60 metres of the road.
- **Life:** parked cars, scooters, plastic sheets moving in the wind, steam from drains, a few people under umbrellas at a distance, dogs asleep under shop roofs.
- **Camera:** field of view 62 degrees when slow and 78 at top speed, small shake from the road, light motion blur. Film-like tone mapping and soft bloom. No heavy filters.
- **Damage:** scratches, broken lamps and loose bumpers. The car never becomes undrivable outside mission 10.

**Avoid:** purple neon on everything, a perfectly clean city, giant arrows on the road, and cars that shine like plastic.

### Speed targets

| Setting | Device | Target |
| --- | --- | --- |
| High | Laptop or PC with a gaming graphics card | 60 frames a second at 1080p, everything on |
| Medium | Ordinary laptop | 60 frames at 900p, reflections at low quality |
| Low | Recent phone | 30 frames, no screen-space reflections, shorter view |

The game picks a setting by testing the device on first start. Load the city in 250-metre blocks around the player, with simpler models far away. First playable moment within 15 seconds on a normal connection, with less than 40 MB downloaded before it.

## Sound and music

- **Engines:** four recorded loops per car (idle, low, middle, high), blended by engine speed, with separate sounds for load, lift-off and gear change. Each story car must be recognisable with eyes closed.
- **Road:** tyre hiss on wet asphalt, a deeper rush through puddles, metal hum on the bridge, echo in the underpass and tunnels.
- **Weather:** rain on the roof changes with speed. Thunder arrives after the flash, later when it is far away.
- **City:** distant horns, dogs, a train, harbour cranes, wind on the pass. After 3:00 the city goes noticeably quieter.
- **Voices come first:** when anyone speaks, music drops by 8 decibels and engines by 4.

| Moment | Music |
| --- | --- |
| Free roam | Almost nothing. Low pads, rain, radio hiss. |
| Races in Chapters 1 and 2 | Tight drums and bass, builds on the last lap |
| Police chase | Fast percussion that rises with heat |
| Mission 16 | Music breaks apart as the garage burns, then silence on the pier |
| Mission 18 | One quiet piano line. The engine is the lead instrument. |
| Missions 22 to 24 | One continuous track in three parts, about 12 minutes, never stopping |
| Mission 25 | The prologue theme again, slower and warm |

Use only original or licensed music. No famous songs.

## Technology and files

If the current game already uses other tools and runs well, keep them and fit this plan to them. These are the defaults for anything missing.

| Job | Tool | Why |
| --- | --- | --- |
| 3D | three.js with WebGPURenderer | Reflections and film effects built in. It [falls back to WebGL 2](https://threejs.org/manual/pages/webgpurenderer.html) when WebGPU is missing. |
| Wet reflections | three.js [SSRNode](https://threejs.org/docs/pages/SSRNode.html) | Start at quality 0.5 and half resolution |
| Driving physics | Rapier, [vehicle controller](https://rapier.rs/javascript3d/classes/DynamicRayCastVehicleController.html) | Separate engine force, brake, steering, suspension and grip for each wheel |
| Voices | kokoro-js, run once in Node.js | Free, works offline after one download, files are ready before the game starts |
| Sound | Web Audio API | Blends engine loops and adds the radio effect live |
| Project | Vite and TypeScript | Quick to run and to publish as a website |

**Two warnings about WebGPURenderer:** three.js still calls it experimental, and old `ShaderMaterial` and `EffectComposer` code does not run on it. If the current game uses either, test the new renderer in a separate branch and switch only when it looks better and runs as fast. Pin the three.js version.

### Folders

```
public/
  models/cars/        monsoon.glb, silver_coupe.glb, blue_hatchback.glb ...
  models/city/        old_market/, harbour/, neon_mile/, cloud_pass/, props/
  textures/           asphalt, concrete, brick, metal, signs
  audio/voice/        m01_01.mp3, m04_key_01.mp3, note_01.mp3 ...
  audio/engine/       monsoon_idle.ogg, monsoon_high.ogg ...
  audio/music/
src/
  data/missions/      m00.json to m25.json
  data/voice.json     id, speaker, text, voice, speed, effect
  data/world.json     places, roads, zones, weather by chapter
  data/cars.json      top speed, acceleration, grip, weight
  game/               missions, police, rivals, clock, save
  world/              roads, buildings, rain, traffic, loading
  render/             materials, reflections, camera, quality settings
  audio/              engine, voice, radio effect, music
scripts/
  make-voices.mjs     reads voice.json and writes every missing voice file
```

### Mission file

Story, places and lines live in data, never inside the code. Every mission uses this shape:

```json
{
  "id": "m04",
  "name": "Biscuit, No. 8",
  "type": "duel",
  "chapter": 1,
  "clock": "03:05",
  "playerCar": "blue_hatchback",
  "start": { "x": -700, "z": 120 },
  "route": "old_market_loop_reverse",
  "laps": 2,
  "rivals": ["biscuit"],
  "win": { "position": 1 },
  "voice": [
    { "id": "m04_01", "on": "grid" },
    { "id": "m04_02", "on": "time", "seconds": 25 },
    { "id": "m04_03", "on": "player_overtakes", "target": "biscuit" },
    { "id": "m04_04", "on": "win" }
  ],
  "after": { "cutscene": "m04_key", "unlocks": ["m05"] }
}
```

## What you must provide

Claude Code can write the code, build the roads, run the story and create the voices. It cannot make a realistic car from code alone. Without real car models the game will drive well but look like a toy, so this is the most important part of your work.

| What | How many | Needed by | Where to get it |
| --- | --- | --- | --- |
| Monsoon and the blue hatchback | 2 models | Phase 1 and 2 | 3D model shops, with a royalty-free licence and an invented design |
| Silver coupe and delivery van | 2 models | Phase 6 and 8 | Same |
| Rival cars | 8 models (the twins share one) | Phase 5 to 9 | Same. One body can serve two rivals with new paint and parts. |
| Police car, Marsh car, Marsh truck | 3 models | Phase 5 and 6 | Same |
| Traffic | 4 simple models | Phase 5 | Same, less detail is fine |
| Road, wall and building materials | About 30 | Phase 1 to 3 | [Poly Haven](https://polyhaven.com/license), free for any use, no credit needed |
| Engine, tyre and rain sounds | About 60 | Phase 2 onwards | [Sonniss GDC 2020 bundle](https://bedroomproducersblog.com/2020/09/22/sonniss-gdc-2020-bundle/), free for commercial games, includes car engines |
| Signs, billboards, portraits, the Board | About 40 images | Phase 3 onwards | Higgsfield images |

**Car model checklist**

- [ ] File type is `.glb`
- [ ] Four wheels are separate parts, so they can turn and steer
- [ ] 30,000 to 80,000 triangles
- [ ] Glass, lights and body have separate materials
- [ ] No brand badge, and not a copy of a famous car
- [ ] The licence allows use in a published game

**Higgsfield:** on 30 December 2026 this account could make images for free on eight image models. Voices, music and 3D models were not in that free list and use credits. So use Higgsfield for signs, posters and portraits first, and spend credits only on better voices for the seven big scenes.

## Build order

Phase 5 already gives a small complete game that can be shared. Everything after it adds chapters.

| Phase | Build | Finished when |
| --- | --- | --- |
| 1 Look test | One 300 m street in Old Market at night in rain, one car, full reflections | The user sees screenshots and says it looks real, at 60 frames a second on their computer |
| 2 Driving | Physics, camera, engine sound, Old Market loop, all four story cars (plain stand-in bodies are fine for missing models) | One lap is fun with no rivals, and each car feels different |
| 3 The city | All roads, six zones, 12 story places, loading in blocks | Drive from the East toll plaza to the lighthouse and on to the city line with no loading screen, holes or floating objects |
| 4 Story engine | Mission files, voices, subtitles, 3:00 clock, map, saving | Every voice file exists, and mission 1 plays from start to end |
| 5 Prologue and Chapter 1 | Missions 0 to 6, rivals, police, first cutscenes | A person who has not read this document can finish it alone |
| 6 Chapter 2 | Missions 7 to 11, fog, trucks, drag race | All five missions can be won and lost correctly |
| 7 Chapter 3 | Missions 12 to 16, drift scoring, garage fire | The garage stays burned in free roam after mission 16 |
| 8 Chapter 4 | Missions 17 to 21, dawn, flooded streets, lighthouse scene | The Static reveal works with sound alone, eyes closed |
| 9 Chapter 5 and ending | Missions 22 to 25, cyclone, five trucks, bridge jump, credits | Missions 22 to 24 play as one night with no menu between them |
| 10 Finish | Voice notes, street races, upgrades, settings, phone version | One full playthrough with no errors on High and Low |

## Sources

Checked on Dec 30, 2026. Read each licence again before publishing the game.

- [kokoro-js](https://app.unpkg.com/kokoro-js@1.2.1/files/README.md): voice names, Node.js use
- [three.js WebGPURenderer](https://threejs.org/manual/pages/webgpurenderer.html): fallback, limits, experimental status
- [three.js SSRNode](https://threejs.org/docs/pages/SSRNode.html): wet road reflections
- [Rapier vehicle controller](https://rapier.rs/javascript3d/classes/DynamicRayCastVehicleController.html): driving physics
- [Poly Haven licence](https://polyhaven.com/license): free materials and models
- [Sonniss GDC 2020 bundle](https://bedroomproducersblog.com/2020/09/22/sonniss-gdc-2020-bundle/): free game sounds
