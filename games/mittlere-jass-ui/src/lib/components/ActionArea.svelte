<script lang="ts">
    import { CalledGameEnding } from '@tabletop/frontend-components'
    import { netScore, suitOf } from '@tabletop/mittlere-jass'
    import { getGameSession } from '$lib/model/sessionContext.svelte.js'
    import { describeStep } from '$lib/utils/actionDescription.js'

    const gameSession = getGameSession()
    const state = $derived(gameSession.gameState)
    const names = { name: (playerId: string) => gameSession.getPlayerName(playerId) }
    const turnPlayerId = $derived(state.activePlayerIds[0])

    // What led to the state on screen: in History View the step reached, otherwise the latest.
    const stepDescription = $derived(describeStep(gameSession.actions, names))
    const leading = $derived(!state.trick?.plays.length)
    const ledCard = $derived(state.trick?.plays[0]?.cardId)
    const canSetTrump = $derived(
        state.trump === undefined &&
            ledCard !== undefined &&
            gameSession.playableCards.length > 0 &&
            !gameSession.myHand.some((cardId) => suitOf(cardId) === suitOf(ledCard))
    )
</script>

<div class="action-area">
    {#if gameSession.isViewingHistory}
        <p>{stepDescription.length > 0 ? stepDescription.join('. ') : 'The deal'}</p>
    {:else if gameSession.gameCall}
        <CalledGameEnding class="called" />
    {:else if state.result}
        <p class="headline">
            {state.winningPlayerIds
                .map((playerId) => gameSession.getPlayerName(playerId))
                .join(' and ')}
            {state.winningPlayerIds.length === 1 ? 'wins' : 'win'}!
        </p>
        <p>
            {state.players
                .toSorted((a, b) => netScore(b) - netScore(a))
                .map((player) => `${gameSession.getPlayerName(player.playerId)} ${netScore(player)}`)
                .join(' · ')}
        </p>
    {:else if gameSession.isMyTurn}
        <p>
            {#if gameSession.pickedCard}
                Click the raised card again, or drag it onto the table, to play it.
            {:else}
                Play a card{leading ? ' to lead the trick' : ''}: click it twice, or drag it onto
                the table.
            {/if}
        </p>
        {#if canSetTrump}
            <p class="note">You cannot follow suit: the suit of the card you play becomes trumps.</p>
        {/if}
    {:else}
        <p>
            {#if turnPlayerId}
                Waiting for {gameSession.getPlayerName(turnPlayerId)} to play a card.
            {/if}
            {#if stepDescription.length > 0}<span class="last">{stepDescription.join('. ')}.</span
                >{/if}
        </p>
    {/if}
</div>

<style>
    .action-area {
        display: flex;
        flex-direction: column;
        gap: 6px;
        padding: 6px 14px 10px;
        font-size: 0.95rem;
    }

    .headline {
        font-size: 1.1rem;
        font-weight: 700;
        color: #f2c94c;
    }

    .action-area :global(.called) {
        font-size: 1.05rem;
    }

    .note {
        font-size: 0.85rem;
        color: #f2c94c;
    }

    .last {
        margin-left: 6px;
        opacity: 0.75;
    }

    @media (max-width: 640px) {
        .action-area {
            gap: 4px;
            padding: 2px 8px 6px;
            font-size: 0.85rem;
            line-height: 1.3;
        }

        .note {
            font-size: 0.75rem;
        }
    }
</style>
