import { PlayDirection } from '@tabletop/cosmic-eidex'

export function directionName(direction: PlayDirection): string {
    return direction === PlayDirection.Clockwise ? 'Clockwise' : 'Counterclockwise'
}

export function directionSign(direction: PlayDirection): string {
    return direction === PlayDirection.Clockwise ? '↻' : '↺'
}

export function reversed(direction: PlayDirection): PlayDirection {
    return direction === PlayDirection.Clockwise
        ? PlayDirection.Counterclockwise
        : PlayDirection.Clockwise
}
