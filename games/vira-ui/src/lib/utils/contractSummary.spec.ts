import { describe, expect, it } from 'vitest'
import { Contract } from '@tabletop/vira'
import { contractSummary } from './contractSummary.js'

describe('a contract’s summary', () => {
    it('says how each kind of contract is played and what it pays the pool', () => {
        expect(contractSummary(Contract.Begar)).toBe(
            'Begär: name trumps, exchange any number of cards with the stock, and take 6 tricks or more. You may exchange again once (omköp). Pool: won +1 bet, lost −1 bet, codille −2 betar; after a second exchange, won 0 betar, lost −3 betar, codille −5 betar.'
        )
        expect(contractSummary(Contract.Vingel8)).toBe(
            'Vingel 8: the top 2 cards of the stock are turned face up and trumps are named among their suits. Exchange at least 2 cards, the turned ones first, and take 8 tricks or more. You may turn again once. Pool: won +2 betar, lost −2 betar, codille −4 betar; after a second turn, won +1 bet, lost −6 betar, codille −10 betar.'
        )
        expect(contractSummary(Contract.KopMisar1)).toBe(
            'Köpmisär 1: buy exactly 1 card, then discard 2 more and take no trick, playing 11 cards at no trumps. You may buy 1 again once (omköp). Won, it may be upgraded to a higher köpmisär. Pool: won +1 bet, lost −1 bet, codille −2 betar; after a second exchange, won 0 betar, lost −3 betar, codille −5 betar.'
        )
        expect(contractSummary(Contract.SoloVira)).toBe(
            'Solo vira: name trumps and take all 13 tricks without the stock; only the opponents buy. Won, it may be upgraded to a higher solo. Pool: won +1 bet, lost −1 bet, codille −2 betar.'
        )
        expect(contractSummary(Contract.SoloPetiteMisarOuverteRoyale)).toBe(
            'Solo petite misär ouverte royale: discard one card, then take no trick, playing 12 cards at no trumps, without the stock; only the opponents buy. Your hand is laid face up before the opponents buy. Pool: won +1 bet, lost −1 bet, codille −2 betar.'
        )
    })
})
