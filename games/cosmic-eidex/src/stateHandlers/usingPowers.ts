import type { HydratedAction, MachineContext, MachineStateHandler } from '@tabletop/common'
import { Character, PowerWindow } from '../components/characters.js'
import { ActionType } from '../definition/actions.js'
import type { MachineState } from '../definition/states.js'
import type { HydratedCosmicEidexGameState } from '../model/gameState.js'

// The powers of a moment are offered one after another, in the order the rules give them. Each
// owner uses theirs or passes, and later ones react to what earlier ones did.
export class UsingPowersStateHandler implements MachineStateHandler<
    HydratedAction,
    HydratedCosmicEidexGameState
> {
    isValidAction(
        action: HydratedAction,
        { gameState }: MachineContext<HydratedCosmicEidexGameState>
    ): action is HydratedAction {
        return (
            action.playerId !== undefined &&
            choices(gameState, action.playerId).some((type) => type === action.type)
        )
    }

    validActionsForPlayer(
        playerId: string,
        { gameState }: MachineContext<HydratedCosmicEidexGameState>
    ): ActionType[] {
        return choices(gameState, playerId)
    }

    enter({ gameState }: MachineContext<HydratedCosmicEidexGameState>) {
        gameState.activePlayerIds = gameState.playersToDecide()
    }

    onAction(
        _action: HydratedAction,
        { gameState }: MachineContext<HydratedCosmicEidexGameState>
    ): MachineState {
        return gameState.phase()
    }
}

function choices(state: HydratedCosmicEidexGameState, playerId: string): ActionType[] {
    if (!state.playersToDecide().includes(playerId)) {
        return []
    }
    const { character, turn } = state.currentPower()
    switch (character) {
        case Character.Trader:
            return turn.offeredTo === undefined
                ? [ActionType.OfferTrade, ActionType.PassPower]
                : [ActionType.AcceptTrade, ActionType.RefuseTrade]
        case Character.Trumphator:
            return [
                ActionType.ChangeTrumps,
                ...(state.mayPickUpCard(playerId) ? [ActionType.PickUpCard] : []),
                ActionType.PassPower
            ]
        case Character.Thief:
            return state.turnedCardHolderId === playerId
                ? [
                      ...(state.mayGiveUpTurnedCard(playerId) ? [ActionType.GiveUpTurnedCard] : []),
                      ActionType.PassPower
                  ]
                : [ActionType.StealTurnedCard, ActionType.PassPower]
        case Character.HotPotato:
            return [ActionType.DeclareHotPotato, ActionType.PassPower]
        case Character.SpeedTrap:
            return [ActionType.SetBustScore]
        case Character.Jackpot:
            return [ActionType.DeclareJackpot, ActionType.PassPower]
        case Character.Wishbone:
            return [ActionType.WishForCard, ActionType.PassPower]
        case Character.Laser:
            return [ActionType.FireLaser, ActionType.PassPower]
        case Character.GraveRobber:
            return [ActionType.RobGrave, ActionType.PassPower]
        case Character.TeaParty:
            return [turn.receivedGifts ? ActionType.ReturnCards : ActionType.GiveCard]
        case Character.Predictor:
            return [ActionType.AnnounceScore]
        case Character.Revaluator:
            return [ActionType.RevalueCard, ActionType.PassPower]
        case Character.Guggitaler:
            return [ActionType.DeclareGuggitaler, ActionType.PassPower]
        case Character.Compass:
            return turn.window === PowerWindow.Buried
                ? [ActionType.SetDirection]
                : [ActionType.SetDirection, ActionType.PassPower]
        case Character.BlackFriday:
            return [ActionType.DevalueSuit, ActionType.PassPower]
        case Character.Seer:
            return []
    }
}
