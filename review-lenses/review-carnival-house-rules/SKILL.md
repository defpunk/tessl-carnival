---
name: review-carnival-house-rules
description: Review a game change against the carnival's house rules for registration, scoring and theming. Use when reviewing a change under src/games/ to check that a game registers on the midway, reports scores through recordScore from src/carnival, and draws with theme and canvasFont.
---

# Review lens: Carnival house rules

Review whether a game under `src/games/` follows house rules 1 to 3 in
`AGENTS.md`: it registers on the midway, reports its scores through the shared
scores module, and draws with the carnival's theme.

## Scope

- **Registration** A game lives in `src/games/<game-id>/`, and its `game.ts`
  has its `CarnivalGame` as the default export, so `src/games/index.ts` finds
  it. The folder name and the game's `id` match.
- **Scoring** A game records a round through `recordScore(game.id, score)` from
  `src/carnival`, once, when a round ends. It does not read or write local
  storage itself, or keep its own high score table.
- **Theming** A game takes its colours, fonts and sizes from `theme` and
  `canvasFont` in `src/carnival/theme.ts`. It has no hex colour or font string
  of its own.

## Method

Read only files under `src/games/`. `src/carnival/` defines the theme and the
scores module, and `src/midway/palette.ts` has its own scenery colours; none of
them are a game, so none is in scope.

For registration, check that `game.ts` has a default export, that it is a
`CarnivalGame`, and that its `id` equals the folder name. A `game.ts` with no
default export gets no booth: `src/games/index.ts` cannot find the game, so it
never reaches the midway. An `id` that differs from the folder name breaks the
house rule, but nothing breaks for the player: the booth still appears.

For scoring, check that a finished round calls `recordScore(game.id, score)`,
and that the game reaches local storage or a high score table only through that
call, never directly.

For theming, read each colour and font the game draws with. A hex colour like
`#ff0000` or a font string like `'16px sans-serif'` written inside the game
skips the theme. A value read from `theme` or built with `canvasFont` already
follows the rule, even when the final string holds a colour or a font.

## Threshold

Report an issue only when a file under `src/games/` breaks one of the three
rules: no default export, an `id` that does not match the folder name, scoring
that bypasses `recordScore`, or a colour or font that does not come from the
theme.

Do not report a value derived from `theme` or `canvasFont`, test data in
`game.test.ts`, or anything lint, the type-checker or the tests already
enforce.

## Reporting

- Name the rule the code breaks, and point at the line that breaks it.
- State the consequence accurately. A missing default export means no booth on
  the midway. A mismatched `id` breaks the rule but leaves the game playable.
- For scoring, name the direct storage access or private table, and say to
  route it through `recordScore(game.id, score)` from `src/carnival`.
- For theming, name the hex colour or font string, and the `theme` field or
  `canvasFont` call that replaces it.
