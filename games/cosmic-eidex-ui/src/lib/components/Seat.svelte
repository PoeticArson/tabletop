<script lang="ts">
    import { MachineState, WinningPoints } from '@tabletop/cosmic-eidex'
    import { getGameSession } from '$lib/model/sessionContext.svelte.js'
    import Card from './Card.svelte'
    import CardBack from './CardBack.svelte'
    import CharacterChip from './CharacterChip.svelte'

    let { playerId, mine = false }: { playerId: string; mine?: boolean } = $props()

    const gameSession = getGameSession()
    const state = $derived(gameSession.gameState)
    const player = $derived(state.getPlayerState(playerId))
    const fill = $derived(gameSession.colors.getPlayerBgColorValue(playerId))
    const ink = $derived(gameSession.colors.getPlayerTextColorValue(playerId))
    const active = $derived(state.activePlayerIds.includes(playerId))
    const won = $derived(gameSession.wonCardsOf(playerId))
    const buried = $derived(player.buriedCount > 0)
    const myBuriedCard = $derived(mine ? gameSession.myBuriedCard : undefined)
    // What I saw buried there as the Seer, until the Grave Robber took it.
    const seenThere = $derived(gameSession.seen.find((cards) => cards.playerId === playerId))
    const shownBuried = $derived(
        myBuriedCard ?? (seenThere?.robbed ? undefined : seenThere?.buried)
    )
    const over = $derived(state.machineState === MachineState.EndOfGame)
</script>

<div class="seat" class:active {@attach gameSession.cardPlaces.seat(playerId)}>
    <div class="plate" style:background={fill} style:color={ink}>
        <span class="name">{gameSession.getPlayerName(playerId)}</span>
        {#if !over && state.dealerId === playerId}<span class="dealer" title="Dealer">D</span>{/if}
        <span
            class="points"
            title="{player.victoryPoints} of {WinningPoints} victory points"
            aria-label="{player.victoryPoints} of {WinningPoints} victory points"
            >{player.victoryPoints}</span
        >
    </div>
    {#if player.character && !mine}<CharacterChip character={player.character} />{/if}
    {#if !over}
        <div class="facts">
            {#if player.character && mine}<CharacterChip character={player.character} />{/if}
            <span class="fact" title={buried ? 'Buried a card' : 'No card buried yet'}>
                <span
                    class="place"
                    class:empty={!buried}
                    {@attach gameSession.cardPlaces.buriedCard(playerId)}
                >
                    {#if shownBuried}<Card cardId={shownBuried} />{:else if buried}<CardBack
                        />{/if}
                </span>
                {buried ? 'Buried' : 'To bury'}
            </span>
            <span class="fact" title="{won} {won === 1 ? 'card' : 'cards'} won">
                <span
                    class="place"
                    class:empty={won === 0}
                    {@attach gameSession.cardPlaces.trickPile(playerId)}
                >
                    {#if won > 0}<CardBack />{/if}
                </span>
                {won} won
            </span>
        </div>
    {/if}
    {#if !mine && player.handCount > 0}
        <!-- Drawn afresh each deal, as a hand's last card leaves its back hidden. -->
        {#key state.handNumber()}
            <div class="backs">
                {#each { length: player.handCount }, index (index)}
                    <div class="back"><CardBack /></div>
                {/each}
            </div>
        {/key}
    {/if}
</div>

<style>
    .seat {
        --card-w: 40px;
        font-size: calc(1rem * var(--seat-scale, 1));
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 6px;
        color: #f5ecd2;
    }

    .plate {
        display: flex;
        align-items: center;
        gap: 7px;
        max-width: 270px;
        padding: 3px 5px 3px 13px;
        border-radius: 999px;
        font-size: 1.05em;
        font-weight: 700;
    }

    .name {
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
    }

    .active .plate {
        outline: 3px solid #f6cf5b;
        outline-offset: 2px;
    }

    .dealer,
    .points {
        display: grid;
        place-items: center;
        flex: none;
        width: 1.65em;
        height: 1.65em;
        border-radius: 50%;
        font-size: 0.8em;
        line-height: 1;
    }

    .dealer {
        background: rgb(0 0 0 / 0.28);
    }

    .points {
        background: #f6cf5b;
        color: #2a2116;
        font-size: 0.92em;
    }

    .facts {
        display: flex;
        gap: 14px;
        font-size: 0.95em;
    }

    .fact {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        white-space: nowrap;
    }

    .place {
        --card-w: 26px;
        box-sizing: border-box;
        display: block;
        width: var(--card-w);
        height: calc(var(--card-w) * 1.556);
        border-radius: 3px;
    }

    .place.empty {
        border: 2px dashed rgb(245 236 210 / 0.5);
    }

    .backs {
        display: flex;
    }

    .back + .back {
        margin-left: -26px;
    }
</style>
