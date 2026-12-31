<script lang="ts">
    import { BustScore, cardPoints, Direction, Pack, strength, Suit, type PlayMode } from '@tabletop/cosmic-eidex'
    import { getGameSession } from '$lib/model/sessionContext.svelte.js'
    import { printedIndex } from '$lib/utils/cardText.js'
    import { CharacterTexts } from '$lib/utils/characterText.js'

    const gameSession = getGameSession()
    let dialog: HTMLDialogElement | undefined = $state()
    const cast = $derived(gameSession.gameState.players.filter((player) => player.character))

    const Columns: { name: string; suit: Suit; mode: PlayMode }[] = [
        { name: 'Trumps', suit: Suit.Hearts, mode: Suit.Hearts },
        { name: 'Other suits', suit: Suit.Stars, mode: Suit.Hearts },
        { name: 'Top-down', suit: Suit.Stars, mode: Direction.TopDown },
        { name: 'Bottom-up', suit: Suit.Stars, mode: Direction.BottomUp }
    ]

    const ranking = Columns.map(({ name, suit, mode }) => ({
        name,
        cards: Pack.cards
            .filter((card) => card.suit === suit)
            .toSorted((a, b) => strength(b.id, mode) - strength(a.id, mode))
            .map((card) => ({ index: printedIndex(card.rank), points: cardPoints(card.id, mode) }))
    }))
    const places = ranking[0]?.cards.map((_, place) => place) ?? []

    function onDialogClick(event: MouseEvent) {
        if (event.target === dialog) {
            dialog?.close()
        }
    }
</script>

<button
    type="button"
    class="header-button"
    aria-label="Rules"
    title="Rules"
    aria-haspopup="dialog"
    onclick={() => dialog?.showModal()}>?</button
>

<dialog bind:this={dialog} aria-label="Rules" onclick={onDialogClick}>
    <div class="rules">
        <header>
            <h2>Rules</h2>
            <button type="button" class="close" aria-label="Close" onclick={() => dialog?.close()}
                >×</button
            >
        </header>

        <h3>Goal</h3>
        <p>
            Each hand pays two victory points. Score the most or the fewest, but never land in the
            middle, and stay under {BustScore}. The first player to reach 7 wins.
        </p>

        <h3>A hand</h3>
        <ul>
            <li>Everyone holds 12 cards. The dealer’s last card is turned up for all to see.</li>
            <li>
                An Ace means top-down: no trumps, high cards win. A 6 means bottom-up: no trumps, low
                cards win. Any other card makes its suit trumps.
            </li>
            <li>Bury one card face down. You don’t play it, but its points are yours.</li>
            <li>The player on the dealer’s left leads the first of eleven tricks.</li>
        </ul>

        <h3>Playing a card</h3>
        <ul>
            <li>Follow the suit led if you can. You may also trump instead of following.</li>
            <li>
                When another suit is led, never play a trump lower than one already in the trick,
                unless you hold only trumps.
            </li>
            <li>The Jack (B) of trumps never has to follow a trump lead.</li>
        </ul>

        <h3>Strength and points</h3>
        <table>
            <thead>
                <tr>
                    {#each ranking as column (column.name)}<th>{column.name}</th>{/each}
                </tr>
            </thead>
            <tbody>
                {#each places as place (place)}
                    <tr>
                        {#each ranking as column (column.name)}
                            <td>
                                <strong>{column.cards[place]?.index}</strong>
                                {column.cards[place]?.points}
                            </td>
                        {/each}
                    </tr>
                {/each}
            </tbody>
        </table>
        <p>Strongest first. D is the Queen, B the Jack. The last trick is worth 5 more: 157 in all.</p>

        <h3>Victory points</h3>
        <ul>
            <li><strong>Match:</strong> win every trick and take both points.</li>
            <li>
                <strong>Bust:</strong> if a player scores {BustScore} or more, the other two take one
                each.
            </li>
            <li>
                <strong>Otherwise</strong> the highest and the lowest score take one each. If two
                players are level, the third takes both.
            </li>
        </ul>

        <h3>The finish line</h3>
        <ul>
            <li>
                Two players can’t reach 7 together. If both would, neither does, and the one with the
                lower score in the hand falls back to 5. If they are level, the hand is dealt again.
            </li>
            <li>
                If all three stand at 6 and nobody takes both points, Chaos gives them to the player
                who would have got nothing.
            </li>
        </ul>

        {#if cast.length > 0}
            <h3>Cosmic Characters at this table</h3>
            <ul>
                {#each cast as { playerId, character } (playerId)}
                    {#if character}
                        <li>
                            <strong
                                >{CharacterTexts[character].name} ({gameSession.name(playerId)}):</strong
                            >
                            {CharacterTexts[character].power}
                        </li>
                    {/if}
                {/each}
            </ul>
            <p>
                When several powers apply at once, the higher card acts first, and within a rank
                Lizards, Ravens, Hearts, Stars. Later ones react to it.
            </p>
        {/if}

        <p class="credits">
            Cosmic Eidex is a game by Urs Hostettler with illustrations by Res Brandenberger,
            published by Fata Morgana, Bern, and used here with permission.
        </p>
    </div>
</dialog>

<style>
    dialog {
        width: min(600px, calc(100vw - 24px));
        max-height: calc(100dvh - 32px);
        margin: auto;
        padding: 0;
        overflow-y: auto;
        overscroll-behavior: contain;
        border: 2px solid #c4932a;
        border-radius: 14px;
        background: #fbf6e6;
        color: #2a2116;
        font-weight: 400;
        text-align: left;
    }

    dialog::backdrop {
        background: rgb(0 0 0 / 0.6);
    }

    .rules {
        padding: 14px 20px 20px;
        font-size: 0.95rem;
        line-height: 1.45;
    }

    header {
        display: flex;
        align-items: center;
        justify-content: space-between;
    }

    h2 {
        font-size: 1.3rem;
        font-weight: 800;
    }

    h3 {
        margin: 12px 0 2px;
        font-weight: 800;
        color: #8a5a06;
    }

    .close {
        width: 32px;
        height: 32px;
        border-radius: 50%;
        font-size: 1.3rem;
        line-height: 1;
        cursor: pointer;
    }

    ul {
        padding-left: 1.2em;
        list-style: disc;
    }

    li + li {
        margin-top: 3px;
    }

    table {
        width: 100%;
        margin: 4px 0;
        border-collapse: collapse;
    }

    th,
    td {
        padding: 2px 6px;
        text-align: center;
        font-variant-numeric: tabular-nums;
    }

    tbody tr {
        border-top: 1px solid #e0cf9d;
    }

    .credits {
        margin-top: 14px;
        padding-top: 8px;
        border-top: 1px solid #e0cf9d;
        font-size: 0.85rem;
    }

    td strong {
        display: inline-block;
        width: 1.6em;
    }
</style>
