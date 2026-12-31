<script lang="ts">
    import {
        Character,
        DevaluedSuits,
        HandPoints,
        KingOfStars,
        MostReversals,
        PlayDirection,
        PowerWindow
    } from '@tabletop/cosmic-eidex'
    import { getGameSession } from '$lib/model/sessionContext.svelte.js'
    import { SuitNames } from '$lib/utils/cardText.js'
    import { directionName, directionSign, reversed } from '$lib/utils/direction.js'
    import CardChip from './CardChip.svelte'
    import ChoiceButton from './ChoiceButton.svelte'
    import NumberDraft from './NumberDraft.svelte'
    import SuitSign from './SuitSign.svelte'

    // The decision on a power that acts from the burying on.
    let { character }: { character: Character } = $props()

    const gameSession = getGameSession()
    const state = $derived(gameSession.gameState)
    const pass = () => gameSession.passPower()
    const picked = $derived(gameSession.pickedCards)

    const leaderId = $derived(state.forehandId())
    // The Laser does not bury for the Seer.
    const targets = $derived(
        gameSession.others.filter((id) => id !== state.ownerOf(Character.Seer)).map(gameSession.name)
    )
    const direction = $derived(state.playDirection())
    const reversalsLeft = $derived(MostReversals - (state.reversals ?? 0))
</script>

{#if character === Character.Laser}
    <p>
        Choose whether to fire the Laser: it draws the card {targets.join(' and ')}
        {targets.length === 1 ? 'buries' : 'each bury'}{#if gameSession.others.includes(leaderId)}, and
            the first card {gameSession.name(leaderId)} leads{/if}.
    </p>
    <div class="choices">
        <ChoiceButton onclick={() => gameSession.fireLaser()}>Fire the Laser</ChoiceButton>
        <ChoiceButton quiet onclick={pass}>Let them choose</ChoiceButton>
    </div>
{:else if character === Character.GraveRobber}
    <p>
        {#if gameSession.pickedCard}
            Choose who gets <CardChip cardId={gameSession.pickedCard} /> as their buried card. You pick up
            the one they buried.
        {:else}
            Choose a card to bury for another player, whose buried card you pick up.
        {/if}
    </p>
    <div class="choices">
        {#each gameSession.others as playerId (playerId)}
            <ChoiceButton
                disabled={!gameSession.pickedCard}
                onclick={() => gameSession.robGrave(playerId)}
                >Rob {gameSession.name(playerId)}</ChoiceButton
            >
        {/each}
        <ChoiceButton quiet onclick={pass}>Rob nobody</ChoiceButton>
    </div>
{:else if character === Character.TeaParty}
    {#if gameSession.returnsCards}
        <p>
            {#each gameSession.others as playerId, index (playerId)}
                {#if picked[index]}
                    {gameSession.name(playerId)} gets <CardChip cardId={picked[index]} />.
                {:else if picked.length === index}
                    Choose a card to give {gameSession.name(playerId)}.
                {/if}
            {/each}
        </p>
        <div class="choices">
            <ChoiceButton
                disabled={picked.length < gameSession.others.length}
                onclick={() => gameSession.returnCards()}>Give the cards</ChoiceButton
            >
        </div>
    {:else}
        {@const host = gameSession.name(state.ownerOf(Character.TeaParty) ?? '')}
        <p>
            {#if gameSession.pickedCard}
                Choose it again to give it to {host}.
            {:else}
                Choose a card to give {host} for the Tea Party. You get one of theirs back.
            {/if}
        </p>
    {/if}
{:else if character === Character.Predictor}
    <p>
        Choose the score you mean to hit. Win a trick and score exactly that, and both victory points
        are yours.
    </p>
    <div class="choices">
        <NumberDraft
            label="Announced score"
            lowest={0}
            highest={HandPoints}
            announces="Announce"
            onannounce={() => gameSession.announceScore()}
        />
    </div>
{:else if character === Character.Revaluator}
    <p>
        {#if gameSession.namedCard}
            Choose whether <CardChip cardId={gameSession.namedCard} /> beats every other card of its suit
            or loses to them all. Its points stay.
        {:else}
            Choose a card that is not yours, to make it the highest or the lowest of its suit.
        {/if}
    </p>
    <div class="choices">
        <ChoiceButton
            disabled={!gameSession.namedCard}
            onclick={() => gameSession.revalueCard(true)}>Highest</ChoiceButton
        >
        <ChoiceButton
            disabled={!gameSession.namedCard}
            onclick={() => gameSession.revalueCard(false)}>Lowest</ChoiceButton
        >
        <ChoiceButton quiet onclick={pass}>Change nothing</ChoiceButton>
    </div>
{:else if character === Character.Guggitaler}
    <p>
        Choose whether to play Guggitaler: every Heart scores 1 and <CardChip cardId={KingOfStars} /> scores
        4, and nothing else counts.
    </p>
    <div class="choices">
        <ChoiceButton onclick={() => gameSession.declareGuggitaler()}>Declare Guggitaler</ChoiceButton
        >
        <ChoiceButton quiet onclick={pass}>Score as usual</ChoiceButton>
    </div>
{:else if character === Character.Compass}
    {#if state.power?.window === PowerWindow.Buried}
        <p>Choose which way the play goes round the table.</p>
        <div class="choices">
            {#each Object.values(PlayDirection) as way (way)}
                <ChoiceButton onclick={() => gameSession.setDirection(way)}
                    >{directionSign(way)} {directionName(way)}</ChoiceButton
                >
            {/each}
        </div>
    {:else}
        <p>
            Choose whether to reverse the play, which now goes {directionName(direction).toLowerCase()}.
            You can {reversalsLeft === 1 ? 'do so once more' : 'do so twice'} this hand.
        </p>
        <div class="choices">
            <ChoiceButton onclick={() => gameSession.setDirection(reversed(direction))}
                >{directionSign(reversed(direction))} Reverse the play</ChoiceButton
            >
            <ChoiceButton quiet onclick={pass}>Keep it</ChoiceButton>
            <ChoiceButton quiet onclick={() => gameSession.passPower(true)}
                >Don’t ask again this hand</ChoiceButton
            >
        </div>
    {/if}
{:else if character === Character.BlackFriday}
    <p>
        Choose a suit whose points go to the Ravens of the same rank. Its cards stay as
        strong.
    </p>
    <div class="choices">
        {#each DevaluedSuits as suit (suit)}
            <ChoiceButton onclick={() => gameSession.devalueSuit(suit)}
                ><SuitSign {suit} /> {SuitNames[suit]}</ChoiceButton
            >
        {/each}
        <ChoiceButton quiet onclick={pass}>No Black Friday</ChoiceButton>
    </div>
{/if}

<style>
    .choices {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 8px;
        margin-top: 6px;
    }
</style>
