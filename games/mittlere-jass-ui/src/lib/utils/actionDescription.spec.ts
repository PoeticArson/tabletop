import { describe, expect, it } from 'vitest'
import { ActionSource } from '@tabletop/common'
import {
    ActionType,
    ScoringRule,
    Suit,
    type HandResult,
    type PlayCard
} from '@tabletop/mittlere-jass'
import { describeAction, describeRule, namedPlayers } from './actionDescription.js'
import { cardNames } from './cardFaces.js'

const names = { name: (playerId: string) => playerId.toUpperCase(), cards: cardNames('swiss') }
const french = { ...names, cards: cardNames('french') }

function play(cardId: string, metadata: PlayCard['metadata']): PlayCard {
    return {
        id: 'x',
        gameId: 'g',
        source: ActionSource.User,
        type: ActionType.PlayCard,
        playerId: 'a',
        cardId,
        metadata
    }
}

function result(rule: ScoringRule, awards: [number, number][]): HandResult {
    return {
        trump: Suit.Roses,
        rule,
        players: awards.map(([sticks, potatoes], index) => ({
            playerId: `p${index}`,
            tricks: 4,
            points: 50,
            pointCards: [],
            lastTrick: false,
            sticks,
            potatoes
        }))
    }
}

describe('describing a card played', () => {
    it('says when it made trumps and who won the trick', () => {
        expect(describeAction(play('roses-6', { trumpSet: Suit.Roses }), names)).toBe(
            'A played 6 roses, making roses trumps'
        )
        expect(describeAction(play('acorns-A', { trickWinnerId: 'b' }), names)).toBe(
            'A played A acorns; B won the trick'
        )
    })

    it('names the cards in the French style when it is chosen', () => {
        expect(describeAction(play('roses-O', { trumpSet: Suit.Roses }), french)).toBe(
            'A played Q hearts, making hearts trumps'
        )
        expect(describeAction(play('acorns-U', {}), french)).toBe('A played J clubs')
    })
})

describe('naming who the scoring rule fell on', () => {
    it('names the player who took every trick, else those given potatoes', () => {
        const all = result(ScoringRule.AllTricks, [
            [0, 1],
            [2, 0],
            [0, 1]
        ])
        expect(namedPlayers(all)).toEqual(['p1'])
        const tie = result(ScoringRule.Tie, [
            [0, 1],
            [2, 0],
            [0, 1]
        ])
        expect(describeRule(tie, names)).toBe('P0 and P2 tied')
    })
})
