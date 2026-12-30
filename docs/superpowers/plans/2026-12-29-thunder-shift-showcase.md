# Thunder Shift showcase implementation plan

> Done, then removed on 2026-12-30. See the note at the top of the design.

**Goal:** Add the Garage showcase described in the
[design](../specs/2026-12-29-thunder-shift-showcase-design.md).

**Architecture:** One self-contained section in `games/thunder-shift/index.html`, placed just
before the `/*RUN*/` marker, plus small hooks where the game already switches on `state`.
Programs compile on first open. No save data is added.

## Review focus

- Losing the graphics context mid-film must return to the Garage, not show the error page.
- Leaving must restore the Garage camera, resolution and `cfg`.
- Muting mid-film must silence sounds that are already scheduled.
- A flick must not also pause or leave the camera turned.
- Portrait phones must see the whole car and reach every control.

## Tasks

- [x] **Timeline and controls:** `showStep(t)`, `openShow()`, `closeShow()`, `showMenu(id)`,
  `showKey(code)`. Eleven chapters totalling 49 seconds.
- [x] **Studio renderer:** `paintShow()` with a light-visibility atlas, floor mirror, layered
  paint shader and a post pass with anti-aliasing, bloom and close-up focus.
- [x] **Sound:** `showSound(id)` through one gain node that pause, mute and close can cut.
- [x] **Verification:** `tests/web/thunder-shift-showcase.test.mjs` drives the real page in Chromium.
