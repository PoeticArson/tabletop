<script lang="ts">
    import { Character, KingOfStars, MostReversals, Suit } from '@tabletop/cosmic-eidex'
    import { getGameSession } from '$lib/model/sessionContext.svelte.js'
    import { SuitNames } from '$lib/utils/cardText.js'
    import { directionName, directionSign } from '$lib/utils/direction.js'
    import { JackpotPile } from '$lib/utils/trickMotion.js'
    import CardBack from './CardBack.svelte'
    import CardChip from './CardChip.svelte'
    import SuitSign from './SuitSign.svelte'

    // What the characters have declared for this hand, in view for as long as it holds.
    const gameSession = getGameSession()
    const state = $derived(gameSession.gameState)
    const jackpot = $derived(state.jackpot)
    // Guggitaler points know neither a Hot Potato nor another bust score.
    const hotPotato = $derived(state.hotPotato && !state.guggitaler)
    const bustScore = $derived(state.guggitaler ? undefined : state.bustScore)
    const reversalsLeft = $derived(
        state.reversalsOver ? 0 : MostReversals - (state.reversals ?? 0)
    )
    const inJackpot = $derived(gameSession.wonCardsOf(JackpotPile))
</script>

{#if hotPotato || bustScore !== undefined || jackpot || state.guggitaler || state.direction || state.revalued || state.devalued || state.prediction !== undefined}
    <ul class="terms">
        {#if state.guggitaler}
            <li title="Every Heart scores 1 and the King of Stars 4; nothing else counts">
                Guggitaler <span class="paper"><SuitSign suit={Suit.Hearts} /></span> 1 <CardChip
                    cardId={KingOfStars}
                /> 4
            </li>
        {/if}
        {#if hotPotato}
            <li title="Whoever takes the Jack of Ravens loses the hand">
                Hot Potato <CardChip cardId={Character.HotPotato} />
            </li>
        {/if}
        {#if bustScore !== undefined}
            <li title="A player who scores this much goes bust">Bust at {bustScore}</li>
        {/if}
        {#if state.prediction !== undefined}
            <li title="Both victory points for scoring exactly this with a trick won">
                {gameSession.name(state.ownerOf(Character.Predictor) ?? '')} announced {state.prediction}
            </li>
        {/if}
        {#if state.revalued}
            <li title="For the whole hand; its points stay">
                <CardChip cardId={state.revalued.cardId} />
                {state.revalued.highest ? 'highest' : 'lowest'} of its suit
            </li>
        {/if}
        {#if state.devalued}
            <li title="{SuitNames[state.devalued]} score nothing; Ravens score their points too">
                <span class="paper"><SuitSign suit={state.devalued} /></span> points on
                <span class="paper"><SuitSign suit={Suit.Ravens} /></span>
            </li>
        {/if}
        {#if state.direction}
            <li title="The Compass can reverse the play {reversalsLeft} more times">
                {directionSign(state.direction)} {directionName(state.direction)}
            </li>
        {/if}
        {#if jackpot}
            <li title="Whoever takes this card wins the jackpot">
                Jackpot <CardChip cardId={jackpot.cardId} />
                {#if jackpot.winnerId}
                    won by {gameSession.name(jackpot.winnerId)}
                {:else}
                    <span
                        class="pile"
                        class:empty={inJackpot === 0}
                        {@attach gameSession.cardPlaces.trickPile(JackpotPile)}
                        >{#if inJackpot > 0}<CardBack />{/if}</span
                    >
                    {inJackpot}
                {/if}
            </li>
        {/if}
    </ul>
{/if}

<style>
    .terms {
        display: flex;
        flex-wrap: wrap;
        justify-content: center;
        gap: 8px;
        font-size: 1.1rem;
        font-weight: 700;
        color: #f5ecd2;
    }

    li {
        display: inline-flex;
        align-items: center;
        gap: 7px;
        min-height: 42px;
        padding: 3px 14px;
        border: 1px solid rgb(246 207 91 / 0.7);
        border-radius: 999px;
        background: rgb(13 20 40 / 0.6);
        white-space: nowrap;
    }

    .paper {
        display: inline-flex;
        padding: 1px 3px;
        border-radius: 3px;
        background: #f7f3ec;
    }

    .pile {
        --card-w: 22px;
        box-sizing: border-box;
        display: block;
        width: var(--card-w);
        height: calc(var(--card-w) * 1.556);
        border-radius: 3px;
    }

    .pile.empty {
        border: 2px dashed rgb(245 236 210 / 0.5);
    }
</style>
