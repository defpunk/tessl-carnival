# Ring Toss

Land rings on the necks of the snowmen at the back of the booth before you run
out.

## How to play

- Move the mouse to aim, and click to toss a ring. A faint ring shows where it
  will land.
- The aim drifts gently left and right, so time your toss.
- You have 8 rings. The round ends when the last ring has landed.
- Click again on the game over screen to play another round.

## Scoring

A ring scores when it lands on a snowman's neck, between the head and the body.
Snowmen further back are smaller, so their necks are harder to catch, and they
score more:

| Row    | Points |
| ------ | ------ |
| Back   | 30     |
| Middle | 20     |
| Front  | 10     |

A ring that misses every neck scores nothing. Your final score is saved to the
carnival's score board when the round ends.

## Files

- `game.ts`: the game logic (`createState`, `toss`, `step`, `ringsNeck`,
  `wobble`) and the `ringToss` entry, the default export the midway finds.
- `game.test.ts`: tests for the game logic.
