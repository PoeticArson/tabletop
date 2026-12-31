// @vitest-environment node

import { describe, expect, it } from 'vitest'
import { readdirSync, readFileSync } from 'node:fs'
import type { GameAction } from '@tabletop/common'
import {
    CosmicEidexGameStateValidator,
    type CosmicEidexProjectedState
} from '@tabletop/cosmic-eidex'

const FOLDER = new URL('../../scenarios/', import.meta.url)

interface ScenarioFile {
    game: { id: string }
    state: CosmicEidexProjectedState
    actions: GameAction[]
}

const scenarios: [string, ScenarioFile][] = readdirSync(FOLDER)
    .filter((name) => name.endsWith('.json'))
    .map((name) => [name, JSON.parse(readFileSync(new URL(name, FOLDER), 'utf8'))])

describe('the scenarios the harness offers', () => {
    it.each(scenarios)(
        '%s is a saved game of its own, with every action that led to it',
        (name, { game, state, actions }) => {
            expect(CosmicEidexGameStateValidator.Check(state)).toBe(true)
            expect(game.id).toBe(`scenario-${name.replace(/\.json$/, '')}`)
            expect(state.gameId).toBe(game.id)
            expect(actions.every((action) => action.gameId === game.id)).toBe(true)
            expect(actions).toHaveLength(state.actionCount)
        }
    )
})
