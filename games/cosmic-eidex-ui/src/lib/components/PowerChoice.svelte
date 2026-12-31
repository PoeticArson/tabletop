<script lang="ts">
    import {
        ActionType,
        Character,
        counterpartOf,
        HighestBustScore,
        JackpotCard,
        LowestBustScore
    } from '@tabletop/cosmic-eidex'
    import { getGameSession } from '$lib/model/sessionContext.svelte.js'
    import { modeName } from '$lib/utils/cardText.js'
    import CardChip from './CardChip.svelte'
    import ChoiceButton from './ChoiceButton.svelte'
    import LaterPowerChoice from './LaterPowerChoice.svelte'
    import NumberDraft from './NumberDraft.svelte'

    // The decision on the power I am offered, or on the trade the Trader offers me.
    const gameSession = getGameSession()
    const state = $derived(gameSession.gameState)
    const character = $derived(gameSession.offeredPower)
    const pass = () => gameSession.passPower()
    const turnedCardHolder = $derived(gameSession.name(state.turnedCardHolderId ?? state.dealerId))
</script>

{#if gameSession.answersTrade}
    <p>
        {gameSession.name(state.ownerOf(Character.Trader) ?? '')} offers to swap whole hands with you.
        Choose whether to accept.
    </p>
    <div class="choices">
        <ChoiceButton onclick={() => gameSession.acceptTrade()}>Swap hands</ChoiceButton>
        <ChoiceButton quiet onclick={() => gameSession.refuseTrade()}>Keep my hand</ChoiceButton>
    </div>
{:else if character === Character.Trader}
    <p>Choose a player to offer a swap of whole hands, or keep yours.</p>
    <div class="choices">
        {#each state.tradePartners() as playerId (playerId)}
            <ChoiceButton onclick={() => gameSession.offerTrade(playerId)}
                >Offer {gameSession.name(playerId)} a swap</ChoiceButton
            >
        {/each}
        <ChoiceButton quiet onclick={pass}>Keep my hand</ChoiceButton>
        <ChoiceButton quiet onclick={() => gameSession.passPower(true)}
            >Don’t ask again this hand</ChoiceButton
        >
    </div>
{:else if character === Character.Trumphator}
    <p>
        Choose whether to turn the second card from the bottom, unseen, to decide trumps in place of
        <CardChip cardId={state.turnedCard} />.
    </p>
    <div class="choices">
        <ChoiceButton onclick={() => gameSession.changeTrumps()}>Turn another card</ChoiceButton>
        {#if gameSession.canTake(ActionType.PickUpCard)}
            <ChoiceButton
                quiet
                title="It goes into your hand, and can no longer be turned"
                onclick={() => gameSession.pickUpCard()}>Look at the third card</ChoiceButton
            >
        {/if}
        <ChoiceButton quiet onclick={pass}>Keep {modeName(gameSession.playMode)}</ChoiceButton>
    </div>
{:else if character === Character.Thief}
    {#if gameSession.canTake(ActionType.StealTurnedCard)}
        <p>
            {#if gameSession.pickedCard}
                Choose it again to give it to {turnedCardHolder} for <CardChip
                    cardId={state.turnedCard}
                />.
            {:else}
                Choose a card to give {turnedCardHolder} for <CardChip
                    cardId={state.turnedCard}
                />, or steal nothing.
            {/if}
        </p>
        <div class="choices">
            <ChoiceButton quiet onclick={pass}>Steal nothing</ChoiceButton>
        </div>
    {:else if gameSession.canTake(ActionType.GiveUpTurnedCard)}
        <p>
            You hold <CardChip cardId={state.turnedCard} /> yourself. Choose whether whoever holds <CardChip
                cardId={counterpartOf(state.turnedCard)}
            /> has to give it to you for yours.
        </p>
        <div class="choices">
            <ChoiceButton onclick={() => gameSession.giveUpTurnedCard()}>
                Take <CardChip cardId={counterpartOf(state.turnedCard)} /> for <CardChip
                    cardId={state.turnedCard}
                />
            </ChoiceButton>
            <ChoiceButton quiet onclick={pass}>Keep it</ChoiceButton>
        </div>
    {:else}
        <p>
            You hold <CardChip cardId={state.turnedCard} /> and <CardChip
                cardId={counterpartOf(state.turnedCard)}
            /> yourself, so there is nothing to steal.
        </p>
        <div class="choices"><ChoiceButton onclick={pass}>Go on</ChoiceButton></div>
    {/if}
{:else if character === Character.HotPotato}
    <p>
        Choose whether to declare a Hot Potato: whoever takes <CardChip
            cardId={Character.HotPotato}
        /> loses the hand.
    </p>
    <div class="choices">
        <ChoiceButton onclick={() => gameSession.declareHotPotato()}>Declare Hot Potato</ChoiceButton>
        <ChoiceButton quiet onclick={pass}>Not this hand</ChoiceButton>
    </div>
{:else if character === Character.SpeedTrap}
    <p>Choose the score at which a player goes bust this hand.</p>
    <div class="choices">
        <NumberDraft
            label="Bust score"
            lowest={LowestBustScore}
            highest={HighestBustScore}
            announces="Bust at"
            onannounce={() => gameSession.setBustScore()}
        />
    </div>
{:else if character === Character.Jackpot}
    <p>
        Choose the card that wins a jackpot of your buried card and every trick of only Ravens and
        Lizards.
    </p>
    <div class="choices">
        {#each Object.values(JackpotCard) as cardId (cardId)}
            <ChoiceButton onclick={() => gameSession.declareJackpot(cardId)}
                >Jackpot with <CardChip {cardId} /></ChoiceButton
            >
        {/each}
        <ChoiceButton quiet onclick={pass}>No jackpot</ChoiceButton>
    </div>
{:else if character === Character.Wishbone}
    <p>
        {#if gameSession.namedCard}
            Its holder gives you <CardChip cardId={gameSession.namedCard} /> and draws one of your cards
            at random.
        {:else}
            Choose a card to wish for. Its holder draws one of yours at random.
        {/if}
    </p>
    <div class="choices">
        <ChoiceButton disabled={!gameSession.namedCard} onclick={() => gameSession.makeWish()}
            >Wish for {#if gameSession.namedCard}<CardChip
                    cardId={gameSession.namedCard}
                />{:else}it{/if}</ChoiceButton
        >
        <ChoiceButton quiet onclick={pass}>No wish</ChoiceButton>
    </div>
{:else if character}
    <LaterPowerChoice {character} />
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
