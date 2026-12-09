import { TitleTag, GameVisibility, type GameInfo } from '@tabletop/common'
import { MittlereJassPreferenceDefinition } from './preferences.js'
import { GAME_VERSION } from './version.js'

export const PlayerCount = 3
export const HandsPerGame = 12

export const MittlereJassInfo: GameInfo = {
    id: 'mittlere-jass',
    metadata: {
        name: 'Mittlere Jass',
        designer: 'Traditional',
        description:
            'A Swiss trick-taking game for three, each for themselves. There is no bidding: the first player who cannot follow suit decides trumps. Avoid the middle score, and avoid taking no tricks or 100 points, to collect sticks rather than potatoes.',
        year: 'Traditional',
        minPlayers: PlayerCount,
        maxPlayers: PlayerCount,
        defaultPlayerCount: PlayerCount,
        version: GAME_VERSION,
        hasScores: true,
        tags: [TitleTag.Card],
        beta: true,
        visibility: GameVisibility.Beta
    },
    preferences: MittlereJassPreferenceDefinition
}
