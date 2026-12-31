<script lang="ts">
    import { Character } from '@tabletop/cosmic-eidex'
    import { CalledGameEnding } from '@tabletop/frontend-components'
    import { getGameSession } from '$lib/model/sessionContext.svelte.js'
    import { modeSentence } from '$lib/utils/cardText.js'
    import { characterName } from '$lib/utils/characterText.js'
    import {
        describeExchanges,
        describePowers,
        describeReceived,
        describeSeen,
        describeStep,
        type Phrase
    } from '$lib/utils/history.js'
    import PhraseText from './PhraseText.svelte'
    import PowerChoice from './PowerChoice.svelte'

    const gameSession = getGameSession()
    const state = $derived(gameSession.gameState)
    const waitingFor = $derived(state.activePlayerIds.map(gameSession.name).join(' and '))
    // What led to the state on screen: in History View the step reached, otherwise the latest.
    const step = $derived(describeStep(gameSession.actions, gameSession.name))
    const leads = $derived(!state.trick?.plays.length)
    // What the powers have done to this hand, until I play my first card.
    const beforePlay = $derived(
        !state.tricks.length &&
            !state.trick?.plays.some((play) => play.playerId === gameSession.myPlayer?.id)
    )
    const news = $derived(
        beforePlay ? describePowers(gameSession.actions, gameSession.name) : []
    )
    const exchanges = $derived(
        beforePlay ? describeExchanges(
                  gameSession.myExchanges,
                  gameSession.name,
                  gameSession.myPlayerState?.character === Character.GraveRobber
              )
            : []
    )
    const seerId = $derived(state.ownerOf(Character.Seer))
    // The Laser buried a card for me, or the Seer has seen my lead.
    const settled: Phrase[] = $derived.by(() => {
        const { buried, chosenLead } = gameSession.myPlayerState ?? {}
        const lasered =
            state.laserFired &&
            ![seerId, state.ownerOf(Character.Laser)].includes(gameSession.myPlayer?.id)
        return [
            ...(chosenLead ? ['You will lead ', { cardId: chosenLead }, '. '] : []),
            ...(lasered && buried?.[0] ? ['You buried ', { cardId: buried[0] }, '. '] : [])
        ]
    })
    const notes = $derived(
        beforePlay
            ? [
                  settled,
                  describeSeen(gameSession.seen, gameSession.name),
                  describeReceived(gameSession.myPlayerState?.received ?? [], gameSession.name),
                  news,
                  exchanges
              ].filter((phrases) => phrases.length > 0)
            : []
    )

    const waitingTo = $derived.by(() => {
        if (gameSession.isBurying) {
            return 'to bury a card'
        }
        if (state.power === undefined) {
            return 'to play a card'
        }
        if (state.activePlayerIds.length > 1 || !isOwner(state.activePlayerIds[0])) {
            return state.power.offeredTo === undefined
                ? 'to give the Tea Party a card'
                : 'to answer the Trader'
        }
        return `to decide as the ${characterName(state.currentPower().character)}`
    })

    function isOwner(playerId: string | undefined): boolean {
        return state.ownerOf(state.currentPower().character) === playerId
    }

    const prompt = $derived.by(() => {
        if (gameSession.choosesLead) {
            const seer = gameSession.name(seerId ?? '')
            return gameSession.pickedCard
                ? 'Choose it again to settle it.'
                : `${modeSentence(gameSession.playMode)} Choose the card you will lead first: ${seer}, the Seer, sees it before burying.`
        }
        if (gameSession.buriesCard) {
            return gameSession.pickedCard
                ? 'Choose it again to bury it, or drag it onto the table.'
                : `${modeSentence(gameSession.playMode)} Choose a card to bury: you don’t play it, but its points are yours.`
        }
        if (gameSession.pickedCard) {
            return 'Choose it again to play it, or drag it onto the table.'
        }
        return leads
            ? 'Choose a card to lead, or drag it onto the table.'
            : 'Choose a card to play, or drag it onto the table.'
    })
</script>

<div class="action-area">
    {#if gameSession.isViewingHistory}
        <p>
            {#if step.length > 0}<PhraseText phrases={step} />{:else}The first deal.{/if}
        </p>
    {:else if gameSession.gameCall}
        <CalledGameEnding class="called" />
    {:else if state.result}
        <p class="headline">
            {state.winningPlayerIds.map(gameSession.name).join(' and ')} won the game!
        </p>
    {:else if gameSession.isMyTurn}
        {#if gameSession.decidesOnPower}<PowerChoice />{:else}<p>{prompt}</p>{/if}
        {#if notes.length > 0}
            <p class="news">
                {#each notes as phrases, index (index)}<PhraseText {phrases} />{' '}{/each}
            </p>
        {/if}
    {:else}
        <p>
            Waiting for {waitingFor} {waitingTo}.
            {#if step.length > 0}<span class="last"><PhraseText phrases={step} /></span>{/if}
        </p>
    {/if}
</div>

<style>
    .action-area {
        min-height: 2.4em;
        padding: 4px 14px 8px;
        font-size: 1rem;
        line-height: 1.45;
    }

    .headline {
        font-size: 1.15rem;
        font-weight: 700;
        color: #f6cf5b;
    }

    .news {
        margin-top: 4px;
        font-size: 0.92em;
        color: #d8d2c0;
    }

    .last {
        margin-left: 6px;
    }

    @media (max-width: 640px) {
        .action-area {
            min-height: 3em;
            padding: 2px 8px 6px;
            font-size: 0.88rem;
            line-height: 1.35;
        }
    }
</style>
