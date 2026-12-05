/**
 * Games categories with their `order`: the sideways rows on the Games page (pages/games.astro)
 * appear in ascending order. A category shows only once a game uses it. The names are also
 * the allowed values for a game's `categories` (content.config.ts), so a typo fails the build.
 * Same pattern as lib/project-categories.ts.
 */
export const gameCategoryOrder = {
  Action: 2,
  Strategy: 3,
  RPG: 4,
  Adventure: 5,
  "Unreleased Games": 1
} as const;

export type GameCategory = keyof typeof gameCategoryOrder;

/** Category names, for the content schema (any order). */
export const gameCategoryNames = Object.keys(gameCategoryOrder) as [GameCategory, ...GameCategory[]];
