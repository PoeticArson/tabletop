<script lang="ts">
    import { definitionOf, suitCategory, suitOf, type Suit } from '@tabletop/vira'
    import { getGameSession } from '$lib/model/sessionContext.svelte.js'
    import { capitalized, suitName } from '$lib/utils/cardFaces.js'
    import { bidText, categoryName, pinnarText } from '$lib/utils/contractText.js'
    import SuitIcon from './SuitIcon.svelte'

    // The suits the bid allows, each with what it pays.
    const gameSession = getGameSession()
    const state = $derived(gameSession.gameState)
    const bid = $derived(state.bid)
    const preference = $derived(suitOf(state.preferenceCard))

    function payText(suit: Suit): string {
        if (!bid) {
            return ''
        }
        const definition = definitionOf(bid.contract)
        const category = suitCategory(suit, preference)
        const pinnar = definition.kind === 'suit' ? definition.pinnar[category] : definition.pinnar
        return `${categoryName(category)} · ${pinnarText(pinnar)}`
    }
</script>

<div class="panel">
    <p>
        Name trumps{state.turned.length > 0 ? ' from the cards turned up' : ''} for {bid
            ? bidText(bid)
            : 'your contract'}:
    </p>
    <div class="buttons">
        {#each gameSession.trumpChoices as suit (suit)}
            <button type="button" class="choice suit" onclick={() => gameSession.nameTrump(suit)}>
                <span class="icon"><SuitIcon {suit} /></span>
                {capitalized(suitName(suit))}
                <span class="detail">{payText(suit)}</span>
            </button>
        {/each}
    </div>
</div>
