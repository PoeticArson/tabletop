import { describe, expect, it } from 'vitest'
import { Contract } from '@tabletop/vira'
import { contractTerms } from './contractSummary.js'

describe('a contract’s terms', () => {
    it('says how each kind of contract is played, its pinnar and what it pays the pool', () => {
        expect(contractTerms(Contract.Begar).lines).toEqual([
            'Name trumps, exchange any number of cards with the stock, and take 6 tricks or more. You may exchange again once (omköp).',
            'Pinnar from or to each opponent, by trumps: 0 with Common, 0 with Second Preference, 1 with Preference.',
            'Pool: won +1 bet, lost −1 bet, codille −2 betar.',
            'After a second exchange: won 0 betar, lost −3 betar, codille −5 betar.'
        ])
        expect(contractTerms(Contract.Vingel8).lines).toEqual([
            'The top 2 cards of the stock are turned face up and trumps are named among their suits. Exchange at least 2 cards, the turned ones first, and take 8 tricks or more. You may turn again once.',
            'Pinnar from or to each opponent, by trumps: 1 with Common, 3 with Second Preference, 5 with Preference.',
            'Pool: won +2 betar, lost −2 betar, codille −4 betar.',
            'After a second turn: won +1 bet, lost −6 betar, codille −10 betar.'
        ])
        expect(contractTerms(Contract.KopMisar1).lines).toEqual([
            'Buy exactly 1 card, then discard 2 more and take no trick, playing 11 cards at no trumps. You may buy 1 again once (omköp).',
            'Won, it may be upgraded to a higher köpmisär.',
            'No pinnar from or to the opponents: only the pool pays.',
            'Pool: won +1 bet, lost −1 bet, codille −2 betar.',
            'After a second exchange: won 0 betar, lost −3 betar, codille −5 betar.'
        ])
        expect(contractTerms(Contract.SoloVira).lines).toEqual([
            'Name trumps and take all 13 tricks without the stock; only the opponents buy.',
            'Won, it may be upgraded to a higher solo.',
            'Pinnar from or to each opponent, by trumps: 32 with Common, 64 with Second Preference, 128 with Preference.',
            'Pool: won +1 bet, lost −1 bet, codille −2 betar.'
        ])
        expect(contractTerms(Contract.SoloPetiteMisarOuverteRoyale)).toEqual({
            title: 'Solo petite misär ouverte royale',
            lines: [
                'Discard one card, then take no trick, playing 12 cards at no trumps, without the stock; only the opponents buy. Your hand is laid face up before the opponents buy.',
                '16 pinnar from or to each opponent.',
                'Pool: won +1 bet, lost −1 bet, codille −2 betar.'
            ]
        })
    })
})
