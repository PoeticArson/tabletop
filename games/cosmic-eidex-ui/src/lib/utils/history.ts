import {
    isCallGameAction,
    isCascadedSystemAction,
    type CallGameAction,
    type GameAction
} from '@tabletop/common'
import {
    Character,
    isAcceptTrade,
    isAnnounceScore,
    isBuryCard,
    isChangeTrumps,
    isChooseLead,
    isDealHand,
    isDeclareGuggitaler,
    isDeclareHotPotato,
    isDeclareJackpot,
    isDevalueSuit,
    isEndHand,
    isFireLaser,
    isGiveCard,
    isGiveUpTurnedCard,
    isLeadFirstCard,
    isLookAtBuriedCards,
    isOfferTrade,
    isPassPower,
    isPickUpCard,
    isPlayCard,
    isRefuseTrade,
    isReturnCards,
    isRevalueCard,
    isRobGrave,
    isSetBustScore,
    isSetDirection,
    isStealTurnedCard,
    isWishForCard,
    type CardExchange,
    type HandResult,
    type ReceivedCard,
    type SeenCards,
    type TrickPlay
} from '@tabletop/cosmic-eidex'
import { SuitNames } from './cardText.js'
import { directionName } from './direction.js'
import { awardText, verdictText, type NameOf } from './verdict.js'

export type TrickEntry = { kind: 'trick'; key: string; plays: TrickPlay[]; winnerId?: string }
export type BuryingEntry = { kind: 'burying'; key: string; playerIds: string[] }
export type HandEndEntry = { kind: 'handEnd'; key: string; hand?: number; result: HandResult }
export type DealEntry = {
    kind: 'deal'
    key: string
    hand: number
    dealerId?: string
    turnedCard?: string
}
// A power used, told by its own Action.
export type PowerEntry = { kind: 'power'; key: string; action: GameAction }
export type CallEntry = { kind: 'call'; key: string; action: CallGameAction }

export type HistoryEntry =
    TrickEntry | BuryingEntry | HandEndEntry | DealEntry | PowerEntry | CallEntry

const FirstDeal: DealEntry = { kind: 'deal', key: 'first-deal', hand: 1 }

// The hands as their tricks, oldest first. The first hand is dealt as the game is set up, by no
// Action, so its deal is told only when the history reaches back to the start.
export function historyEntries(
    actions: readonly GameAction[],
    completeHistory: boolean
): HistoryEntry[] {
    const entries: HistoryEntry[] = completeHistory ? [FirstDeal] : []
    let hand = completeHistory ? 1 : undefined
    for (const action of actions) {
        const latest = entries.at(-1)
        if (isCallGameAction(action)) {
            entries.push({ kind: 'call', key: action.id, action })
        } else if (isDealHand(action) && action.metadata) {
            hand = action.metadata.hand
            entries.push({ kind: 'deal', key: action.id, ...action.metadata })
        } else if (isBuryCard(action)) {
            if (latest?.kind === 'burying') {
                latest.playerIds.push(action.playerId)
            } else {
                entries.push({ kind: 'burying', key: action.id, playerIds: [action.playerId] })
            }
        } else if (isPlayCard(action)) {
            const play = { playerId: action.playerId, cardId: action.cardId }
            const winnerId = action.metadata?.trickWinnerId
            if (latest?.kind === 'trick' && latest.winnerId === undefined) {
                latest.plays.push(play)
                latest.winnerId = winnerId
            } else {
                entries.push({ kind: 'trick', key: action.id, plays: [play], winnerId })
            }
        } else if (isLeadFirstCard(action) && action.metadata) {
            entries.push({ kind: 'trick', key: action.id, plays: [action.metadata] })
        } else if (isEndHand(action) && action.metadata) {
            entries.push({
                kind: 'handEnd',
                key: action.id,
                ...(hand === undefined ? {} : { hand }),
                result: action.metadata
            })
        } else if (changesTheHand(action)) {
            entries.push({ kind: 'power', key: action.id, action })
        }
    }
    return entries
}

// The powers that did something, unlike a pass or an offer still to be answered.
function changesTheHand(action: GameAction): boolean {
    return [
        isAcceptTrade,
        isRefuseTrade,
        isChangeTrumps,
        isPickUpCard,
        isStealTurnedCard,
        isGiveUpTurnedCard,
        isDeclareHotPotato,
        isSetBustScore,
        isDeclareJackpot,
        isWishForCard,
        isFireLaser,
        isLookAtBuriedCards,
        isRobGrave,
        isReturnCards,
        isAnnounceScore,
        isRevalueCard,
        isDeclareGuggitaler,
        isSetDirection,
        isDevalueSuit
    ].some((isPower) => isPower(action))
}

// Text with the cards it names, which are drawn as small cards.
export type Phrase = string | { readonly cardId: string }

export function describeAction(action: GameAction, name: NameOf): Phrase[] | undefined {
    const who = action.playerId === undefined ? '' : name(action.playerId)
    if (isBuryCard(action)) {
        return [`${who} buried a card.`]
    }
    if (isPlayCard(action)) {
        const winnerId = action.metadata?.trickWinnerId
        const won = winnerId === undefined ? '.' : `. ${name(winnerId)} won the trick.`
        return [`${who} played `, { cardId: action.cardId }, won]
    }
    if (isLeadFirstCard(action) && action.metadata) {
        return [`${name(action.metadata.playerId)} led `, { cardId: action.metadata.cardId }, '.']
    }
    if (isEndHand(action) && action.metadata) {
        return [
            `${verdictText(action.metadata, name)} Victory points: ${awardText(action.metadata, name)}.`
        ]
    }
    if (isDealHand(action) && action.metadata) {
        const { dealerId, turnedCard } = action.metadata
        return [`${name(dealerId)} dealt and turned `, { cardId: turnedCard }, '.']
    }
    return describePower(action, who, name) ?? describeLaterPower(action, who, name)
}

function describePower(action: GameAction, who: string, name: NameOf): Phrase[] | undefined {
    if (isPassPower(action)) {
        return [`${who} passed${action.restOfHand ? ' for the rest of the hand' : ''}.`]
    }
    if (isOfferTrade(action)) {
        return [`${who} offered to swap hands with ${name(action.toId)}.`]
    }
    if (isAcceptTrade(action)) {
        return [`${name(action.metadata?.traderId ?? '')} and ${who} swapped hands.`]
    }
    if (isRefuseTrade(action)) {
        return [`${who} refused to swap hands.`]
    }
    if (isChangeTrumps(action)) {
        const [second, third] = action.metadata?.turned ?? []
        return second === undefined
            ? undefined
            : third === undefined
              ? [`${who} turned `, { cardId: second }, ' to decide trumps.']
              : [
                    `${who} turned `,
                    { cardId: second },
                    ', which changed nothing, and then ',
                    { cardId: third },
                    '.'
                ]
    }
    if (isPickUpCard(action)) {
        return [`${who} looked at the third card from the bottom.`]
    }
    if (isStealTurnedCard(action) && action.metadata) {
        const { stolenCardId, victimId } = action.metadata
        return [`${who} stole `, { cardId: stolenCardId }, ` from ${name(victimId)}.`]
    }
    if (isGiveUpTurnedCard(action) && action.metadata) {
        const { stolenCardId, givenCardId, thiefId } = action.metadata
        return [
            `${name(thiefId)} had to give ${who} `,
            { cardId: givenCardId },
            ' for ',
            { cardId: stolenCardId },
            '.'
        ]
    }
    if (isDeclareHotPotato(action)) {
        return [`${who} declared `, { cardId: Character.HotPotato }, ' a Hot Potato.']
    }
    if (isSetBustScore(action)) {
        return [`${who} set the bust score at ${action.bustScore}.`]
    }
    if (isDeclareJackpot(action)) {
        return [`${who} declared a jackpot with `, { cardId: action.cardId }, '.']
    }
    if (isWishForCard(action) && action.metadata) {
        return [
            `${who} wished for `,
            { cardId: action.cardId },
            ` and got it from ${name(action.metadata.giverId)}.`
        ]
    }
    return undefined
}

// The powers that act from the burying on.
function describeLaterPower(action: GameAction, who: string, name: NameOf): Phrase[] | undefined {
    if (isFireLaser(action) && action.metadata) {
        const { buriedFor, refusedBy } = action.metadata
        const refusing = [...new Set(refusedBy)].map(name).join(' and ')
        const refused = refusing ? ` ${refusing} had to refuse a card that may not be buried.` : ''
        return [
            `${who} fired the Laser, which buried a card for ${buriedFor.map(name).join(' and ')}.${refused}`
        ]
    }
    if (isChooseLead(action)) {
        return [`${who} settled the first lead.`]
    }
    if (isLookAtBuriedCards(action)) {
        return ['The Seer looked at the buried cards.']
    }
    if (isRobGrave(action)) {
        return [
            `${who} took ${name(action.victimId)}’s buried card and buried another in its place.`
        ]
    }
    if (isGiveCard(action)) {
        return [`${who} gave the Tea Party a card.`]
    }
    if (isReturnCards(action)) {
        return [
            `${who} took a card from ${action.gifts.map(({ toId }) => name(toId)).join(' and ')} and gave each one.`
        ]
    }
    if (isAnnounceScore(action)) {
        return [`${who} announced a score of ${action.score}.`]
    }
    if (isRevalueCard(action)) {
        const place = action.highest ? 'highest' : 'lowest'
        return [`${who} made `, { cardId: action.cardId }, ` the ${place} of its suit.`]
    }
    if (isDeclareGuggitaler(action)) {
        return [`${who} declared Guggitaler.`]
    }
    if (isSetDirection(action)) {
        return [`${who} had the play go ${directionName(action.direction).toLowerCase()}.`]
    }
    if (isDevalueSuit(action)) {
        return [`${who} moved the points of ${SuitNames[action.suit]} to the Ravens.`]
    }
    return undefined
}

// The powers used since the last deal, for the players who bury or decide after them.
export function describePowers(actions: readonly GameAction[], name: NameOf): Phrase[] {
    return spaced(
        actions
            .slice(actions.findLastIndex(isDealHand) + 1)
            .filter((action) => changesTheHand(action) && !isLookAtBuriedCards(action))
            .map((action) => describeAction(action, name) ?? [])
    )
}

// `isRobber`: I am the Grave Robber, not the player robbed.
export function describeExchanges(
    exchanges: readonly CardExchange[],
    name: NameOf,
    isRobber = false
): Phrase[] {
    return spaced(
        exchanges.map(({ withId, gave, got, robbed }) => {
            const other = name(withId)
            if (robbed) {
                return isRobber
                    ? [
                          `You buried `,
                          { cardId: gave },
                          ` for ${other} and picked up `,
                          { cardId: got },
                          '.'
                      ]
                    : [
                          `Your buried card is now `,
                          { cardId: got },
                          '; ',
                          `${other} has `,
                          { cardId: gave },
                          '.'
                      ]
            }
            return gave === got
                ? [{ cardId: gave }, ` went to ${other} and came back.`]
                : [`You gave ${other} `, { cardId: gave }, ' and got ', { cardId: got }, '.']
        })
    )
}

// What the Tea Party was given, and has yet to answer.
export function describeReceived(received: readonly ReceivedCard[], name: NameOf): Phrase[] {
    return spaced(
        received.map(({ fromId, cardId }) => [`${name(fromId)} gave you `, { cardId }, '.'])
    )
}

// What the Seer saw before burying.
export function describeSeen(seen: readonly SeenCards[], name: NameOf): Phrase[] {
    return spaced(
        seen.flatMap(({ playerId, buried, lead }) => {
            const who = name(playerId)
            return [
                ...(buried === undefined ? [] : [[`${who} buried `, { cardId: buried }, '.']]),
                ...(lead === undefined ? [] : [[`${who} will lead `, { cardId: lead }, '.']])
            ]
        })
    )
}

function spaced(sentences: readonly Phrase[][]): Phrase[] {
    return sentences.flatMap((sentence, index) => (index === 0 ? sentence : [' ', ...sentence]))
}

// The History Step that led to these actions' end: the latest User Action and the System Actions
// it set off.
export function describeStep(actions: readonly GameAction[], name: NameOf): Phrase[] {
    const start = Math.max(
        0,
        actions.findLastIndex((action) => !isCascadedSystemAction(action))
    )
    return actions
        .slice(start)
        .flatMap((action) => describeAction(action, name) ?? [])
        .flatMap((phrase, index, phrases) =>
            typeof phrase === 'string' && typeof phrases[index - 1] === 'string'
                ? [' ', phrase]
                : [phrase]
        )
}
