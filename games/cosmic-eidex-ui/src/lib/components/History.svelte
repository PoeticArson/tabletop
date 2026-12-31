<script lang="ts">
    import { CalledGameDescription } from '@tabletop/frontend-components'
    import { getGameSession } from '$lib/model/sessionContext.svelte.js'
    import { modeName } from '$lib/utils/cardText.js'
    import {
        describeAction,
        historyEntries,
        type HandEndEntry,
        type TrickEntry
    } from '$lib/utils/history.js'
    import { awardText } from '$lib/utils/verdict.js'
    import { modeTurnedBy } from '@tabletop/cosmic-eidex'
    import CardChip from './CardChip.svelte'
    import HandSummary from './HandSummary.svelte'
    import PhraseText from './PhraseText.svelte'

    const gameSession = getGameSession()
    const entries = $derived(
        historyEntries(gameSession.actions, gameSession.hasCompleteHistory).toReversed()
    )

    let opened: HandEndEntry | undefined = $state()
    let dialog: HTMLDialogElement | undefined = $state()

    function open(entry: HandEndEntry) {
        opened = entry
        dialog?.showModal()
    }

    // A click on the backdrop, outside the summary, closes it.
    function onDialogClick(event: MouseEvent) {
        if (event.target === dialog) {
            dialog?.close()
        }
    }

    function listed(playerIds: readonly string[]): string {
        return playerIds.map(gameSession.name).join(', ')
    }

    function colorOf(playerId: string): string {
        return gameSession.colors.getPlayerBgColorValue(playerId)
    }
</script>

{#snippet trick({ plays, winnerId }: TrickEntry)}
    <span class="plays">
        {#each plays as play (play.cardId)}
            <span
                class="play"
                class:winning={play.playerId === winnerId}
                style:--seat={colorOf(play.playerId)}
                title={gameSession.getPlayerName(play.playerId)}
            >
                <CardChip cardId={play.cardId} />
            </span>
        {/each}
    </span>
    {#if winnerId}<span class="outcome">{gameSession.getPlayerName(winnerId)} won</span>{/if}
{/snippet}

<ol class="history">
    {#each entries as entry (entry.key)}
        {#if entry.kind === 'deal'}
            <li class="deal">
                Hand {entry.hand}
                {#if entry.turnedCard && entry.dealerId}
                    <span class="turned">
                        <CardChip cardId={entry.turnedCard} />
                        {modeName(modeTurnedBy(entry.turnedCard))}, dealt by {gameSession.getPlayerName(
                            entry.dealerId
                        )}
                    </span>
                {/if}
            </li>
        {:else if entry.kind === 'trick'}
            <li class="entry trick">{@render trick(entry)}</li>
        {:else if entry.kind === 'burying'}
            <li class="entry">{listed(entry.playerIds)} buried a card</li>
        {:else if entry.kind === 'power'}
            <li class="entry">
                <PhraseText phrases={describeAction(entry.action, gameSession.name) ?? []} />
            </li>
        {:else if entry.kind === 'handEnd'}
            <li class="entry">
                <button type="button" aria-haspopup="dialog" onclick={() => open(entry)}
                    >{entry.result.players
                        .toSorted((a, b) => b.points - a.points)
                        .map((player) => `${gameSession.getPlayerName(player.playerId)} ${player.points}`)
                        .join(' · ')}. Victory points: {awardText(entry.result, gameSession.name)}</button
                >
            </li>
        {:else}
            <li class="entry called"><CalledGameDescription action={entry.action} /></li>
        {/if}
    {/each}
    {#if !gameSession.hasCompleteHistory}
        <li class="deal">Reading earlier history…</li>
    {/if}
</ol>

<dialog
    bind:this={dialog}
    aria-label="Hand summary"
    onclick={onDialogClick}
    onclose={() => (opened = undefined)}
>
    {#if opened}
        <HandSummary result={opened.result} hand={opened.hand} onclose={() => dialog?.close()} />
    {/if}
</dialog>

<style>
    .history {
        display: flex;
        flex-direction: column;
        gap: 5px;
        padding: 6px 10px;
        font-size: 0.88rem;
    }

    .deal {
        margin: 2px 0 8px;
        padding-top: 4px;
        border-top: 1px solid rgb(245 236 210 / 0.25);
        color: #f6cf5b;
        font-weight: 700;
    }

    .turned {
        margin-left: 6px;
        color: #f5ecd2;
        font-weight: 400;
    }

    .trick {
        display: flex;
        align-items: center;
        gap: 10px;
    }

    .plays {
        display: flex;
        gap: 6px;
    }

    /* Each card stands on its player's color; the winning card is ringed. */
    .play {
        padding-bottom: 3px;
        border-bottom: 4px solid var(--seat);
    }

    .winning :global(.chip) {
        outline: 2px solid #f6cf5b;
    }

    .outcome {
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
    }

    .called {
        color: #f6cf5b;
        font-weight: 600;
    }

    button {
        text-align: left;
        text-decoration: underline dotted rgb(245 236 210 / 0.6);
        text-underline-offset: 3px;
        cursor: pointer;
    }

    button:hover {
        color: #f6cf5b;
    }

    dialog {
        --summary-width: min(640px, calc(100vw - 16px));
        --summary-height: calc(100dvh - 32px);
        margin: auto;
        border-radius: 14px;
        background: none;
    }

    dialog::backdrop {
        background: rgb(0 0 0 / 0.6);
    }

    @media (max-width: 640px) {
        dialog {
            --summary-scale: 0.78;
        }
    }
</style>
