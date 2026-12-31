import { Character } from '@tabletop/cosmic-eidex'

type CharacterText = { readonly name: string; readonly power: string }

export const CharacterTexts: Readonly<Record<Character, CharacterText>> = {
    [Character.Trader]: {
        name: 'Trader',
        power: 'Once before the first card, and once after every trick, may offer to swap whole hands with another player, who may refuse.'
    },
    [Character.Trumphator]: {
        name: 'Trumphator',
        power: 'After the deal, may turn the second card from the bottom to decide trumps instead. If that changes nothing, the third is turned as well.'
    },
    [Character.Thief]: {
        name: 'Thief',
        power: 'After the deal, may take the card that decides trumps and give its holder any card for it. A Thief who holds it may have the 6 of trumps take it instead (without trumps, the 6 for an Ace or the Ace for a 6).'
    },
    [Character.TeaParty]: {
        name: 'Tea Party',
        power: 'After burying, gets a card from each of the others, looks at both, and gives each of them a card back.'
    },
    [Character.HotPotato]: {
        name: 'Hot Potato',
        power: 'Before burying, may declare that whoever takes the Jack of Ravens loses the hand. Only winning every trick beats it. Not with Ravens trumps, nor with two players at 6.'
    },
    [Character.Predictor]: {
        name: 'Predictor',
        power: 'Before the first trick, announces a score. Winning a trick and scoring exactly that pays both victory points.'
    },
    [Character.Laser]: {
        name: 'Laser',
        power: 'May draw the card each of the others buries, at random, and the first card led if another player leads it. Not the Seer’s buried card.'
    },
    [Character.SpeedTrap]: {
        name: 'Speed Trap',
        power: 'Before burying, sets the score at which a player goes bust, from 80 to 120.'
    },
    [Character.Seer]: {
        name: 'Seer',
        power: 'Buries last, after looking at the cards the others buried and at the card another player will lead first.'
    },
    [Character.Revaluator]: {
        name: 'Revaluator',
        power: 'After burying, may make any card but their own the highest or the lowest of its suit for the hand. Its points stay.'
    },
    [Character.GraveRobber]: {
        name: 'Grave Robber',
        power: 'Once everyone has buried, may bury a card for another player and pick up the one that player had buried.'
    },
    [Character.Guggitaler]: {
        name: 'Guggitaler',
        power: 'After burying, may have every Heart score 1 and the King of Stars 4, and nothing else. Whoever scores all 13 goes bust. The King of Stars may never be buried in this game.'
    },
    [Character.Jackpot]: {
        name: 'Jackpot',
        power: 'Before burying, may name the 7 of Hearts or the 7 of Stars. This player’s buried card and all tricks of only Ravens and Lizards go to a jackpot, until someone takes that 7 and the jackpot with it.'
    },
    [Character.Compass]: {
        name: 'Compass',
        power: 'Decides before the first trick which way the play goes, and may reverse it twice between tricks.'
    },
    [Character.BlackFriday]: {
        name: 'Black Friday',
        power: 'After burying, may move the points of Lizards, Hearts or Stars to the Ravens of the same rank. The cards stay as strong.'
    },
    [Character.Wishbone]: {
        name: 'Wishbone',
        power: 'Before burying, may name a card and get it from its holder, who draws one of the Wishbone’s cards at random.'
    }
}

export function characterName(character: Character): string {
    return CharacterTexts[character].name
}
