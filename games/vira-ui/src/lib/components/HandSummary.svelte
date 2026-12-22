<script lang="ts">
    import { HandSize, Outcome, playedDefinition, type HandResult } from '@tabletop/vira'
    import { getGameSession } from '$lib/model/sessionContext.svelte.js'
    import { antesText, thiefPassText } from '$lib/utils/actionDescription.js'
    import {
        betarText,
        outcomeText,
        pinnarText,
        playedText,
        settlementText,
        signed,
        tricksText
    } from '$lib/utils/contractText.js'
    import Card from './Card.svelte'

    // One hand's result, from its end action alone: the contract and how it went, what it paid,
    // the stock left unseen, and after the last deal the pool shared out.
    let { result, onclose }: { result: HandResult; onclose: () => void } = $props()

    const gameSession = getGameSession()
    const record = $derived(result.record)
    const definition = $derived(playedDefinition(record.bid.contract, record.gaskMisar))
    const thieves = $derived(thiefPassText(record, gameSession.names))
    const declarer = $derived(gameSession.getPlayerName(record.declarerId))
    const handCards = $derived(definition.kind === 'misar' ? definition.cards : HandSize)
    const outcome = $derived(
        record.surrendered
            ? 'Surrendered'
            : `${outcomeText(record.bid.contract, record.settlement.outcome, record.gaskMisar)}`
    )
    const tricks = $derived(
        definition.kind === 'suit'
            ? `${tricksText(record.declarerTricks)} of ${definition.tricks}`
            : record.declarerTricks === 0
              ? 'no trick'
              : tricksText(record.declarerTricks)
    )
    const stoppedEarly = $derived(!record.surrendered && record.tricksPlayed < handCards)
    const columns = $derived(gameSession.seatsFromMe)

    function changeOf(playerId: string): number {
        return record.changes.find((change) => change.playerId === playerId)?.pinnar ?? 0
    }

    function shareOf(playerId: string): number | undefined {
        return result.poolShares?.find((share) => share.playerId === playerId)?.pinnar
    }
</script>

<section class="summary" aria-label="Hand {record.deal}">
    <header>
        <h2>Hand {record.deal}</h2>
        <button type="button" class="close" aria-label="Close" title="Close" onclick={onclose}
            >×</button
        >
    </header>
    <p class="contract">
        {declarer} played {playedText(
            record.bid,
            record.trump,
            record.gaskMisar
        )}{record.secondExchange ? ', after omköp' : ''}.
    </p>
    <p class="outcome" class:won={record.settlement.outcome === Outcome.Won && !record.surrendered}>
        {outcome}{record.surrendered ? '' : `, with ${tricks}`}.
    </p>
    {#if stoppedEarly}
        <p class="note">
            Play stopped after trick {record.tricksPlayed}: no later trick could change the payment.
        </p>
    {/if}
    <p>{declarer} {settlementText(record.settlement)}.</p>
    {#if record.antes > 0}
        <p class="note">{antesText(record.antes)}.</p>
    {/if}
    {#if thieves}
        <p>{thieves}.</p>
    {/if}

    <table>
        <thead>
            <tr>
                <th></th>
                {#each columns as playerId (playerId)}
                    <th
                        scope="col"
                        style:--seat={gameSession.colors.getPlayerBgColorValue(playerId)}
                        >{gameSession.getPlayerName(playerId)}</th
                    >
                {/each}
            </tr>
        </thead>
        <tbody>
            <tr>
                <th scope="row">This hand</th>
                {#each columns as playerId (playerId)}
                    <td class:gain={changeOf(playerId) > 0} class:loss={changeOf(playerId) < 0}
                        >{signed(changeOf(playerId))}</td
                    >
                {/each}
            </tr>
            {#if result.poolShares}
                <tr>
                    <th scope="row">Pool shared</th>
                    {#each columns as playerId (playerId)}
                        <td>{signed(shareOf(playerId) ?? 0)}</td>
                    {/each}
                </tr>
            {/if}
        </tbody>
    </table>
    <p class="note">
        In pinnar (8 to a bet). The pool {result.poolShares
            ? 'was shared out after the last deal'
            : `holds ${betarText(record.pool)}`}.
    </p>

    {#if result.unusedStock.length > 0}
        <div class="stock">
            <p class="label">Left in the stock, unseen during play</p>
            <div class="cards">
                {#each result.unusedStock as cardId (cardId)}
                    <Card {cardId} />
                {/each}
            </div>
        </div>
    {/if}
    {#if result.poolShares}
        <p class="note">
            Each player took a third of the pool, {pinnarText(
                result.poolShares.reduce((sum, share) => sum + share.pinnar, 0)
            )} in all; any odd pinnar went by the Sydgöken rule.
        </p>
    {/if}
</section>

<style>
    .summary {
        width: var(--summary-width, 560px);
        max-height: var(--summary-height, 540px);
        overflow-y: auto;
        padding: 12px 18px 16px;
        border-radius: 12px;
        border: 2px solid #8a7346;
        background: #f4ead2;
        color: #2f2414;
        font-size: 0.95rem;
        transform: scale(var(--summary-scale, 1));
        transform-origin: top center;
    }

    header {
        display: flex;
        align-items: center;
        justify-content: space-between;
    }

    h2 {
        font-family: Georgia, 'Times New Roman', serif;
        font-size: 1.25rem;
        font-weight: 700;
    }

    .close {
        width: 30px;
        height: 30px;
        border-radius: 50%;
        font-size: 1.3rem;
        line-height: 1;
        color: #6b5530;
    }

    .close:hover {
        background: rgb(107 85 48 / 0.12);
    }

    p {
        margin: 4px 0;
    }

    .contract {
        font-weight: 600;
    }

    .outcome {
        font-size: 1.1rem;
        font-weight: 700;
        color: #9b2c2c;
    }

    .outcome::first-letter {
        text-transform: uppercase;
    }

    .outcome.won {
        color: #2c6e49;
    }

    .note {
        font-size: 0.85rem;
        color: #5c4a2a;
    }

    table {
        width: 100%;
        margin: 10px 0 4px;
        border-collapse: collapse;
        font-variant-numeric: tabular-nums;
    }

    th,
    td {
        padding: 3px 6px;
        border-bottom: 1px solid #d8c69d;
        text-align: right;
    }

    thead th {
        border-bottom: 3px solid var(--seat);
    }

    tbody th {
        text-align: left;
        font-weight: 600;
    }

    .gain {
        color: #2c6e49;
        font-weight: 700;
    }

    .loss {
        color: #9b2c2c;
        font-weight: 700;
    }

    .stock {
        margin-top: 10px;
    }

    .label {
        font-size: 0.75rem;
        font-weight: 700;
        letter-spacing: 0.08em;
        text-transform: uppercase;
        color: #6b5530;
    }

    .cards {
        --card-w: 38px;
        display: flex;
        flex-wrap: wrap;
        gap: 4px;
    }
</style>
