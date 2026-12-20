<script lang="ts">
    import { ActionType } from '@tabletop/vira'
    import { getGameSession } from '$lib/model/sessionContext.svelte.js'
    import { bidText } from '$lib/utils/contractText.js'

    // The table itself takes the bid; here the player confirms it, or passes.
    const gameSession = getGameSession()
    const state = $derived(gameSession.gameState)
    const high = $derived(state.auction.high)
    const canPass = $derived(gameSession.canTake(ActionType.Pass))
    const picked = $derived(gameSession.pickedBid)
</script>

<div class="panel">
    <p>
        {#if picked}
            Bid {bidText(picked)}? Click it again on the table, or press Bid.
        {:else if high}
            {gameSession.getPlayerName(high.playerId)} bid {bidText(high.bid)}. Choose a higher bid
            on the table{gameSession.bidsOnClick ? '' : ' and confirm it'}, or pass.
        {:else}
            You open the bidding: choose a bid on the table{gameSession.bidsOnClick
                ? ''
                : ' and confirm it'}.
        {/if}
    </p>
    <div class="buttons">
        {#if picked}
            <button type="button" class="choice strong" onclick={() => gameSession.bid(picked)}
                >Bid {bidText(picked)}</button
            >
        {/if}
        {#if canPass}
            <button type="button" class="choice pass" onclick={() => gameSession.pass()}
                >Pass</button
            >
        {/if}
    </div>
</div>
