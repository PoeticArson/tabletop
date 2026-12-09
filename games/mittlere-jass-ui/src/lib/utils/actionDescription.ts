import {
    gameCallDescription,
    isCallGameAction,
    isCascadedSystemAction,
    type GameAction
} from '@tabletop/common'
import {
    isDealHand,
    isEndHand,
    isPlayCard,
    ScoringRule,
    type HandResult
} from '@tabletop/mittlere-jass'
import type { CardNames } from './cardFaces.js'

export type Names = { name: (playerId: string) => string; cards: CardNames }

const RuleNames: Readonly<Record<ScoringRule, string>> = {
    [ScoringRule.AllTricks]: 'won every trick',
    [ScoringRule.NoTricks]: 'won no trick',
    [ScoringRule.HundredPoints]: 'took 100 or more',
    [ScoringRule.Tie]: 'tied',
    [ScoringRule.MiddleScore]: 'had the middle score'
}

// The players the scoring rule named: those who took 2 sticks after every trick, or else the
// potatoes.
export function namedPlayers(result: HandResult): string[] {
    const named =
        result.rule === ScoringRule.AllTricks
            ? result.players.filter((player) => player.sticks > 0)
            : result.players.filter((player) => player.potatoes > 0)
    return named.map((player) => player.playerId)
}

export function describeRule(result: HandResult, names: Names): string {
    return `${namedPlayers(result).map(names.name).join(' and ')} ${RuleNames[result.rule]}`
}

export function trumpText(result: HandResult, cards: CardNames): string {
    return result.trump === undefined ? 'no trumps' : `${cards.suit(result.trump)} trumps`
}

function award(sticks: number, potatoes: number): string {
    if (sticks > 0) {
        return sticks === 1 ? '1 stick' : `${sticks} sticks`
    }
    return potatoes === 1 ? '1 potato' : `${potatoes} potatoes`
}

export function describeHandResult(result: HandResult, names: Names): string {
    const awards = result.players
        .map(
            (player) =>
                `${names.name(player.playerId)} ${player.points}, ${award(player.sticks, player.potatoes)}`
        )
        .join('; ')
    return `Hand over with ${trumpText(result, names.cards)}: ${describeRule(result, names)} (${awards})`
}

// Describes an Action from its input and metadata alone.
export function describeAction(action: GameAction, names: Names): string | undefined {
    const who = action.playerId ? names.name(action.playerId) : ''
    switch (true) {
        case isDealHand(action):
            return action.metadata
                ? `${names.name(action.metadata.dealerId)} dealt hand ${action.metadata.deal}`
                : undefined
        case isPlayCard(action): {
            const played = `${who} played ${names.cards.short(action.cardId)}`
            const trump = action.metadata?.trumpSet
            const setTrump =
                trump === undefined ? played : `${played}, making ${names.cards.suit(trump)} trumps`
            const winner = action.metadata?.trickWinnerId
            return winner ? `${setTrump}; ${names.name(winner)} won the trick` : setTrump
        }
        case isEndHand(action):
            return action.metadata ? describeHandResult(action.metadata, names) : undefined
        case isCallGameAction(action):
            return gameCallDescription(action.call, names.name)
        default:
            return undefined
    }
}

// The History Step that led to these actions' end: the latest User Action and the System Actions it
// set off, or a called game's ending, each described in order.
export function describeStep(actions: readonly GameAction[], names: Names): string[] {
    const start = Math.max(
        0,
        actions.findLastIndex((action) => !isCascadedSystemAction(action))
    )
    return actions.slice(start).flatMap((action) => {
        const description = describeAction(action, names)
        return description === undefined ? [] : [description]
    })
}
