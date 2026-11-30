# Whack-a-Gnome

Gnomes pop up from a grid of nine holes. Whack them before they drop back down.

## How to play

- Click a gnome while it's up to whack it.
- Each gnome stays up for a short time, then drops back down. As the round goes
  on, gnomes pop up more often and stay up for less time: from 1.4 seconds up
  and a new gnome every second at the start, to 0.6 seconds up and a new gnome
  every 0.35 seconds at the end.
- The round lasts 30 seconds.
- Click again on the game over screen to play another round.

## Scoring

Each gnome you whack scores 10 points. A click on an empty hole, or between the
holes, scores nothing and costs nothing.

Your final score is saved to the carnival's score board when the round ends.

## Files

- `game.ts`: the game logic (`createState`, `step`, `whack`, `popUp`, `upTime`,
  `popInterval`) and the `whackAMole` entry, the default export the midway finds.
- `game.test.ts`: tests for the game logic.
