import * as Type from 'typebox'
import { HandPoints, Suit } from './cards.js'

// Each Cosmic Character is one card of the pack, whose id is its value here. The enum runs in the
// order the rules give their powers: higher ranks first, then Lizards, Ravens, Hearts, Stars.
export enum Character {
    Trader = 'lizards-A',
    Trumphator = 'stars-A',
    Thief = 'ravens-K',
    TeaParty = 'hearts-Q',
    HotPotato = 'ravens-J',
    Predictor = 'lizards-10',
    Laser = 'lizards-9',
    SpeedTrap = 'ravens-9',
    Seer = 'stars-9',
    Revaluator = 'lizards-8',
    GraveRobber = 'ravens-7',
    Guggitaler = 'hearts-7',
    Jackpot = 'stars-7',
    Compass = 'lizards-6',
    BlackFriday = 'ravens-6',
    Wishbone = 'hearts-6'
}

export const CharacterSchema = Type.Enum(Character)

export const Characters: readonly Character[] = Object.values(Character)

// The moments at which powers are offered to their owners.
export enum PowerWindow {
    // After the deal, before anyone buries a card.
    Dealt = 'dealt',
    // Once those are settled, as the burying starts.
    Burying = 'burying',
    // After everyone has buried, before the first trick.
    Buried = 'buried',
    BetweenTricks = 'betweenTricks'
}

// The powers of each window, first to act first: in the order of the characters, but that robbing a
// grave is still a part of burying and the Trader may trade at any time before the first card, so
// she is offered it again once the others have acted. The Seer has nothing to decide.
const Windows: Readonly<Record<PowerWindow, readonly Character[]>> = {
    [PowerWindow.Dealt]: [
        Character.Trader,
        Character.Trumphator,
        Character.Thief,
        Character.HotPotato,
        Character.SpeedTrap,
        Character.Jackpot,
        Character.Wishbone,
        Character.Trader
    ],
    [PowerWindow.Burying]: [Character.Laser],
    [PowerWindow.Buried]: [
        Character.GraveRobber,
        Character.Trader,
        Character.TeaParty,
        Character.Predictor,
        Character.Revaluator,
        Character.Guggitaler,
        Character.Compass,
        Character.BlackFriday,
        Character.Trader
    ],
    [PowerWindow.BetweenTricks]: [Character.Trader, Character.Compass]
}

export function powersIn(window: PowerWindow, inPlay: readonly Character[]): Character[] {
    return Windows[window].filter((character) => inPlay.includes(character))
}

export const HotPotatoCard = 'ravens-J'

// The cards that can win a jackpot.
export enum JackpotCard {
    Hearts = 'hearts-7',
    Stars = 'stars-7'
}
export const JackpotCardSchema = Type.Enum(JackpotCard)

export const LowestBustScore = 80
export const HighestBustScore = 120
export const BustScoreSchema = Type.Integer({
    minimum: LowestBustScore,
    maximum: HighestBustScore
})

export const ScoreSchema = Type.Integer({ minimum: 0, maximum: HandPoints })

// The suits Black Friday can devalue.
export const DevaluedSuitSchema = Type.Enum([Suit.Lizards, Suit.Hearts, Suit.Stars])
export type DevaluedSuit = Type.Static<typeof DevaluedSuitSchema>
export const DevaluedSuits: readonly DevaluedSuit[] = [Suit.Lizards, Suit.Hearts, Suit.Stars]

export enum PlayDirection {
    Clockwise = 'clockwise',
    Counterclockwise = 'counterclockwise'
}
export const PlayDirectionSchema = Type.Enum(PlayDirection)

export const MostReversals = 2
