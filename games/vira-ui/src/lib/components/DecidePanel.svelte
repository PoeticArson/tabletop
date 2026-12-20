<script lang="ts">
    import { Exposure } from '@tabletop/vira'
    import { getGameSession } from '$lib/model/sessionContext.svelte.js'
    import { playedText, settlementText } from '$lib/utils/contractText.js'
    import CardsPanel from './CardsPanel.svelte'

    // Just before the opponents may buy, or before play when they cannot, the declarer plays or
    // surrenders; after a first exchange they may instead exchange again.
    const gameSession = getGameSession()
    const state = $derived(gameSession.gameState)
    const bid = $derived(state.bid)
    const cost = $derived(gameSession.surrenderCost)
    const choice = $derived(gameSession.cardChoice)
    const open = $derived(state.shownHandId === gameSession.myPlayer?.id)
    const royale = $derived(state.exposure() === Exposure.Royale)
</script>

<div class="panel">
    <p>
        Play {bid ? playedText(bid, state.trump) : 'your contract'}, or surrender?{open && royale
            ? ' Your hand lies face up.'
            : ''}
        {#if cost}<span class="note">Surrendering {settlementText(cost)}.</span>{/if}
    </p>
    <div class="buttons">
        <button type="button" class="choice strong" onclick={() => gameSession.stand()}>Play</button
        >
        <button type="button" class="choice danger" onclick={() => gameSession.surrender()}
            >Surrender</button
        >
    </div>
    {#if choice}
        <CardsPanel {choice} />
    {/if}
</div>
