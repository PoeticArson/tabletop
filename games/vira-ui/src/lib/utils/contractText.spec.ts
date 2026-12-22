import { describe, expect, it } from 'vitest'
import { BidColour, Contract, Outcome, Suit } from '@tabletop/vira'
import { contractSummary } from './contractSummary.js'
import { bidText, outcomeText, playedText, settlementText, signed } from './contractText.js'

describe('bid text', () => {
    it('names a plain bid without its colour, and the others with it', () => {
        expect(bidText({ contract: Contract.EightSpel, colour: BidColour.Plain })).toBe('8-spel')
        expect(bidText({ contract: Contract.Solo9, colour: BidColour.Colour })).toBe(
            'Solo 9 in colour'
        )
        expect(bidText({ contract: Contract.SoloGrandeMisar })).toBe('Solo grande misär')
    })

    it('adds the trumps once they are named', () => {
        const bid = { contract: Contract.Begar, colour: BidColour.Preference }
        expect(playedText(bid, Suit.Hearts, false)).toBe('Begär in Preference, hearts trumps')
    })
})

describe('settlement text', () => {
    it('reads a win and a loss from the declarer’s side', () => {
        expect(settlementText({ outcome: Outcome.Won, poolBetar: 1, pinnarPerOpponent: 2 })).toBe(
            'takes 1 bet from the pool and 2 pinnar from each opponent'
        )
        expect(
            settlementText({ outcome: Outcome.Codille, poolBetar: -2, pinnarPerOpponent: -1 })
        ).toBe('pays 2 betar into the pool and 1 pinne to each opponent')
    })

    it('leaves the pool out when it is not paid', () => {
        expect(settlementText({ outcome: Outcome.Won, poolBetar: 0, pinnarPerOpponent: 1 })).toBe(
            'takes 1 pinne from each opponent'
        )
    })

    it('leaves out pinnar a Common begär does not pay', () => {
        expect(settlementText({ outcome: Outcome.Won, poolBetar: 1, pinnarPerOpponent: 0 })).toBe(
            'takes 1 bet from the pool'
        )
    })

    it('names a misär loss by the tricks taken', () => {
        expect(outcomeText(Contract.SoloPetiteMisar, Outcome.Simple, false)).toBe(
            'lost, one trick taken'
        )
        expect(outcomeText(Contract.SevenSpel, Outcome.Simple, false)).toBe('lost, one trick short')
    })

    it('signs a change, with a true minus', () => {
        expect([signed(3), signed(0), signed(-2)]).toEqual(['+3', '0', '−2'])
    })
})

describe('a gask played as a misär', () => {
    it('is named as a misär and loses by the tricks taken', () => {
        const bid = { contract: Contract.Gask2, colour: BidColour.Plain }
        expect(playedText(bid, undefined, true)).toBe('Gask 2 as misär')
        expect(outcomeText(Contract.Gask2, Outcome.Simple, true)).toBe('lost, one trick taken')
        expect(outcomeText(Contract.Gask2, Outcome.Simple, false)).toBe('lost, one trick short')
    })
})

describe('contract summaries', () => {
    it('tells how a gask keeps, takes and plays, and that it may be upgraded', () => {
        expect(contractSummary(Contract.Gask3)).toBe(
            'Gask 3: keep 3 cards of your hand, discard the rest and pick up the whole stock. Then name trumps, discard down to 13 and take 10 tricks or more, or, bid plain, play misär: take no trick with 12 cards at no trumps, your hand laid face up before the first lead. The opponents do not buy. Won, it may be upgraded to a higher gask. Pool: won +1 bet, lost −1 bet, codille −2 betar.'
        )
        expect(contractSummary(Contract.Gask5)).toContain('take 12 tricks or more. The opponents')
    })

    it('tells how gök is played and what a thief pass costs', () => {
        expect(contractSummary(Contract.Gok)).toBe(
            'Gök: pick up the whole stock, discard 13 and take no trick with 13 cards at no trumps, your hand laid face up before the first lead. The opponents do not buy. Who passes it without the low guards it calls for pays their partner 3 pinnar if it is won, unless both did. Pool: won +1 bet, lost −2 betar, codille −4 betar.'
        )
    })
})
