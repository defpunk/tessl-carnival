# Rope a Reindeer

Reindeer run round a snowy track in a loop. Lasso them as they pass.

## How to play

- Move the mouse to aim, and click to drop the lasso at that spot. The ring
  shows how close a reindeer has to be.
- The lasso takes a moment to drop, so aim a little ahead of the reindeer.
- You have 8 throws. The round ends when the last throw is back up.
- Click again on the game over screen to play another round.

## Scoring

Each reindeer has a number on its tag: 5, 10, 25 or 50. You only see it once you
rope the reindeer, and that number is what it scores. Small numbers are the most
common: 5 and 10 are three times as likely as 25 or 50. A throw that misses
scores nothing.

A roped reindeer goes back on the track at the far side with a new number.

Your final score is saved to the carnival's score board when the round ends.

The game was Hook a Duck, and it keeps that game's id, `hook-a-duck`, so its
saved scores and its `#/play/hook-a-duck` link still work.

## Files

- `game.ts`: the game logic (`createState`, `throwLasso`, `step`, `reindeerAt`,
  `reindeerPosition`) and the `ropeAReindeer` entry, the default export the
  midway finds.
- `game.test.ts`: tests for the game logic.
