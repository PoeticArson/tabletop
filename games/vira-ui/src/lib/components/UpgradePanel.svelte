<script lang="ts">
    import { sameBid } from '@tabletop/vira'
    import { getGameSession } from '$lib/model/sessionContext.svelte.js'
    import { bidText } from '$lib/utils/contractText.js'

    // Straight after the auction the declarer of a solo or köpmisär keeps the bid or upgrades it to
    // a higher one of its type, clicked on the bid table.
    const gameSession = getGameSession()
    const state = $derived(gameSession.gameState)
    const won = $derived(state.bid)
    const picked = $derived(gameSession.pickedBid)
    const upgrading = $derived(picked !== undefined && won !== undefined && !sameBid(picked, won))
    const confirm = $derived(gameSession.bidsOnClick ? '' : ' and confirm it')
</script>

<div class="panel">
    <p>
        {#if picked && upgrading}
            Upgrade to {bidText(picked)}? Click it again on the table, or press Upgrade.
        {:else if won}
            You won the auction with {bidText(won)}. You may upgrade it: choose a higher one of its
            kind on the table{confirm}, or keep it.
        {/if}
    </p>
    <div class="buttons">
        {#if picked && upgrading}
            <button type="button" class="choice strong" onclick={() => gameSession.upgrade(picked)}
                >Upgrade to {bidText(picked)}</button
            >
        {/if}
        {#if won}
            <button
                type="button"
                class="choice"
                class:strong={!upgrading}
                onclick={() => gameSession.upgrade(won)}>Keep {bidText(won)}</button
            >
        {/if}
    </div>
</div>
