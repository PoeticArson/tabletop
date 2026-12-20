import { describe, expect, it } from 'vitest'
import { BidColour, BidLadder, Contract } from '@tabletop/vira'
import { bidTable, cellTitle } from './bidTable.js'

describe('the bid table', () => {
    const groups = bidTable()

    it('offers every bid of the ladder once', () => {
        const cells = groups.flatMap((group) => group.rows.flatMap((row) => row.cells))
        expect(cells).toHaveLength(BidLadder.length)
    })

    it('groups the stock contracts, the solos and the misärs, each in rank order', () => {
        expect(groups.map((group) => group.rows.map((row) => row.contract))).toEqual([
            [
                Contract.Begar,
                Contract.SevenSpel,
                Contract.EightSpel,
                Contract.NineSpel,
                Contract.Vira
            ],
            [
                Contract.Solo6,
                Contract.Solo7,
                Contract.Solo8,
                Contract.Solo9,
                Contract.Solo10,
                Contract.Solo11,
                Contract.Solo12,
                Contract.SoloVira
            ],
            [
                Contract.SoloPetiteMisar,
                Contract.SoloGrandeMisar,
                Contract.SoloPetiteMisarOuverte,
                Contract.SoloPetiteMisarOuverteRoyale,
                Contract.SoloGrandeMisarOuverte,
                Contract.SoloGrandeMisarOuverteRoyale
            ]
        ])
    })

    it('shows the pinnar of each trump category under its bid', () => {
        const vira = groups[0]?.rows.find((row) => row.contract === Contract.Vira)
        expect(vira?.cells.map((cell) => [cell.bid.colour, cell.pinnar])).toEqual([
            [BidColour.Plain, 2],
            [BidColour.Colour, 4],
            [BidColour.Preference, 8]
        ])
        const royale = groups[2]?.rows.at(-1)
        expect(royale?.cells).toEqual([
            { bid: { contract: Contract.SoloGrandeMisarOuverteRoyale }, pinnar: 32 }
        ])
        expect(royale?.rank).toBe(38)
    })

    it('says in each cell’s tooltip what the bid pays', () => {
        const begar = groups[0]?.rows[0]
        const cell = begar?.cells[2]
        expect(begar && cell && cellTitle(begar, cell)).toBe(
            'Begär in Preference: 1 pinne from or to each opponent with Preference trumps. Pool: won +1 bet, lost −1 bet, codille −2 betar'
        )
    })
})
