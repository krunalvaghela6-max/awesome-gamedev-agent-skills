# Working on the game

The owner's game is **Thunder Shift**, in `games/thunder-shift/`. When they say "my game",
they mean this one. They often write Gujarati in Latin letters: answer the same way, in plain words.

## Every game request: find the best skill, then do the work

The owner only describes what they want. Choosing the skill is your job.

1. **Look in this repository first.** Read `router/SKILL.md` and follow it to the closest
   guide in `skills/<group>/<name>/SKILL.md`. Those folders are not in the session's skill list, so
   open the files directly. Also check the skills in `.claude/skills/`.
2. **Search online only if nothing here fits.** Use the `find-skills` skill. In a cloud
   session, run `NODE_USE_ENV_PROXY=1 npx skills find <topic>`; the environment must allow
   `skills.sh`. Compare installs and source, and read the skill's files before suggesting it.
3. **Ask before installing a new skill.** Name it, its source and why it is better.
   Skills already in this repository need no question.
4. **Do the work and test it** by running the game in a browser (`web-game-playtest`),
   not only by reading code.
5. **Report** what changed, what was tested and which skill was used.

If no skill fits, say so and do the work anyway.

## Before changing the game

- **Find the newest version.** Work may sit on an unmerged branch. Run `git fetch origin` and
  compare `main` with recent `claude/*` branches that touch `games/thunder-shift/`. If a branch
  is ahead of `main`, tell the owner and agree which one to build on.
- If `games/thunder-shift/THUNDER_SHIFT.md` exists, read it. Its story and rules come first.
- `games/thunder-shift/index.html` is several megabytes, with images and fonts embedded in a
  few huge lines. Search it with `cut -c1-300` and read line ranges. Never print it whole.
- The game draws with its own WebGL code, without three.js. Use the `threejs-*` skills for
  ideas and technique, and do not add the library unless asked.
- Keep features that work. Ask before removing one.
