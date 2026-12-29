# Thunder Shift: store listing

Copy each value into the matching field.

## Names
- **App title** (max 30): Thunder Shift: Street Racing
- **Package name:** com.thundershift.game
- **Category:** Game / Racing
- **Tags:** racing, car, drift, 3D, driving, police chase, offline
- **Default language:** English (United States)
- **Price:** Free

## Short description (max 80)
Outrun the police, drift and tap perfect nitro in a 3D offline street racer.

## Full description (max 4000)
One black box. One missing brother. A whole city on your tail.

Thunder Shift is a fast 3D street racing game set in Iron Harbor. The car accelerates by itself, so you can focus on steering, drifting and hitting nitro at the perfect moment.

12 CARS
Drive a drift coupe, a super SUV, an electric hypercar, an endurance prototype and more. Change paint, stripes, rims and spoiler, then upgrade engine, tyres, nitro and armor.

EASY CONTROLS
• Tilt, tap to steer, steering wheel or classic buttons
• Tap Brake in a turn to drift
• Tap Nitro again in the red zone for a Perfect Nitro
• Works with game controllers

STORY AND MODES
• 12-chapter story in three acts
• Pursuit: slip past roadblocks and reach the exit
• Outrun: survive as long as you can against the clock
• Circuit, Time Trial, Drift Attack and Knockout

BUILT FOR YOUR PHONE
• Wet roads, reflections, smoke and nitro effects
• Adjusts resolution to suit your phone
• Photo mode for sharing your car
• Play offline, no account needed

Can you clear Iron Harbor's name before the city goes dark?

## Release notes
First release: 12 cars, 4 tracks, 12 story chapters and 6 race modes.

## Web portals (CrazyGames, itch.io)
- **One-line pitch:** Escape the police, drift and time your nitro in a 3D street racer.
- **Orientation:** Landscape and portrait. **Devices:** desktop, tablet, mobile.
- **Desktop controls:** A/D or arrows steer (automatic gas), S brakes or drifts in a turn, Shift nitro, E Thunder, C camera, P pause.
- **Mobile controls:** Tilt or tap left/right to steer, Brake and Nitro buttons.
- **itch.io:** Kind of project "HTML", tick "This file will be played in the browser", viewport 1280 x 720, tick "Mobile friendly" and "Fullscreen button".

## CrazyGames
- **File:** Thunder-Shift-CrazyGames.zip. Use this only on CrazyGames; use Thunder-Shift-web.zip elsewhere.
- **SDK:** Yes, HTML5 SDK v3. It includes midgame ads between races, a rewarded ad that doubles race credits, gameplay events, cloud saves and the site's mute setting.
- **Ads during Basic Launch:** None are shown. The game continues normally.
- **Progress save:** Yes, through the SDK data module.
- **Rebuild:** `python3 games/thunder-shift/crazygames/build.py output.zip`

## Google Play declarations (version 1.1.0, with AdMob)
Read each question yourself before you submit. You are the one declaring the answers.
- **Ads:** Yes, the app contains ads.
- **Advertising ID:** Yes, used for advertising. The AdMob SDK adds the AD_ID permission.
- **App access:** All functionality is available without special access.
- **Data safety:** The game itself collects nothing, but the AdMob SDK does. Declare these as collected and shared, for advertising, analytics and fraud prevention: approximate location (estimated from the IP address), app interactions, diagnostics, and device or other IDs. Check them against Google's current page: https://developers.google.com/admob/android/privacy/play-data-disclosure
- **Target audience:** 13 and over. Do not include children: that brings the Families policy, and this build is not set up for it. Ads are limited to a T (teen) rating.
- **Content rating questionnaire:** Racing game. Car crashes and police chases, no blood, no injured people, no weapons, no gambling, no chat, no user content, no real-money purchases. Contains ads.
- **Government, finance, health, news:** No.

## AdMob setup
1. In AdMob, add an Android app and create two ad units: one **Interstitial** and one **Rewarded**.
2. Put the app ID and both ad unit IDs in `android/ads.properties`, then rebuild. The current IDs are Google's test IDs and earn nothing.
3. In AdMob, open **Privacy & messaging** and publish a European regulations message. The app shows it where it is needed.
4. Put an `app-ads.txt` file, with the line AdMob gives you, on the developer website listed in Google Play.
5. Never tap your own live ads. Google can close the account for it.

## Graphics
| File | Used for |
|---|---|
| icon-512.png | Google Play icon |
| feature-graphic-1024x500.jpg | Google Play feature graphic |
| screenshot-1 to 6 (1920x1080) | Phone screenshots, all stores |
| cover-1920x1080, 800x1200, 800x800 | Web portal covers |
| itch-cover-630x500.jpg | itch.io cover |
