import { pileOf, trickOnTable, type TrickTable } from './trickMotion.js'

// The cards lying face down in a player's pile, or in the jackpot: the tricks that went to it, but
// for one still on the table.
// `keep`: the viewer keeps won tricks on the table until the next lead (see trickOnTable).
export function wonCardCount(table: TrickTable, pileId: string, keep = true): number {
    const onTable = trickOnTable(table, keep)
    return table.tricks
        .filter((trick) => pileOf(trick, table) === pileId && trick !== onTable)
        .reduce((count, trick) => count + trick.plays.length, 0)
}
