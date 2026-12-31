import { SystemActionHandler } from '@tabletop/card-games'
import type { HydratedAction, MachineStateHandler } from '@tabletop/common'
import { DealHand } from '../actions/dealHand.js'
import { EndHand } from '../actions/endHand.js'
import { LeadFirstCard } from '../actions/leadFirstCard.js'
import { LookAtBuriedCards } from '../actions/lookAtBuriedCards.js'
import { ReceiveCards } from '../actions/receiveCards.js'
import type { HydratedCosmicEidexGameState } from '../model/gameState.js'
import { BuryingStateHandler } from '../stateHandlers/burying.js'
import { EndOfGameStateHandler } from '../stateHandlers/endOfGame.js'
import { PlayingStateHandler } from '../stateHandlers/playing.js'
import { UsingPowersStateHandler } from '../stateHandlers/usingPowers.js'
import { MachineState } from './states.js'

export const CosmicEidexStateHandlers: Record<
    MachineState,
    MachineStateHandler<HydratedAction, HydratedCosmicEidexGameState>
> = {
    [MachineState.Dealing]: new SystemActionHandler(DealHand, (state) => state.phase()),
    [MachineState.UsingPowers]: new UsingPowersStateHandler(),
    [MachineState.Burying]: new BuryingStateHandler(),
    [MachineState.LookingAtBuriedCards]: new SystemActionHandler(LookAtBuriedCards, (state) =>
        state.phase()
    ),
    [MachineState.ReceivingCards]: new SystemActionHandler(ReceiveCards, (state) => state.phase()),
    [MachineState.LeadingFirstCard]: new SystemActionHandler(LeadFirstCard, (state) =>
        state.phase()
    ),
    [MachineState.Playing]: new PlayingStateHandler(),
    [MachineState.EndingHand]: new SystemActionHandler(EndHand, (state) =>
        state.winnerId() === undefined ? MachineState.Dealing : MachineState.EndOfGame
    ),
    [MachineState.EndOfGame]: new EndOfGameStateHandler()
}
