import { describe, expect, it } from 'vitest'
import { Suit } from './cards.js'
import {
    BidColour,
    BidLadder,
    bidValue,
    Contract,
    Contracts,
    definitionOf,
    isWellFormedBid,
    offeredBids,
    trumpsAllowed
} from './contracts.js'

describe('the Stockholm bid table', () => {
    it('lists the contracts in rising rank', () => {
        const ranks = Contracts.map((definition) => definition.rank)
        expect(ranks).toEqual([...ranks].sort((a, b) => a - b))
        expect(Contracts.map((definition) => definition.contract)).toEqual([
            Contract.Begar,
            Contract.Turne6,
            Contract.SevenSpel,
            Contract.Vingel6,
            Contract.Turne7,
            Contract.KopMisar1,
            Contract.EightSpel,
            Contract.Vingel7,
            Contract.Turne8,
            Contract.KopMisar2,
            Contract.Solo6,
            Contract.Vingel8,
            Contract.KopMisar3,
            Contract.NineSpel,
            Contract.KopMisar4,
            Contract.Tringel9,
            Contract.KopMisar5,
            Contract.Solo7,
            Contract.KopMisar6,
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

    it('bids misär without a colour and suit contracts with one', () => {
        expect(isWellFormedBid({ contract: Contract.SoloGrandeMisar })).toBe(true)
        expect(
            isWellFormedBid({ contract: Contract.SoloGrandeMisar, colour: BidColour.Plain })
        ).toBe(false)
        expect(isWellFormedBid({ contract: Contract.Solo9 })).toBe(false)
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
