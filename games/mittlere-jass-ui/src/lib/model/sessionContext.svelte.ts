import { createGameSessionContext } from '@tabletop/frontend-components'
import { MittlereJassGameSession } from './session.svelte.js'

const [getContext, setContext] = createGameSessionContext<MittlereJassGameSession>()

export function setGameSession(session: MittlereJassGameSession) {
    setContext(session)
}

export function getGameSession(): MittlereJassGameSession {
    return getContext()
}
