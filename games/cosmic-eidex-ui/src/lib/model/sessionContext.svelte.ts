import { createGameSessionContext } from '@tabletop/frontend-components'
import { CosmicEidexGameSession } from './session.svelte.js'

const [getContext, setContext] = createGameSessionContext<CosmicEidexGameSession>()

export function setGameSession(session: CosmicEidexGameSession) {
    setContext(session)
}

export function getGameSession(): CosmicEidexGameSession {
    return getContext()
}
