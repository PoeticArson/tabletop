<script lang="ts">
    import { CardFrame, CardImage } from '@tabletop/card-games-ui'
    import { card, Suit } from '@tabletop/cosmic-eidex'
    import { CosmicCardShape, faceOf } from '$lib/utils/cardArt.js'
    import { cardName, printedIndex } from '$lib/utils/cardText.js'

    let {
        cardId,
        selectable,
        chosen,
        dimmed,
        onclick
    }: {
        cardId: string
        selectable?: boolean
        chosen?: boolean
        dimmed?: boolean
        onclick?: () => void
    } = $props()

    const found = $derived(card(cardId))
</script>

<CardFrame
    label={cardName(cardId)}
    shape={CosmicCardShape}
    {selectable}
    {chosen}
    {dimmed}
    {onclick}
>
    <CardImage
        art={faceOf(cardId)}
        name={printedIndex(found.rank)}
        red={found.suit === Suit.Hearts}
    />
</CardFrame>
