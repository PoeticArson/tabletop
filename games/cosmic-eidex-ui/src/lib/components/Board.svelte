<script lang="ts">
    import { MediaQuery } from 'svelte/reactivity'
    import { getGameSession } from '$lib/model/sessionContext.svelte.js'
    import Card from './Card.svelte'
    import CardBack from './CardBack.svelte'
    import Hand from './Hand.svelte'
    import HandSummary from './HandSummary.svelte'
    import HandTerms from './HandTerms.svelte'
    import Seat from './Seat.svelte'
    import TrickArea from './TrickArea.svelte'
    import TurnedCard from './TurnedCard.svelte'
    import PackPicker from './PackPicker.svelte'

    let { room }: { room?: { width: number; height: number } } = $props()

    const gameSession = getGameSession()
    const seats = $derived(gameSession.seatsFromMe)
    // Phones get a narrower table, nearly the shape of the room under the action area, with the
    // hand in one row of larger, overlapping cards.
    const narrow = new MediaQuery('max-width: 640px')
    const PortraitWidth = 740
    const portraitHeight = $derived(
        room && room.width > 0 && room.height > 0
            ? Math.round(Math.min(Math.max((PortraitWidth * room.height) / room.width, 780), 1300))
            : 800
    )
    // The middle of the table grows into the room between the side seats and my hand.
    const centerScale = $derived(Math.min(Math.max((portraitHeight - 560) / 280, 1), 1.6))

    // Closing the summary hides it until the next hand ends.
    let closedAfterHand: number | undefined = $state()
    const handsPlayed = $derived(gameSession.handsFinished)
    const naming = $derived(gameSession.choosesFromPack)
    const summary = $derived(
        gameSession.showsHandSummary && !naming && closedAfterHand !== handsPlayed
            ? gameSession.lastHandResult
            : undefined
    )

    // A wheel over the summary scrolls it instead of zooming the table behind it; a pinch
    // (ctrl-wheel) still zooms.
    function keepWheel(event: WheelEvent) {
        if (!event.ctrlKey) {
            event.stopPropagation()
        }
    }
</script>

<div
    class="table"
    class:portrait={narrow.current}
    style:--table-h={narrow.current ? `${portraitHeight}px` : undefined}
    style:--center-scale={narrow.current ? centerScale : undefined}
    data-drop-zone
    {@attach gameSession.cardPlaces.board()}
>
    <div class="seat left"><Seat playerId={seats[1]} /></div>
    <div class="seat right"><Seat playerId={seats[2]} /></div>
    <div class="center">
        <TrickArea captionInside={narrow.current} />
        {#if gameSession.isOpening && !gameSession.shownTrick.won && !summary && !naming}
            <div class="turned"><TurnedCard short={narrow.current} /></div>
        {/if}
    </div>
    <div class="terms"><HandTerms /></div>
    {#if naming}<div class="pack-picker"><PackPicker /></div>{/if}
    <!-- Always mounted, so its wheel listener is added once (docs/phone-rendering.md). -->
    <div class="hand-summary" onwheel={keepWheel}>
        {#if summary}
            <HandSummary
                result={summary}
                hand={handsPlayed}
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
    <div class="me">
        <div data-drop-edge><Seat playerId={seats[0]} mine /></div>
        <Hand cardWidth={narrow.current ? 132 : 112} width={narrow.current ? 724 : 1000} />
    </div>
</div>

<style>
    /* The trick centers on the room above my seat, which starts at about 560px. */
    .table {
        --middle: 290px;
        --seat-scale: 1.15;
        position: relative;
        width: 1200px;
        height: 860px;
        border-radius: 28px;
        /* The edges darken in the gradient itself: a blurred inset shadow this size is slow to
           repaint on phones. */
        background: radial-gradient(
            ellipse at center,
            #35507f 0%,
            #243a63 62%,
            #1a2a4b 88%,
            #121d38 100%
        );
    }

    .table.portrait {
        --seat-scale: 1.4;
        width: 740px;
        height: var(--table-h);
    }

    .seat {
        position: absolute;
        top: 40px;
    }

    .left {
        left: 48px;
    }

    .right {
        right: 48px;
    }

    /* Below the zoom controls, which sit in the top right corner on phones. */
    .portrait .seat {
        top: 76px;
    }

    .portrait .left {
        left: 16px;
    }

    .portrait .right {
        right: 16px;
    }

    /* Above the hand, so a card played from it flies over the rest. */
    .center {
        position: absolute;
        z-index: 2;
        top: calc(var(--middle) - 140px);
        left: 50%;
        transform: translateX(-50%);
    }

    /* Scaled within the transform, after the centering: the separate `scale` property would apply
       after `transform` and scale the centering with it, pulling the trick to the left. */
    .portrait .center {
        top: 230px;
        transform: translateX(-50%) scale(var(--center-scale));
        transform-origin: top center;
    }

    .turned {
        position: absolute;
        inset: 0;
        display: grid;
        place-items: center;
    }

    .terms {
        position: absolute;
        top: 24px;
        left: 50%;
        width: 560px;
        transform: translateX(-50%);
    }

    /* Beside the zoom controls, above the seats. */
    .portrait .terms {
        top: 14px;
        left: 14px;
        width: 560px;
        transform: none;
    }

    .pack-picker {
        position: absolute;
        z-index: 5;
        top: 144px;
        left: 50%;
        transform: translateX(-50%);
    }

    /* Above my seat, however tall the table is. */
    .portrait .pack-picker {
        top: auto;
        bottom: 356px;
    }

    .hand-summary {
        position: absolute;
        top: 214px;
        --summary-width: 860px;
        --summary-scale: 1.35;
        --summary-height: 340px;
        left: 50%;
        transform: translateX(-50%);
        z-index: 5;
    }

    /* Below the side seats, so who has still to bury stays in view. */
    .portrait .hand-summary {
        top: 262px;
        --summary-width: 700px;
        --summary-scale: 1.45;
        --summary-height: calc(var(--table-h) - 590px);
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
