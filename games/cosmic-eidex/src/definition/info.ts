import { GameVisibility, TitleTag, type GameInfo } from '@tabletop/common'
import { CosmicEidexConfigurator } from './config.js'
import { CosmicEidexPreferenceDefinition } from './preferences.js'
import { GAME_VERSION } from './version.js'

export const PlayerCount = 3

export const CosmicEidexInfo: GameInfo = {
    id: 'cosmic-eidex',
    metadata: {
        name: 'Cosmic Eidex',
        designer: 'Urs Hostettler · Art by Res Brandenberger',
        publisher: { name: 'Fata Morgana', url: 'https://www.fatamorgana.ch/' },
        description:
            'A trick-taking game for three from the Swiss Jass family, brought to the Emmental by visitors from another planet. Bury a card, then play eleven tricks: the highest and the lowest score a victory point each, the player in the middle gets nothing, and anyone who reaches 100 goes bust. First to seven wins. Each player may also draw a Cosmic Character, whose power bends the rules.',
        year: '1998',
        minPlayers: PlayerCount,
        maxPlayers: PlayerCount,
        defaultPlayerCount: PlayerCount,
        version: GAME_VERSION,
        hasScores: true,
        tags: [TitleTag.Card],
        beta: true,
        visibility: GameVisibility.Beta
    },
    configurator: new CosmicEidexConfigurator(),
    preferences: CosmicEidexPreferenceDefinition
}
