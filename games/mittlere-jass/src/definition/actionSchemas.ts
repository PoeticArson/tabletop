import type * as Type from 'typebox'
import { DealHand } from '../actions/dealHand.js'
import { EndHand } from '../actions/endHand.js'
import { PlayCard } from '../actions/playCard.js'
import { ActionType } from './actions.js'

export const MittlereJassActionSchemas = {
    [ActionType.DealHand]: DealHand,
    [ActionType.PlayCard]: PlayCard,
    [ActionType.EndHand]: EndHand
} satisfies Record<ActionType, Type.TSchema>
