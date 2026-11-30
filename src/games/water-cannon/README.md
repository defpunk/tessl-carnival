# Snowball Fight

Snowball the elves dancing along the three rails before you run out of
snowballs. The booth's folder and id are still `water-cannon`, so play links and
saved scores from before keep working.

## How to play

- Move the mouse to aim the snowball gun, and click to throw a snowball.
- The elves hop up and down as they dance along their rails, so aim where they
  are, not where their feet land.
- You have 15 snowballs. The game ends when you have thrown them all and the
  last one has landed.
- Click again on the game over screen to play another round.

## Scoring

Each elf scores 10 points for every 60 px/s of speed, rounded up:

| Rail   | Speed    | Points |
| ------ | -------- | ------ |
| Top    | 180 px/s | 30     |
| Middle | 120 px/s | 20     |
| Bottom | 60 px/s  | 10     |

Your final score is saved to the carnival's score board when the game ends.

## Files

- `game.ts`: the game logic (`createState`, `fire`, `step`, `scoreForHit`,
  `danceOffset`) and the `snowballFight` entry, the default export the midway
  finds.
- `game.test.ts`: tests for the game logic.
