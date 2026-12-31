<script lang="ts">
    import { Pack, Suits } from '@tabletop/cosmic-eidex'
    import { getGameSession } from '$lib/model/sessionContext.svelte.js'
    import Card from './Card.svelte'

    // The whole pack, a suit to a row, to name a card from. My own cards recede.
    const gameSession = getGameSession()
    const rows = Suits.map((suit) => Pack.cards.filter((card) => card.suit === suit))
</script>

<div class="pack" role="group" aria-label="Cards to choose from">
    {#each rows as cards, row (row)}
        <div class="row">
            {#each cards as { id } (id)}
                {@const selectable = !gameSession.myCards.includes(id)}
                <Card
                    cardId={id}
                    {selectable}
                    chosen={gameSession.namedCard === id}
                    dimmed={!selectable}
                    onclick={() => gameSession.pickFromPack(id)}
                />
            {/each}
        </div>
    {/each}
</div>

<style>
    .pack {
        --card-w: 56px;
        display: flex;
        flex-direction: column;
        gap: 8px;
        padding: 12px;
        border-radius: 14px;
        background: rgb(13 20 40 / 0.94);
    }

    .row {
        display: flex;
        gap: 8px;
    }

    :global(.portrait) .pack {
        --card-w: 62px;
    }
</style>
