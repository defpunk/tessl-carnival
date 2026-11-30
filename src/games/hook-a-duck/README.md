# Hook a Duck

Rubber ducks float round a stream in a loop. Hook them as they pass.

## How to play

- Move the mouse to aim, and click to lower the hook at that spot. The ring
  shows how close a duck has to be.
- The hook takes a moment to go down, so aim a little ahead of the duck.
- You have 8 casts. The round ends when the last cast is back up.
- Click again on the game over screen to play another round.

## Scoring

Each duck has a number on its base: 5, 10, 25 or 50. You only see it once you
hook the duck, and that number is what it scores. Small numbers are the most
common: 5 and 10 are three times as likely as 25 or 50. A cast that misses
scores nothing.

A hooked duck goes back in the stream at the far side with a new number.

Your final score is saved to the carnival's score board when the round ends.

## Files

- `game.ts`: the game logic (`createState`, `cast`, `step`, `duckAt`,
  `duckPosition`) and the `hookADuck` entry, the default export the midway finds.
- `game.test.ts`: tests for the game logic.
