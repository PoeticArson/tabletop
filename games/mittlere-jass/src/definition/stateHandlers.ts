import type { HydratedAction, MachineStateHandler } from '@tabletop/common'
import type { HydratedMittlereJassGameState } from '../model/gameState.js'
import { DealingStateHandler } from '../stateHandlers/dealing.js'
import { EndingHandStateHandler } from '../stateHandlers/endingHand.js'
import { EndOfGameStateHandler } from '../stateHandlers/endOfGame.js'
import { PlayingStateHandler } from '../stateHandlers/playing.js'
import { MachineState } from './states.js'

export const MittlereJassStateHandlers: Record<
    MachineState,
    MachineStateHandler<HydratedAction, HydratedMittlereJassGameState>
> = {
    [MachineState.Dealing]: new DealingStateHandler(),
    [MachineState.Playing]: new PlayingStateHandler(),
    [MachineState.EndingHand]: new EndingHandStateHandler(),
    [MachineState.EndOfGame]: new EndOfGameStateHandler()
}
