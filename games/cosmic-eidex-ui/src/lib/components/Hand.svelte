<script lang="ts">
    import { Hand } from '@tabletop/card-games-ui'
    import { getGameSession } from '$lib/model/sessionContext.svelte.js'
    import Card from './Card.svelte'

    let { cardWidth, width }: { cardWidth: number; width: number } = $props()

    const gameSession = getGameSession()
    const choosing = $derived(gameSession.choosableCards.length > 0)
</script>

{#snippet handCard(cardId: string)}
    {@const selectable = gameSession.choosableCards.includes(cardId)}
    <Card
        {cardId}
        {selectable}
        chosen={gameSession.pickedCards.includes(cardId)}
        dimmed={choosing && !selectable}
        onclick={() => gameSession.pickOrConfirm(cardId)}
    />
{/snippet}

<Hand
    cardIds={gameSession.myHand}
    dealKey={gameSession.gameState.handNumber()}
    card={handCard}
    {cardWidth}
    {width}
    openCard={gameSession.pickedCard}
    liftOnHover={gameSession.liftsOnHover}
    bind:slides={gameSession.handMayShift}
    draggable={gameSession.cardConfirms ? gameSession.choosableCards : []}
    ondrop={(cardId) => gameSession.confirmCard(cardId)}
    handPlace={gameSession.cardPlaces.myHand()}
    cardPlace={(cardId) => gameSession.cardPlaces.heldCard(cardId)}
/>
