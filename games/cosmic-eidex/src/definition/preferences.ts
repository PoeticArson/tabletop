import type { TitlePreferenceDefinition } from '@tabletop/common'
import * as Type from 'typebox'

export const CosmicEidexPreferences = Type.Object(
    {
        // Each suit runs from high to low, left to right, in place of low to high.
        handHighToLow: Type.Boolean(),
        // A won trick stays on the table until a card is led to the next, in place of clearing to
        // its winner's pile once it has been seen.
        keepTricks: Type.Boolean(),
        // The card under the mouse in the player's hand rises, and the cards beside it part so more
        // of it shows.
        liftOnHover: Type.Boolean(),
        // One click or tap on a card plays or buries it, in place of one to pick it and another to
        // confirm.
        playOnClick: Type.Boolean()
    },
    { additionalProperties: false }
)

export type CosmicEidexPreferences = Type.Static<typeof CosmicEidexPreferences>

export const CosmicEidexPreferenceDefinition = {
    title: {
        schema: CosmicEidexPreferences,
        defaults: {
            handHighToLow: false,
            keepTricks: false,
            liftOnHover: false,
            playOnClick: false
        },
        version: 1
    }
} satisfies TitlePreferenceDefinition<typeof CosmicEidexPreferences>
