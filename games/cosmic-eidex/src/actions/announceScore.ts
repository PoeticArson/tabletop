import { GameAction, HydratableAction } from '@tabletop/common'
import * as Type from 'typebox'
import { Compile } from 'typebox/compile'
import { ScoreSchema } from '../components/characters.js'
import { ActionType } from '../definition/actions.js'
import type { HydratedCosmicEidexGameState } from '../model/gameState.js'

// The Predictor announces the score they mean to hit.
export type AnnounceScore = Type.Static<typeof AnnounceScore>
export const AnnounceScore = Type.Evaluate(
    Type.Intersect([
        Type.Omit(GameAction, ['playerId']),
        Type.Object({
            type: Type.Literal(ActionType.AnnounceScore),
            playerId: Type.String(),
            score: ScoreSchema
        })
    ])
)

export const AnnounceScoreValidator = Compile(AnnounceScore)

export function isAnnounceScore(action?: GameAction): action is AnnounceScore {
    return action?.type === ActionType.AnnounceScore
}

export class HydratedAnnounceScore
    extends HydratableAction<typeof AnnounceScore>
    implements AnnounceScore
{
    declare type: ActionType.AnnounceScore
    declare playerId: string
    declare score: number

    constructor(data: AnnounceScore) {
        super(data, AnnounceScoreValidator)
    }

    apply(state: HydratedCosmicEidexGameState) {
        state.announceScore(this.playerId, this.score)
    }
}
