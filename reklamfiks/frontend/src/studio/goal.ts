/** How many of the ten strips are torn off. A strip comes off 5% early, so ten packs for CHF 99 reach a goal of CHF 1000. */
export const tornStrips = (monthCents: number, goalCents: number): number =>
  goalCents > 0 ? Math.min(10, Math.floor(monthCents / (goalCents / 10) / 0.95)) : 0
