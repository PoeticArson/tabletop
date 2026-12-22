import { describe, expect, it } from 'vitest'
import { BidColour, Contract, Outcome, Suit } from '@tabletop/vira'
import { contractTerms } from './contractSummary.js'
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
        expect(contractTerms(Contract.Gask3).lines.slice(0, 2)).toEqual([
            'Keep 3 cards of your hand, discard the rest and pick up the whole stock. Then name trumps, discard down to 13 and take 10 tricks or more, or, bid plain, play misär: take no trick with 12 cards at no trumps, your hand laid face up before the first lead. The opponents do not buy.',
            'Won, it may be upgraded to a higher gask.'
        ])
        expect(contractTerms(Contract.Gask5).lines[0]).toContain(
            'take 12 tricks or more. The opponents'
        )
    })

    it('tells how gök is played and what a thief pass costs', () => {
        expect(contractTerms(Contract.Gok).lines).toEqual([
            'Pick up the whole stock, discard 13 and take no trick with 13 cards at no trumps, your hand laid face up before the first lead. The opponents do not buy. Who passes it without the low guards it calls for pays their partner 3 pinnar if it is won, unless both did.',
            'No pinnar from or to the opponents: only the pool pays.',
            'Pool: won +1 bet, lost −2 betar, codille −4 betar.'
        ])
    })

    it('splits a contract into lines for its popup', () => {
        expect(contractTerms(Contract.Vingel7)).toEqual({
            title: 'Vingel 7',
            lines: [
                'The top 2 cards of the stock are turned face up and trumps are named among their suits. Exchange at least 2 cards, the turned ones first, and take 7 tricks or more. You may turn again once.',
                'Pinnar from or to each opponent, by trumps: 1 with Common, 1 with Second Preference, 3 with Preference.',
                'Pool: won +1 bet, lost −2 betar, codille −4 betar.',
                'After a second turn: won 0 betar, lost −6 betar, codille −10 betar.'
            ]
        })
        expect(contractTerms(Contract.Gask2).lines).toContain(
            'Pinnar from or to each opponent, by trumps: 0 with Common, 1 with Second Preference, 1 with Preference; as a misär, 0 pinnar.'
        )
        expect(contractTerms(Contract.Solo7).lines).toContain(
            'Won, it may be upgraded to a higher solo.'
        )
    })
})
