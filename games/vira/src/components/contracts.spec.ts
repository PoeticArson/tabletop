import { describe, expect, it } from 'vitest'
import { Suit } from './cards.js'
import {
    BidColour,
    BidLadder,
    bidValue,
    Contract,
    Contracts,
    definitionOf,
    Exposure,
    gaskMisarDefinition,
    isWellFormedBid,
    mayPlayGaskMisar,
    StockUse,
    offeredBids,
    trumpsAllowed
} from './contracts.js'

describe('the Stockholm bid table', () => {
    it('lists all 40 contracts in rising rank', () => {
        const ranks = Contracts.map((definition) => definition.rank)
        expect(ranks).toEqual(Array.from({ length: 40 }, (_, index) => index + 1))
        expect(Contracts.map((definition) => definition.contract)).toEqual([
            Contract.Begar,
            Contract.Turne6,
            Contract.SevenSpel,
            Contract.Vingel6,
            Contract.Gask0,
            Contract.Gok,
            Contract.Turne7,
            Contract.KopMisar1,
            Contract.Gask1,
            Contract.EightSpel,
            Contract.Vingel7,
            Contract.Turne8,
            Contract.KopMisar2,
            Contract.Gask2,
            Contract.Solo6,
            Contract.Vingel8,
            Contract.KopMisar3,
            Contract.Gask3,
            Contract.NineSpel,
            Contract.KopMisar4,
            Contract.Gask4,
            Contract.Tringel9,
            Contract.KopMisar5,
            Contract.Gask6,
            Contract.Solo7,
            Contract.KopMisar6,
            Contract.Gask5,
            Contract.Solo8,
            Contract.Vira,
            Contract.SoloPetiteMisar,
            Contract.Solo9,
            Contract.SoloGrandeMisar,
            Contract.Solo10,
            Contract.SoloPetiteMisarOuverte,
            Contract.SoloPetiteMisarOuverteRoyale,
            Contract.Solo11,
            Contract.SoloGrandeMisarOuverte,
            Contract.SoloGrandeMisarOuverteRoyale,
            Contract.Solo12,
            Contract.SoloVira
        ])
    })

    it('ranks a bid in colour over it plain, and in Preference over both, below the next', () => {
        const values = BidLadder.map(bidValue)
        expect(values).toEqual([...values].sort((a, b) => a - b))
        expect(new Set(values).size).toBe(values.length)
        expect(BidLadder.slice(0, 5)).toEqual([
            { contract: Contract.Begar, colour: BidColour.Plain },
            { contract: Contract.Begar, colour: BidColour.Colour },
            { contract: Contract.Begar, colour: BidColour.Preference },
            { contract: Contract.Turne6 },
            { contract: Contract.SevenSpel, colour: BidColour.Plain }
        ])
    })

    it('bids turné, vingel and tringel without a colour: the turned cards decide trumps', () => {
        expect(isWellFormedBid({ contract: Contract.Vingel7 })).toBe(true)
        expect(isWellFormedBid({ contract: Contract.Vingel7, colour: BidColour.Plain })).toBe(false)
    })

    it('leaves tringel 9 out of a game set up without it', () => {
        const tringel = (tringel: boolean) =>
            offeredBids({ tringel }).some((bid) => bid.contract === Contract.Tringel9)
        expect(tringel(true)).toBe(true)
        expect(tringel(false)).toBe(false)
    })

    it('gives the gambling contracts and köpmisär their own rows (Stockholm, Gallardo)', () => {
        expect(definitionOf(Contract.Turne8)).toMatchObject({
            turned: 1,
            tricks: 8,
            pool: { won: 2, lost: 1, codille: 2 },
            secondExchangePool: { won: 1, lost: 3, codille: 5 }
        })
        expect(definitionOf(Contract.Vingel8)).toMatchObject({
            turned: 2,
            pool: { won: 2, lost: 2, codille: 4 },
            secondExchangePool: { won: 1, lost: 6, codille: 10 }
        })
        expect(definitionOf(Contract.Tringel9)).toMatchObject({
            turned: 3,
            tricks: 9,
            pool: { won: 3, lost: 3, codille: 6 },
            secondExchangePool: { won: 1, lost: 9, codille: 15 }
        })
        expect(definitionOf(Contract.KopMisar1)).toMatchObject({ buy: 1, cards: 11, pinnar: 0 })
        expect(definitionOf(Contract.KopMisar4)).toMatchObject({ buy: 4, cards: 12, pinnar: 1 })
    })

    it('gives gask its goals, misärs and pinnar, and gök its own pool rates', () => {
        const gask = (contract: Contract) => {
            const definition = definitionOf(contract)
            return definition.kind === 'suit'
                ? {
                      keep: definition.keep,
                      tricks: definition.tricks,
                      pinnar: Object.values(definition.pinnar),
                      misar: definition.misar
                  }
                : undefined
        }
        expect(gask(Contract.Gask0)).toEqual({
            keep: 0,
            tricks: 7,
            pinnar: [0, 0, 1],
            misar: { cards: 11, exposure: Exposure.Closed }
        })
        expect(gask(Contract.Gask3)).toEqual({
            keep: 3,
            tricks: 10,
            pinnar: [0, 1, 2],
            misar: { cards: 12, exposure: Exposure.Ouverte }
        })
        expect(gask(Contract.Gask4)?.misar).toEqual({ cards: 13, exposure: Exposure.Ouverte })
        expect(gask(Contract.Gask6)).toEqual({
            keep: 6,
            tricks: 12,
            pinnar: [1, 2, 4],
            misar: undefined
        })
        expect(gask(Contract.Gask5)).toMatchObject({ keep: 5, tricks: 12, pinnar: [1, 3, 5] })
        expect(definitionOf(Contract.Gask2).pool).toEqual({ won: 1, lost: 1, codille: 2 })
        expect(definitionOf(Contract.Gok)).toMatchObject({
            kind: 'misar',
            stock: StockUse.WholeStock,
            cards: 13,
            exposure: Exposure.Ouverte,
            pinnar: 0,
            pool: { won: 1, lost: 2, codille: 4 }
        })
    })

    it('plays a gask misär at the first column of pinnar, and only when bid plain', () => {
        expect(gaskMisarDefinition(definitionOf(Contract.Gask4))).toMatchObject({
            kind: 'misar',
            cards: 13,
            exposure: Exposure.Ouverte,
            pinnar: 1,
            keep: 4
        })
        expect(mayPlayGaskMisar({ contract: Contract.Gask1, colour: BidColour.Plain })).toBe(true)
        expect(mayPlayGaskMisar({ contract: Contract.Gask1, colour: BidColour.Colour })).toBe(false)
        expect(mayPlayGaskMisar({ contract: Contract.Gask5, colour: BidColour.Plain })).toBe(false)
    })

    it('bids misär without a colour and suit contracts with one', () => {
        expect(isWellFormedBid({ contract: Contract.SoloGrandeMisar })).toBe(true)
        expect(
            isWellFormedBid({ contract: Contract.SoloGrandeMisar, colour: BidColour.Plain })
        ).toBe(false)
        expect(isWellFormedBid({ contract: Contract.Solo9 })).toBe(false)
        expect(isWellFormedBid({ contract: Contract.Gok })).toBe(true)
        expect(isWellFormedBid({ contract: Contract.Gask2, colour: BidColour.Colour })).toBe(true)
    })
})

describe('trumps a bid allows', () => {
    it('in colour, Preference or Second Preference; in Preference, Preference', () => {
        // Left to right: the common suits, Second Preference, then Preference.
        expect(trumpsAllowed(BidColour.Plain, Suit.Hearts)).toEqual([
            Suit.Clubs,
            Suit.Spades,
            Suit.Diamonds,
            Suit.Hearts
        ])
        expect(trumpsAllowed(BidColour.Plain, Suit.Clubs)).toEqual([
            Suit.Diamonds,
            Suit.Hearts,
            Suit.Spades,
            Suit.Clubs
        ])
        expect(trumpsAllowed(BidColour.Colour, Suit.Hearts)).toEqual([Suit.Diamonds, Suit.Hearts])
        expect(trumpsAllowed(BidColour.Preference, Suit.Hearts)).toEqual([Suit.Hearts])
    })
})
