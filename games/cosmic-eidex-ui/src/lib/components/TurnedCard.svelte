<script lang="ts">
    import { getGameSession } from '$lib/model/sessionContext.svelte.js'
    import { modeSentence } from '$lib/utils/cardText.js'
    import Card from './Card.svelte'
    import CardBack from './CardBack.svelte'

    // The dealer's last card lies open while the hands are buried from. On a phone the seat below
    // needs the room of the last line.
    let { short = false }: { short?: boolean } = $props()

    const gameSession = getGameSession()
    const state = $derived(gameSession.gameState)
</script>

<div class="turned">
    <div class="cards">
        {#each { length: state.faceDown?.count ?? 0 }, index (index)}<CardBack />{/each}
        <Card cardId={state.turnedCard} />
    </div>
    <p class="mode">{modeSentence(gameSession.playMode)}</p>
    {#if !short}
        <p class="whose">Turned from {gameSession.getPlayerName(state.dealerId)}’s hand</p>
    {/if}
</div>

<style>
    .turned {
        --card-w: 130px;
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 2px;
        text-align: center;
        color: #f5ecd2;
    }

    .cards {
        display: flex;
        gap: 12px;
    }

    .mode {
        margin-top: 10px;
        font-size: 1.25rem;
        font-weight: 700;
        color: #f6cf5b;
        white-space: nowrap;
    }

    .whose {
        font-size: 0.95rem;
        opacity: 0.85;
        white-space: nowrap;
    }
</style>
