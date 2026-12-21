<script lang="ts">
    import { ActionType, sameBid } from '@tabletop/vira'
    import { getGameSession } from '$lib/model/sessionContext.svelte.js'
    import { bidText } from '$lib/utils/contractText.js'

    // The table itself takes the bid; here the player confirms it, or passes.
    const gameSession = getGameSession()
    const state = $derived(gameSession.gameState)
    const high = $derived(state.auction.high)
    const canPass = $derived(gameSession.canTake(ActionType.Pass))
    const picked = $derived(gameSession.pickedBid)
    // A player ahead of the high bidder in precedence may hold: bid the same again.
    const mayHold = $derived(
        high !== undefined && gameSession.biddableBids.some((bid) => sameBid(bid, high.bid))
    )
    const confirm = $derived(gameSession.bidsOnClick ? '' : ' and confirm it')
</script>

<div class="panel">
    <p>
        {#if picked}
            Bid {bidText(picked)}? Click it again on the table, or press Bid.
        {:else if high}
            {gameSession.getPlayerName(high.playerId)} bid {bidText(high.bid)}.
            {#if mayHold}
                You may hold it: choose it or a higher bid on the table{confirm}, or pass.
            {:else}
                Choose a higher bid on the table{confirm}, or pass.
            {/if}
        {:else}
            You open the bidding: choose a bid on the table{confirm}.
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
