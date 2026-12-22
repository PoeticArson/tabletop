<script lang="ts">
    import { ActionType, sameBid, ThiefPenaltyPinnar } from '@tabletop/vira'
    import { getGameSession } from '$lib/model/sessionContext.svelte.js'
    import { bidText } from '$lib/utils/contractText.js'
    import { MediaQuery } from 'svelte/reactivity'
    import BidMenu from './BidMenu.svelte'
    import ContractTerms from './ContractTerms.svelte'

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
    const narrow = new MediaQuery('max-width: 640px')
    // Over a gök: passing without the low guards needed is a thief pass.
    const guards = $derived(gameSession.lowGuardsToPass)
    const thief = $derived(guards !== undefined && guards.held < guards.needed)
    const suitsWord = (count: number) => (count === 1 ? '1 suit' : `${count} suits`)
    const thiefTitle = $derived(
        `A thief pass: if the gök is won, you pay your partner ${ThiefPenaltyPinnar} pinnar, unless they passed it without the low guards too.`
    )
</script>

<div class="panel">
    <p>
        {#if picked}
            Bid <ContractTerms contract={picked.contract}>{bidText(picked)}</ContractTerms>? {narrow.current
                ? 'Tap'
                : 'Click'} it again, or press Bid.
        {:else if high}
            {gameSession.getPlayerName(high.playerId)} bid
            <ContractTerms contract={high.bid.contract}>{bidText(high.bid)}</ContractTerms>.
            {#if mayHold}
                You may hold it: choose it or a higher bid{confirm}, or pass.
            {:else}
                Choose a higher bid{confirm}, or pass.
            {/if}
            {#if guards}
                <span class="note"
                    >To pass a gök you should hold a low guard in {suitsWord(guards.needed)}; you
                    hold {guards.held === 0 ? 'none' : `one in ${suitsWord(guards.held)}`}.</span
                >
            {/if}
        {:else}
            You open the bidding: choose a bid{confirm}.
        {/if}
    </p>
    <div class="buttons">
        <!-- Opened again for each player at a shared screen, as the state changes with each bid;
             not over the last hand's summary, which Forehand reads first. -->
        {#key state}<BidMenu label="Bids" openAtOnce={!gameSession.showsHandSummary} />{/key}
        {#if picked}
            <button type="button" class="choice strong" onclick={() => gameSession.bid(picked)}
                >Bid {bidText(picked)}</button
            >
        {/if}
        {#if canPass}
            <button
                type="button"
                class="choice pass"
                class:danger={thief}
                title={thief ? thiefTitle : undefined}
                onclick={() => gameSession.pass()}>{thief ? 'Thief pass' : 'Pass'}</button
            >
        {/if}
    </div>
</div>
