import { Exposure, StockUse } from '../components/contracts.js'
import { MachineState } from '../definition/states.js'
import type { HydratedViraGameState } from '../model/gameState.js'

export function afterAuction(state: HydratedViraGameState): MachineState {
    state.closeAuction()
    const definition = state.definition()
    if (definition.stock === StockUse.WholeStock) {
        return MachineState.TakingStock
    }
    if (definition.kind === 'suit') {
        return MachineState.NamingTrump
    }
    return state.discardsDue() > 0 ? MachineState.Discarding : beforeOpponentsExchange(state)
}

export function afterTrump(state: HydratedViraGameState): MachineState {
    switch (state.definition().stock) {
        case StockUse.Purchase:
            return MachineState.Exchanging
        case StockUse.WholeStock:
            return MachineState.Deciding
        case StockUse.OpponentsOnly:
            return beforeOpponentsExchange(state)
    }
}

// Vira names trumps after discarding; a petite misär goes on to the opponents' exchange.
export function afterDiscard(state: HydratedViraGameState): MachineState {
    return state.definition().stock === StockUse.WholeStock
        ? MachineState.NamingTrump
        : beforeOpponentsExchange(state)
}

// Pagat: an ouverte royale hand is laid face up before the opponents exchange.
function beforeOpponentsExchange(state: HydratedViraGameState): MachineState {
    return state.exposure() === Exposure.Royale
        ? MachineState.ShowingHand
        : toOpponentsExchange(state)
}

export function toOpponentsExchange(state: HydratedViraGameState): MachineState {
    return state.nextExchangerId() === undefined
        ? afterOpponentsExchange(state)
        : MachineState.OpponentsExchanging
}

// Pagat: an ouverte hand is laid face up after the opponents' exchange, before the first lead.
function afterOpponentsExchange(state: HydratedViraGameState): MachineState {
    return state.exposure() === Exposure.Ouverte ? MachineState.ShowingHand : toPlay(state)
}

export function afterShowingHand(state: HydratedViraGameState): MachineState {
    return state.exposure() === Exposure.Royale ? toOpponentsExchange(state) : toPlay(state)
}

function toPlay(state: HydratedViraGameState): MachineState {
    state.startPlay()
    return MachineState.Playing
}
