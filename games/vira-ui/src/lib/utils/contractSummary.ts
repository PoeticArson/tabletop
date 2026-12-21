import {
    definitionOf,
    Exposure,
    StockUse,
    SuitCategory,
    suitCategory,
    suitOf,
    trumpsAllowed,
    type Contract,
    type ContractDefinition,
    type HydratedViraGameState,
    type PoolRates
} from '@tabletop/vira'
import { betarText, categoryName, contractName, pinnarText } from './contractText.js'

function cardsText(count: number): string {
    return count === 1 ? '1 card' : `${count} cards`
}

function tricksGoal(tricks: number): string {
    return tricks === 13 ? 'take all 13 tricks' : `take ${tricks} tricks or more`
}

// "won +1 bet, lost −1 bet, codille −2 betar"; a win after omköp takes "0 betar", unsigned.
export function poolRatesText({ won, lost, codille }: PoolRates): string {
    const signedBetar = (sign: string, count: number) =>
        count === 0 ? betarText(0) : `${sign}${betarText(count)}`
    return `won ${signedBetar('+', won)}, lost ${signedBetar('−', lost)}, codille ${signedBetar('−', codille)}`
}

function howPlayed(definition: ContractDefinition): string {
    if (definition.kind === 'misar') {
        const misar = `take no trick, playing ${definition.cards} cards at no trumps`
        if (definition.buy !== undefined) {
            const extra = 13 - definition.cards
            return `buy exactly ${cardsText(definition.buy)}, then discard ${extra} more and ${misar}. You may buy ${definition.buy} again once (omköp)`
        }
        const discard = definition.cards === 12 ? 'discard one card, then ' : ''
        const open =
            definition.exposure === Exposure.Ouverte
                ? '. Your hand is laid face up after the opponents buy'
                : definition.exposure === Exposure.Royale
                  ? '. Your hand is laid face up before the opponents buy'
                  : ''
        return `${discard}${misar}, without the stock; only the opponents buy${open}`
    }
    const goal = tricksGoal(definition.tricks)
    switch (definition.stock) {
        case StockUse.WholeStock:
            return `pick up the whole stock, discard 13, name trumps and ${goal}. The opponents do not buy`
        case StockUse.Turn: {
            const turned = definition.turned ?? 1
            const which =
                turned === 1
                    ? 'the top card of the stock is turned face up and its suit is trumps'
                    : `the top ${turned} cards of the stock are turned face up and trumps are named among their suits`
            return `${which}. Exchange at least ${cardsText(turned)}, the turned ones first, and ${goal}. You may turn again once`
        }
        case StockUse.Purchase:
            return `name trumps, exchange any number of cards with the stock, and ${goal}. You may exchange again once (omköp)`
        case StockUse.OpponentsOnly:
            return `name trumps and ${goal} without the stock; only the opponents buy`
    }
}

function upgradeNote(definition: ContractDefinition): string {
    if (definition.upgrade === undefined) {
        return ''
    }
    const kind = definition.kind === 'misar' ? 'köpmisär' : 'solo'
    return ` Won, it may be upgraded to a higher ${kind}.`
}

// What a contract asks and what it pays into or out of the pool, for the bid table's row names.
export function contractSummary(contract: Contract): string {
    const definition = definitionOf(contract)
    const second = definition.secondExchangePool
    const pool = `Pool: ${poolRatesText(definition.pool)}${second ? `; after a second ${definition.stock === StockUse.Turn ? 'turn' : 'exchange'}, ${poolRatesText(second)}` : ''}.`
    return `${contractName(contract)}: ${howPlayed(definition)}.${upgradeNote(definition)} ${pool}`
}

// What the contract being played stakes, for the table centre.
export type Stakes = {
    // "Solo 7: take 7 tricks or more".
    goal: string
    // The pinnar each opponent pays or is paid: one rate once trumps are named, else the choices.
    pinnar: string
    // The pool's betar for a win, a simple loss and a codille, after a second exchange or turn
    // when there has been one.
    pool: string
    // What omköp or a second turn has already cost each opponent.
    paid?: string
}

function categoriesOpen(
    state: HydratedViraGameState,
    definition: ContractDefinition
): SuitCategory[] {
    const preference = suitOf(state.preferenceCard)
    if (state.trump !== undefined) {
        return [suitCategory(state.trump, preference)]
    }
    if (definition.kind === 'suit' && definition.turned !== undefined) {
        return state.turned.length > 0
            ? state.trumpChoices().map((suit) => suitCategory(suit, preference))
            : [SuitCategory.Common, SuitCategory.SecondPreference, SuitCategory.Preference]
    }
    const colour = state.bid?.colour
    return colour === undefined
        ? []
        : trumpsAllowed(colour, preference).map((suit) => suitCategory(suit, preference))
}

export function stakesOf(state: HydratedViraGameState): Stakes | undefined {
    const bid = state.bid
    if (bid === undefined) {
        return undefined
    }
    const definition = definitionOf(bid.contract)
    const goal =
        definition.kind === 'misar'
            ? `take no trick with ${definition.cards} cards`
            : tricksGoal(definition.tricks)
    let pinnar: string
    if (definition.kind === 'misar') {
        pinnar = `${pinnarText(definition.pinnar)} each`
    } else {
        const categories = [...new Set(categoriesOpen(state, definition))]
        const rates = categories.map((category) => ({
            category,
            rate: definition.pinnar[category]
        }))
        const [only] = rates
        pinnar =
            rates.length === 1 && only
                ? `${pinnarText(only.rate)} each (${categoryName(only.category)} trumps)`
                : `${[...new Set(rates.map(({ rate }) => rate))].sort((a, b) => a - b).join(' or ')} pinnar each, by trumps`
    }
    const second = state.declarerExchanges === 2 && definition.secondExchangePool
    const pool = second
        ? `Pool after a second ${definition.stock === StockUse.Turn ? 'turn' : 'exchange'}: ${poolRatesText(second)}`
        : `Pool: ${poolRatesText(definition.pool)}`
    return {
        goal: `${contractName(bid.contract)}: ${goal}`,
        pinnar,
        pool,
        ...(state.omkopPinnar > 0
            ? { paid: `Already paid ${pinnarText(state.omkopPinnar)} to each opponent` }
            : {})
    }
}
