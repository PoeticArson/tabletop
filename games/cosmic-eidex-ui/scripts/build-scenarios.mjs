// Writes the games the dev harness offers under Scenarios, one file each in ../src/scenarios.
// Each is a game played to the end from a seed, saved with its whole Action History just before
// the moment it shows. The seeds are searched in order, so the same files come out every time.
// Build the logic package first: node scripts/build-scenarios.mjs
// The hand dealt again is too rare to find that way, so its last tricks are set up by hand.
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { ActionSource, GameEngine, PlayerStatus } from '@tabletop/common'
import { startingPositionFile } from '@tabletop/common/testing'
import {
    ActionType,
    cardPoints,
    Character,
    CosmicEidexRuntime,
    Definition,
    Direction,
    FinishLine,
    HandVerdict,
    JackpotCard,
    MachineState,
    modeTurnedBy,
    Pack,
    PlayDirection,
    PowerWindow,
    Suit
} from '@tabletop/cosmic-eidex'

const OUT = join(dirname(fileURLToPath(import.meta.url)), '..', 'src', 'scenarios')
const MostSeeds = 6000
const engine = new GameEngine(CosmicEidexRuntime)

function newGame(slug, characters = false) {
    return CosmicEidexRuntime.initializer.initializeGame(
        {
            id: `scenario-${slug}`,
            typeId: Definition.info.id,
            ownerId: 'p0',
            config: { characters },
            players: ['Ana', 'Bruno', 'Carmen'].map((name, index) => ({
                id: `p${index}`,
                name,
                isHuman: true,
                status: PlayerStatus.Joined
            }))
        },
        Definition
    )
}

// Every owner uses their power, but the Trader makes no offer and the Compass reverses nothing.
// `prediction` is the score the Predictor announces.
function usePower(state, playerId, prediction) {
    const hydrated = CosmicEidexRuntime.hydrator.hydrateState(structuredClone(state))
    const { hand } = state.players.find((player) => player.playerId === playerId)
    const pass = { type: ActionType.PassPower }
    const revealsInfo = true
    switch (hydrated.currentPower().character) {
        case Character.Trumphator:
            return { type: ActionType.ChangeTrumps, revealsInfo }
        case Character.Thief:
            return state.turnedCardHolderId === playerId
                ? pass
                : { type: ActionType.StealTurnedCard, revealsInfo, givenCardId: hand[0] }
        case Character.HotPotato:
            return { type: ActionType.DeclareHotPotato }
        case Character.SpeedTrap:
            return { type: ActionType.SetBustScore, bustScore: 80 }
        case Character.Jackpot:
            return { type: ActionType.DeclareJackpot, cardId: JackpotCard.Hearts }
        case Character.Wishbone: {
            const wished = Pack.cards.find((card) => !hand.includes(card.id))
            return { type: ActionType.WishForCard, revealsInfo, cardId: wished.id }
        }
        case Character.Laser:
            return { type: ActionType.FireLaser, revealsInfo }
        case Character.GraveRobber: {
            const victimId = hydrated.seats().find((id) => id !== playerId)
            const [cardId] = hydrated.buryableCards(playerId)
            return { type: ActionType.RobGrave, revealsInfo, victimId, cardId }
        }
        case Character.TeaParty: {
            const free = hydrated.player(playerId).freeCards()
            if (!state.power.receivedGifts) {
                const simultaneousGroupId = `tea-${hydrated.handNumber()}`
                return { type: ActionType.GiveCard, cardId: free[0], simultaneousGroupId }
            }
            const others = hydrated.seats().filter((id) => id !== playerId)
            const gifts = others.map((toId, index) => ({ toId, cardId: free[index] }))
            return { type: ActionType.ReturnCards, revealsInfo, gifts }
        }
        case Character.Predictor:
            return { type: ActionType.AnnounceScore, score: prediction }
        case Character.Revaluator: {
            const mine = [...hand, ...hydrated.player(playerId).buried]
            const other = Pack.cards.findLast((card) => !mine.includes(card.id))
            return { type: ActionType.RevalueCard, cardId: other.id, highest: true }
        }
        case Character.Guggitaler:
            return { type: ActionType.DeclareGuggitaler }
        case Character.Compass:
            return state.power.window === PowerWindow.Buried
                ? { type: ActionType.SetDirection, direction: PlayDirection.Counterclockwise }
                : pass
        case Character.BlackFriday:
            return { type: ActionType.DevalueSuit, suit: Suit.Hearts }
        default:
            return pass
    }
}

// Buries the card worth the most, and plays a legal card drawn from the seed.
function nextAction(state, gameId, index, seed, prediction) {
    const [playerId] = state.activePlayerIds
    const base = { id: `scenario-${index}`, gameId, playerId, source: ActionSource.User }
    if (state.machineState === MachineState.UsingPowers) {
        return { ...base, ...usePower(state, playerId, prediction) }
    }
    if (state.machineState === MachineState.Burying) {
        const mode = modeTurnedBy(state.turnedCard)
        const hydrated = CosmicEidexRuntime.hydrator.hydrateState(structuredClone(state))
        const simultaneousGroupId = `burying-${state.roundManager.series.length}`
        if (hydrated.mustChooseLead(playerId)) {
            const [lead] = hydrated.leadableCards(playerId)
            return { ...base, type: ActionType.ChooseLead, cardId: lead, simultaneousGroupId }
        }
        const buryable = hydrated.buryableCards(playerId)
        const [cardId] = buryable.toSorted((a, b) => cardPoints(b, mode) - cardPoints(a, mode))
        return { ...base, type: ActionType.BuryCard, cardId, simultaneousGroupId }
    }
    const legal = CosmicEidexRuntime.hydrator
        .hydrateState(structuredClone(state))
        .legalPlays(playerId)
    const cardId = legal[((seed + 1) * 7919 + index * 104729) % legal.length]
    return { ...base, type: ActionType.PlayCard, cardId }
}

// The score announced unless a scenario needs one that comes true.
const Prediction = 52

/** The game from `seed` up to the user action that `stopsBefore`, or undefined without one. */
function play(slug, seed, { characters, needs, stopsBefore }, prediction = Prediction) {
    const masterSeed = seed.toString(16).padStart(32, '0')
    const { startedGame, initialState } = engine.startGame(newGame(slug, characters), {
        masterSeed
    })
    const cast = initialState.players.map((player) => player.character)
    if (needs.some((character) => !cast.includes(character))) {
        return undefined
    }
    let state = initialState
    const actions = []
    while (state.machineState !== MachineState.EndOfGame) {
        const { updatedState, processedActions } = engine.executeCanonicalAction({
            game: startedGame,
            state,
            action: nextAction(state, startedGame.id, actions.length, seed, prediction)
        })
        if (stopsBefore(processedActions, state)) {
            return { game: startedGame, state, actions }
        }
        state = updatedState
        actions.push(...processedActions)
    }
    return undefined
}

const endOf = (actions) => actions.find((action) => action.type === ActionType.EndHand)?.metadata
const handEnds = (matches) => (actions) => {
    const result = endOf(actions)
    return result !== undefined && matches(result)
}
const verdict = (wanted) =>
    handEnds((result) => result.verdict === wanted && result.finishLine === undefined)
const finishLine = (wanted) => handEnds((result) => result.finishLine === wanted)
const burying = (direction) => (_, state) =>
    state.machineState === MachineState.Burying &&
    state.roundManager.series.length > 1 &&
    modeTurnedBy(state.turnedCard) === direction

const decides =
    (character, matches = () => true) =>
    (_, state) =>
        state.power?.waiting[0] === character && matches(state)
const dealt = (state) =>
    state.players.find((player) => player.playerId === state.dealerId).character

const deciding = (character, matches) => ({
    needs: [character],
    stopsBefore: decides(character, matches)
})
const ending = (character, matches) => ({ needs: [character], stopsBefore: handEnds(matches) })
const leaderPlays = (state, character) =>
    state.players.find(
        (player) =>
            player.playerId ===
            CosmicEidexRuntime.hydrator.hydrateState(structuredClone(state)).forehandId()
    ).character === character

// Positions in games with Cosmic Characters, each with the characters it takes.
const CharacterScenarios = {
    'trader-decides': deciding(Character.Trader),
    'trader-between-tricks': deciding(Character.Trader, (state) => state.tricks.length === 4),
    'trumphator-decides': deciding(
        Character.Trumphator,
        (state) => dealt(state) !== Character.Trumphator
    ),
    'trumphator-who-dealt-decides': deciding(
        Character.Trumphator,
        (state) => dealt(state) === Character.Trumphator
    ),
    'thief-decides': deciding(Character.Thief, (state) => dealt(state) !== Character.Thief),
    'thief-who-dealt-decides': deciding(
        Character.Thief,
        (state) =>
            dealt(state) === Character.Thief &&
            CosmicEidexRuntime.hydrator
                .hydrateState(structuredClone(state))
                .mayGiveUpTurnedCard(state.dealerId)
    ),
    'tea-party-gets-cards': deciding(Character.TeaParty, (state) => !state.power.receivedGifts),
    'tea-party-gives-cards': deciding(Character.TeaParty, (state) => state.power.receivedGifts),
    'hot-potato-decides': deciding(Character.HotPotato),
    'hot-potato-taken-next': ending(
        Character.HotPotato,
        (result) => result.verdict === HandVerdict.HotPotato && result.endedEarly
    ),
    'predictor-decides': deciding(Character.Predictor),
    'prediction-met-next': {
        ...ending(
            Character.Predictor,
            (result) => result.verdict === HandVerdict.Predicted && result.finishLine === undefined
        ),
        foretells: true
    },
    'laser-decides': deciding(Character.Laser, (state) => !leaderPlays(state, Character.Laser)),
    'speed-trap-decides': deciding(Character.SpeedTrap),
    'speed-trap-bust-next': ending(
        Character.SpeedTrap,
        (result) =>
            result.verdict === HandVerdict.Bust && result.bustScore === 80 && !result.guggitaler
    ),
    'lead-for-the-seer': {
        needs: [Character.Seer],
        stopsBefore: (actions) => actions[0]?.type === ActionType.ChooseLead
    },
    'seer-buries': {
        needs: [Character.Seer],
        stopsBefore: (_, state) =>
            state.machineState === MachineState.Burying &&
            state.seerLooked &&
            !state.laserFired &&
            !leaderPlays(state, Character.Seer)
    },
    'revaluator-decides': deciding(Character.Revaluator),
    'grave-robber-decides': deciding(Character.GraveRobber),
    'guggitaler-decides': deciding(Character.Guggitaler),
    'guggitaler-hand-ends-next': ending(Character.Guggitaler, (result) => result.guggitaler),
    'jackpot-decides': deciding(Character.Jackpot),
    'jackpot-won-next': {
        needs: [Character.Jackpot],
        stopsBefore: (_, state) =>
            state.machineState === MachineState.Playing &&
            state.jackpot?.winnerId === undefined &&
            state.tricks.filter((trick) => trick.toJackpot).length >= 2 &&
            state.trick?.plays.length === 2 &&
            state.trick.plays.some((play) => play.cardId === state.jackpot?.cardId)
    },
    'jackpot-hand-ends-next': ending(
        Character.Jackpot,
        (result) => result.jackpot?.cards.length > 0
    ),
    'compass-decides': deciding(
        Character.Compass,
        (state) => state.power.window === PowerWindow.Buried
    ),
    'compass-between-tricks': deciding(
        Character.Compass,
        (state) => state.power.window === PowerWindow.BetweenTricks && state.tricks.length === 3
    ),
    'black-friday-decides': deciding(Character.BlackFriday),
    'black-friday-hand-ends-next': ending(
        Character.BlackFriday,
        (result) => result.devalued !== undefined && !result.guggitaler
    ),
    'wishbone-decides': deciding(Character.Wishbone)
}

const Scenarios = {
    'bury-top-down': burying(Direction.TopDown),
    'bury-bottom-up': burying(Direction.BottomUp),
    'mid-hand': (_, state) =>
        state.roundManager.series.length === 4 &&
        state.tricks.length === 5 &&
        state.trick?.plays.length === 1,
    'high-and-low-next': verdict(HandVerdict.HighAndLow),
    'bust-next': verdict(HandVerdict.Bust),
    'level-scores-next': verdict(HandVerdict.LevelScores),
    'match-next': verdict(HandVerdict.Match),
    'falls-back-next': finishLine(FinishLine.FallsBack),
    'chaos-next': finishLine(FinishLine.Chaos),
    'game-won-next': (actions) =>
        actions.some((action) => action.type === ActionType.EndHand) &&
        endOf(actions).players.some((player) => player.after >= 7) &&
        endOf(actions).finishLine === undefined
}

// The last card of a hand that takes one player bust while the other two, both at 6, are level.
// The seats are in order from the dealer's left.
const ReplaySeats = [
    {
        victoryPoints: 2,
        buried: 'stars-J',
        plays: ['stars-9', 'stars-A', 'ravens-A', 'hearts-K', 'lizards-A', 'hearts-J']
    },
    {
        victoryPoints: 6,
        buried: 'lizards-K',
        plays: ['stars-10', 'stars-8', 'ravens-10', 'hearts-10', 'lizards-10', 'stars-6']
    },
    {
        victoryPoints: 6,
        buried: 'hearts-A',
        plays: ['stars-K', 'stars-7', 'ravens-6', 'hearts-6', 'lizards-6', 'hearts-7']
    }
]

function writePlayAgain() {
    const { startedGame: game, initialState } = engine.startGame(newGame('play-again-next'), {
        masterSeed: '0'.repeat(32)
    })
    let state = structuredClone(initialState)
    const order = CosmicEidexRuntime.hydrator.hydrateState(structuredClone(state)).seats()
    state.turnedCard = 'stars-7'
    for (const player of state.players) {
        const { victoryPoints, buried, plays } = ReplaySeats[order.indexOf(player.playerId)]
        Object.assign(player, { victoryPoints, hand: [...plays, buried], handCount: 7 })
    }
    let count = 0
    const act = (playerId, action) => {
        const base = { id: `setup-${count++}`, gameId: game.id, source: ActionSource.User }
        state = engine.executeCanonicalAction({
            game,
            state,
            action: { ...base, playerId, ...action }
        }).updatedState
    }
    for (const [index, playerId] of order.entries()) {
        const cardId = ReplaySeats[index].buried
        const simultaneousGroupId = 'burying-1'
        act(playerId, { type: ActionType.BuryCard, cardId, simultaneousGroupId })
    }
    const plays = ReplaySeats.flatMap((seat) => seat.plays).length
    for (let played = 0; played < plays - 1; played++) {
        const [playerId] = state.activePlayerIds
        const cardId = ReplaySeats[order.indexOf(playerId)].plays[state.tricks.length]
        act(playerId, { type: ActionType.PlayCard, cardId })
    }
    const file = startingPositionFile({
        slug: 'play-again-next',
        name: 'Play again next',
        game,
        state
    })
    writeFileSync(join(OUT, file.fileName), file.contents)
    console.log('play-again-next: set up by hand')
}

mkdirSync(OUT, { recursive: true })
const Searches = {
    ...Object.fromEntries(
        Object.entries(Scenarios).map(([slug, stopsBefore]) => [
            slug,
            { characters: false, needs: [], stopsBefore }
        ])
    ),
    ...Object.fromEntries(
        Object.entries(CharacterScenarios).map(([slug, search]) => [
            slug,
            { characters: true, ...search }
        ])
    )
}

// The announced score changes no card played, so a first run tells which score comes true.
function foretell(slug, seed, search) {
    let scored
    play(slug, seed, {
        ...search,
        stopsBefore: handEnds((result) => {
            scored = result.prediction?.scored
            return true
        })
    })
    return scored
}

const wanted = process.argv.length > 2 ? process.argv.slice(2) : Object.keys(Searches)
for (const slug of wanted.filter((name) => name in Searches)) {
    let scenario
    let seed = 0
    while (scenario === undefined && seed < MostSeeds) {
        const search = Searches[slug]
        const score = search.foretells ? foretell(slug, seed, search) : undefined
        scenario = play(slug, seed++, search, score)
    }
    if (scenario === undefined) {
        console.error(`${slug}: no game found in ${MostSeeds} seeds`)
        process.exitCode = 1
        continue
    }
    writeFileSync(join(OUT, `${slug}.json`), JSON.stringify(scenario))
    console.log(`${slug}: seed ${seed - 1}, ${scenario.actions.length} actions`)
}
if (wanted.includes('play-again-next') || process.argv.length === 2) {
    writePlayAgain()
}
