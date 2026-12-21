import { tick } from 'svelte'
import { prefersReducedMotion } from 'svelte/motion'
import type { Attachment } from 'svelte/attachments'
import type { GameAction } from '@tabletop/common'
import type { AnimationContext } from '@tabletop/frontend-components'
import { sameBid, type Auction, type HydratedViraGameState } from '@tabletop/vira'
import { centerOf, register, scaleOf } from './cardPlaces.js'

type HighBid = NonNullable<Auction['high']>

const ACTION = {
    // The opening bid's pawn drops onto its cell.
    drop: 0.35,
    // A higher bid: the pawn slides from the old bid to the new one, lifting as it goes.
    slide: 0.5,
    lift: 1.18,
    // An equal bid held: the pawn hops on its cell as it changes colour.
    hop: 0.3
}
// Undo, state-only history and reduced motion: straight to the new cell, within 200ms.
const DIRECT = 0.2

const Pawn = 'pawn'

type PawnPresenter = {
    // Presence only: puts the pawn on `high` before the state swap.
    present(high: HighBid | undefined): void
}

// The pawn on the bid table marks the high bid. It drops onto the opening bid, slides to each
// higher one and hops when a bid is held. The pawn is drawn in its cell, so the new high bid is
// shown first and the pawn sent there from where it stood; GSAP owns the pawn element's transform,
// its centring sitting on the wrapper around it.
export class PawnAnimator {
    private elements = new Map<string, HTMLElement>()

    constructor(private presenter: PawnPresenter) {}

    pawn(): Attachment<HTMLElement> {
        return register(this.elements, Pawn)
    }

    async onGameStateChange({
        from,
        to,
        action,
        animationContext
    }: {
        from?: HydratedViraGameState
        to: HydratedViraGameState
        action?: GameAction
        animationContext: AnimationContext
    }) {
        const before = from?.auction.high
        const after = to.auction.high
        if (!from || after === undefined || from.dealNumber() !== to.dealNumber()) {
            return
        }
        if (before && sameBid(before.bid, after.bid) && before.playerId === after.playerId) {
            return
        }
        const direct = action === undefined || prefersReducedMotion.current
        const old = this.elements.get(Pawn)
        const was = old && before ? centerOf(old) : undefined
        this.presenter.present(after)
        await tick()
        const pawn = this.elements.get(Pawn)
        if (!pawn) {
            return
        }
        const timeline = animationContext.actionTimeline
        if (before === undefined) {
            timeline.fromTo(
                pawn,
                { y: -24, scale: 1.3, opacity: 0 },
                {
                    y: 0,
                    scale: 1,
                    opacity: 1,
                    duration: direct ? DIRECT : ACTION.drop,
                    ease: direct ? 'power1.out' : 'bounce.out',
                    clearProps: 'transform,opacity'
                },
                0
            )
            return
        }
        if (sameBid(before.bid, after.bid)) {
            if (!direct) {
                const half = ACTION.hop / 2
                timeline.to(pawn, { y: -10, duration: half, ease: 'power1.out' }, 0)
                timeline.to(
                    pawn,
                    { y: 0, duration: half, ease: 'power1.in', clearProps: 'transform' },
                    half
                )
            }
            return
        }
        if (!was) {
            return
        }
        const now = centerOf(pawn)
        const scale = scaleOf(pawn)
        const duration = direct ? DIRECT : ACTION.slide
        timeline.fromTo(
            pawn,
            { x: (was.x - now.x) / scale, y: (was.y - now.y) / scale },
            {
                x: 0,
                y: 0,
                duration,
                ease: 'power2.inOut',
                ...(direct ? { clearProps: 'transform' } : {})
            },
            0
        )
        if (!direct) {
            // The lift ends with the slide, so it is the one to hand the transform back.
            timeline.to(pawn, { scale: ACTION.lift, duration: duration / 2, ease: 'power1.out' }, 0)
            timeline.to(
                pawn,
                { scale: 1, duration: duration / 2, ease: 'power1.in', clearProps: 'transform' },
                duration / 2
            )
        }
    }
}
