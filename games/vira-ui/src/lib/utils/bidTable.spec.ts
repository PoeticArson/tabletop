import { describe, expect, it } from 'vitest'
import { BidColour, BidLadder, Contract } from '@tabletop/vira'
import { BidGroupKind, bidTable, cellTitle } from './bidTable.js'

describe('the bid table', () => {
    const groups = bidTable({ tringel: true })
    const group = (kind: BidGroupKind) => groups.find((candidate) => candidate.kind === kind)

    it('offers every bid of the ladder once', () => {
        const cells = groups.flatMap((group) => group.rows.flatMap((row) => row.cells))
        expect(cells).toHaveLength(BidLadder.length)
    })

    it('groups the contracts as Gallardo’s table does, each in rank order', () => {
        expect(groups.map((group) => group.rows.map((row) => row.contract))).toEqual([
            [
                Contract.Begar,
                Contract.SevenSpel,
                Contract.EightSpel,
                Contract.NineSpel,
                Contract.Vira
            ],
            [
                Contract.Turne6,
                Contract.Vingel6,
                Contract.Turne7,
                Contract.Vingel7,
                Contract.Turne8,
                Contract.Vingel8,
                Contract.Tringel9
            ],
            [
                Contract.KopMisar1,
                Contract.KopMisar2,
                Contract.KopMisar3,
                Contract.KopMisar4,
                Contract.KopMisar5,
                Contract.KopMisar6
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
        const royale = group(BidGroupKind.SoloMisar)?.rows.at(-1)
        expect(royale?.cells).toEqual([
            { bid: { contract: Contract.SoloGrandeMisarOuverteRoyale }, pinnar: 32 }
        ])
        expect(royale?.rank).toBe(38)
    })

    it('makes a turned contract one bid, paying the pinnar of the trumps turned', () => {
        const tringel = group(BidGroupKind.Turned)?.rows.at(-1)
        expect(tringel?.cells).toEqual([
            { bid: { contract: Contract.Tringel9 }, pinnar: 3, turnedPinnar: [3, 5, 11] }
        ])
        const cell = tringel?.cells[0]
        expect(tringel && cell && cellTitle(tringel, cell)).toBe(
            'Tringel 9: 3, 5 or 11 pinnar from or to each opponent with Common, Second Preference or Preference trumps turned. Pool: won +3 betar, lost −3 betar, codille −6 betar'
        )
    })

    it('leaves tringel 9 out of a game set up without it', () => {
        const rows = bidTable({ tringel: false }).flatMap((candidate) => candidate.rows)
        expect(rows.some((row) => row.contract === Contract.Tringel9)).toBe(false)
    })

    it('says in each cell’s tooltip what the bid pays', () => {
        const begar = groups[0]?.rows[0]
        const cell = begar?.cells[2]
        expect(begar && cell && cellTitle(begar, cell)).toBe(
            'Begär in Preference: 1 pinne from or to each opponent with Preference trumps. Pool: won +1 bet, lost −1 bet, codille −2 betar'
        )
    })
})
