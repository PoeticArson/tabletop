<script lang="ts">
    import { MachineState } from '@tabletop/vira'
    import { MediaQuery } from 'svelte/reactivity'
    import { getGameSession } from '$lib/model/sessionContext.svelte.js'
    import { cardsOnTable } from '$lib/utils/trickMotion.js'
    import BidTable from './BidTable.svelte'
    import CardBack from './CardBack.svelte'
    import Card from './Card.svelte'
    import Hand from './Hand.svelte'
    import MyDiscards from './MyDiscards.svelte'
    import HandSummary from './HandSummary.svelte'
    import Seat from './Seat.svelte'
    import TableCentre from './TableCentre.svelte'
    import TrickArea from './TrickArea.svelte'
    import TurnedCards from './TurnedCards.svelte'

    let { room }: { room?: { width: number; height: number } } = $props()

    const gameSession = getGameSession()
    const seats = $derived(gameSession.seatsFromMe)
    // Phones get a narrower table, nearly the shape of the room under the action area, with the
    // hand in one row of larger, overlapping cards.
    const narrow = new MediaQuery('max-width: 640px')
    const PortraitWidth = 740
    const portraitHeight = $derived(
        room && room.width > 0 && room.height > 0
            ? Math.round(Math.min(Math.max((PortraitWidth * room.height) / room.width, 900), 1400))
            : 960
    )
    // The trick grows into the room between the table's centre and my hand, up to 1.5 times,
    // keeping 300px below it for my hand.
    const trickScale = $derived(Math.min(Math.max((portraitHeight - 656) / 280, 1), 1.5))

    // On phones the bid table lies over the strip, whose Preference its column signs repeat, and
    // grows to be tapped, up to 1.2 times, in the room down to my hand: a bid is chosen with the
    // hand in view. On a short phone it rises over the seats, down from the zoom controls, rather
    // than shrink below full size.
    let bidsHeight = $state(0)
    let meHeight = $state(0)
    const bidsBottom = $derived(portraitHeight - meHeight - 14 - 12)
    const bidsTop = $derived(
        bidsHeight > 0 ? Math.min(Math.max(bidsBottom - bidsHeight, 76), 226) : 226
    )
    const bidsScale = $derived(
        bidsHeight > 0 && meHeight > 0 ? Math.min((bidsBottom - bidsTop) / bidsHeight, 1.2) : 1
    )

    // The bid table lies in the middle of the table for the auction, and for the upgrade after it;
    // the last hand's trick still showing keeps the trick area there until it has gone.
    const showsBidTable = $derived(
        (gameSession.machineState === MachineState.Bidding ||
            gameSession.machineState === MachineState.Upgrading) &&
            cardsOnTable(gameSession.shownTrick).length === 0
    )

    // Closing the summary hides it until the next hand ends.
    let closedAfterHand: number | undefined = $state()
    const handsPlayed = $derived(gameSession.gameState.ledger.length)

    // A wheel over the summary scrolls it while it has further to scroll that way; otherwise, and
    // for a pinch (ctrl-wheel), the wheel zooms the table as it does anywhere else (playtest: a
    // summary that fits caught the wheel and nothing happened).
    function keepWheel(event: WheelEvent) {
        if (event.ctrlKey || !(event.target instanceof Element)) {
            return
        }
        const zone = event.currentTarget as HTMLElement
        for (
            let node: Element | null = event.target;
            node && node !== zone;
            node = node.parentElement
        ) {
            if (canScroll(node, event.deltaY)) {
                event.stopPropagation()
                return
            }
        }
    }

    function canScroll(element: Element, deltaY: number): boolean {
        const overflow = getComputedStyle(element).overflowY
        if (overflow !== 'auto' && overflow !== 'scroll') {
            return false
        }
        return deltaY < 0
            ? element.scrollTop > 0
            : element.scrollTop + element.clientHeight < element.scrollHeight - 1
    }
</script>

<div
    class="table"
    class:portrait={narrow.current}
    style:--table-h={narrow.current ? `${portraitHeight}px` : undefined}
    style:--trick-scale={narrow.current ? trickScale : undefined}
    style:--bids-scale={narrow.current ? bidsScale : undefined}
    style:--bids-top={narrow.current ? `${bidsTop}px` : undefined}
    data-drop-zone
    {@attach gameSession.cardPlaces.board()}
>
    <div class="seat left">
        <Seat playerId={seats[1]} />
    </div>
    <div class="seat right">
        <Seat playerId={seats[2]} />
    </div>
    <div class="strip"><TableCentre /></div>
    {#if showsBidTable}
        <div class="bids" bind:offsetHeight={bidsHeight}>
            <BidTable stacked={narrow.current} />
        </div>
    {:else if gameSession.shownTurned.length > 0}
        <div class="center"><TurnedCards /></div>
    {:else}
        <div class="center"><TrickArea captionInside={narrow.current} /></div>
    {/if}
    <!-- Always mounted, so its wheel listener is added once (docs/phone-rendering.md). -->
    <div class="hand-summary" onwheel={keepWheel}>
        {#if gameSession.showsHandSummary && gameSession.lastHandResult && closedAfterHand !== handsPlayed}
            <HandSummary
                result={gameSession.lastHandResult}
                onclose={() => (closedAfterHand = handsPlayed)}
            />
        {/if}
    </div>
    {#if gameSession.flyingCards.length > 0}
        <div class="flights" aria-hidden="true">
            {#each gameSession.flyingCards as card (card.key)}
                <div
                    class="flying"
                    style:left="{card.left}px"
                    style:top="{card.top}px"
                    style:--card-w="{card.width}px"
                    {@attach gameSession.cardFlights.attach(card.key)}
                >
                    {#if card.cardId}
                        <Card cardId={card.cardId} />
                    {:else}
                        {#each { length: card.count ?? 1 }, index (index)}
                            <div class="packet-back" style:--i={index}><CardBack /></div>
                        {/each}
                    {/if}
                </div>
            {/each}
        </div>
    {/if}
    <div class="me" bind:offsetHeight={meHeight}>
        <div class="my-discards" {@attach gameSession.cardPlaces.myDiscards()}><MyDiscards /></div>
        <div data-drop-edge><Seat playerId={seats[0]} showBacks={false} /></div>
        <Hand cardWidth={narrow.current ? 132 : 112} width={narrow.current ? 724 : 1000} />
    </div>
</div>

<style>
    .table {
        position: relative;
        width: 1200px;
        height: 880px;
        border-radius: 28px;
        /* The edges darken in the gradient itself: a blurred inset shadow this size is slow to
           repaint on phones. */
        background: radial-gradient(
            ellipse at center,
            #2b5878 0%,
            #1f4563 58%,
            #163349 86%,
            #0e2333 100%
        );
    }

    .table.portrait {
        width: 740px;
        height: var(--table-h);
    }

    .seat {
        position: absolute;
        top: 28px;
    }

    .left {
        left: 40px;
    }

    .right {
        right: 40px;
    }

    /* Below the zoom controls, which sit in the top right corner on phones. */
    .portrait .seat {
        top: 76px;
    }

    .portrait .left {
        left: 12px;
    }

    .portrait .right {
        right: 12px;
    }

    .strip {
        position: absolute;
        top: 24px;
        left: 50%;
        width: 500px;
        transform: translateX(-50%);
    }

    /* On phones the strip goes below the seats, across the table. */
    .portrait .strip {
        top: 226px;
        width: 700px;
    }

    .bids {
        position: absolute;
        z-index: 1;
        top: 176px;
        left: 50%;
        transform: translateX(-50%);
    }

    /* Stacked in two rows on phones, and scaled within the transform, as the trick is below. */
    .portrait .bids {
        top: var(--bids-top);
        transform: translateX(-50%) scale(var(--bids-scale));
        transform-origin: top center;
    }

    /* Above the hand, so a card played from it flies over the rest. Below the strip, stakes and
       trick count included (playtest: at 190px the top card of a trick covered them). */
    .center {
        position: absolute;
        z-index: 2;
        top: 236px;
        left: 50%;
        transform: translateX(-50%);
    }

    /* Scaled within the transform, after the centring: the separate `scale` property would apply
       after `transform` and scale the centring with it, pulling the trick to the left. */
    .portrait .center {
        top: 356px;
        transform: translateX(-50%) scale(var(--trick-scale));
        transform-origin: top center;
    }

    .hand-summary {
        position: absolute;
        top: 16px;
        --summary-height: 560px;
        left: 50%;
        transform: translateX(-50%);
        z-index: 5;
    }

    /* On phones the summary covers the seats instead of the hand, a little larger to stay readable,
       and below the zoom controls in the top right corner, which would cover its ×. */
    .portrait .hand-summary {
        top: 96px;
        --summary-width: 620px;
        --summary-scale: 1.15;
        --summary-height: calc(var(--table-h) - 440px);
    }

    /* Over the seats and hand, under the hand summary. */
    .flights {
        position: absolute;
        inset: 0;
        z-index: 4;
        pointer-events: none;
    }

    .flying {
        position: absolute;
        display: flex;
        justify-content: center;
        width: var(--card-w);
    }

    /* A packet: backs fanned a little from the first. */
    .packet-back + .packet-back {
        position: absolute;
        top: calc(var(--i) * -2px);
        left: calc(var(--i) * 3px);
    }

    /* Just above my hand, at its right. */
    .my-discards {
        position: absolute;
        right: 48px;
        bottom: calc(100% + 8px);
    }

    .portrait .my-discards {
        --discard-w: 64px;
        right: 16px;
    }

    .me {
        position: absolute;
        bottom: 14px;
        left: 0;
        right: 0;
        display: flex;
        flex-direction: column;
        align-items: center;
    }
</style>
