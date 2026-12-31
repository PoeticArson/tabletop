import {
    clearStagedSelectionAtOrAfter,
    getStagedSelectionValue,
    setStagedSelectionValue,
    type StagedSelectionState
} from '@tabletop/frontend-components'

// Burying, playing and giving a card take two clicks: the first picks it, the second confirms it.
// A card named from the pack is picked the same way. The Tea Party picks a second card, and a
// number to announce is a draft that one Undo drops.
export type CardSelectionValues = { card: string; secondCard: string; number: number }
export type CardSelection = StagedSelectionState<CardSelectionValues>

export const CardStageOrder = [
    'card',
    'secondCard',
    'number'
] as const satisfies readonly (keyof CardSelectionValues)[]

export function pickedCardOf(selection: CardSelection): string | undefined {
    return getStagedSelectionValue<CardSelectionValues, 'card'>(selection, 'card')
}

export function pickCard(cardId: string): CardSelection {
    return setStagedSelectionValue<CardSelectionValues, 'card'>(
        {},
        CardStageOrder,
        'card',
        cardId,
        'manual'
    )
}

export function secondCardOf(selection: CardSelection): string | undefined {
    return getStagedSelectionValue<CardSelectionValues, 'secondCard'>(selection, 'secondCard')
}

// Picks one card after the other. Picking either again lets it go, with the one picked after it.
export function pickOneOfTwo(selection: CardSelection, cardId: string): CardSelection {
    const first = pickedCardOf(selection)
    if (first === undefined || first === cardId) {
        return first === undefined ? pickCard(cardId) : {}
    }
    return secondCardOf(selection) === cardId
        ? clearStagedSelectionAtOrAfter<CardSelectionValues, 'secondCard'>(
              selection,
              CardStageOrder,
              'secondCard'
          )
        : setStagedSelectionValue<CardSelectionValues, 'secondCard'>(
              selection,
              CardStageOrder,
              'secondCard',
              cardId,
              'manual'
          )
}

export function draftedNumberOf(selection: CardSelection): number | undefined {
    return getStagedSelectionValue<CardSelectionValues, 'number'>(selection, 'number')
}

export function draftNumber(value: number): CardSelection {
    return setStagedSelectionValue<CardSelectionValues, 'number'>(
        {},
        CardStageOrder,
        'number',
        value,
        'manual'
    )
}
