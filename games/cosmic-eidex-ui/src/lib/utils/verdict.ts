import { FinishLine, HandVerdict, type HandResult } from '@tabletop/cosmic-eidex'

export type NameOf = (playerId: string) => string

function listed(names: readonly string[]): string {
    return names.join(' and ')
}

// Why the hand paid as it did, in a sentence or two.
export function verdictText(result: HandResult, name: NameOf): string {
    return [
        handText(result, name),
        result.endedEarly ? 'Nothing could change that, so the hand ended there.' : undefined,
        predictionText(result, name),
        finishLineText(result, name)
    ]
        .filter((sentence) => sentence !== undefined)
        .join(' ')
}

// What became of an announced score that did not pay.
function predictionText({ verdict, prediction }: HandResult, name: NameOf): string | undefined {
    if (prediction === undefined || verdict === HandVerdict.Predicted) {
        return undefined
    }
    const who = name(prediction.playerId)
    return prediction.announced === prediction.scored
        ? verdict === HandVerdict.Match
            ? undefined
            : `${who} scored the ${prediction.announced} announced, but won no trick.`
        : `${who} announced ${prediction.announced} and scored ${prediction.scored}.`
}

function handText(
    { verdict, players, bustScore, hotPotatoTakerId, prediction, guggitaler }: HandResult,
    name: NameOf
): string {
    const ranked = players.toSorted((a, b) => b.points - a.points)
    const [highest, middle, lowest] = ranked.map((player) => name(player.playerId))
    switch (verdict) {
        case HandVerdict.Match: {
            const matched = players.find((player) => player.tricks > 0)
            return `Match! ${matched ? name(matched.playerId) : ''} won every trick.`
        }
        case HandVerdict.Predicted:
            return `${name(prediction?.playerId ?? '')} scored exactly the ${prediction?.announced} announced.`
        case HandVerdict.HotPotato:
            return `${name(hotPotatoTakerId ?? '')} took the Hot Potato and lost the hand.`
        case HandVerdict.Bust:
            if (guggitaler) {
                return `${highest} went bust with all ${ranked[0]?.points} Guggitaler points.`
            }
            return bustScore === undefined
                ? `${highest} went bust with ${ranked[0]?.points}.`
                : `${highest} went bust with ${ranked[0]?.points}: the limit was ${bustScore}.`
        case HandVerdict.LevelScores: {
            const lowTie = ranked[1]?.points === ranked[2]?.points
            return lowTie
                ? `${middle} and ${lowest} were level, so ${highest} scored alone.`
                : `${highest} and ${middle} were level, so ${lowest} scored alone.`
        }
        case HandVerdict.HighAndLow:
            return `${highest} had the most and ${lowest} the fewest.`
    }
}

function finishLineText({ finishLine, players }: HandResult, name: NameOf): string | undefined {
    switch (finishLine) {
        case FinishLine.FallsBack: {
            const fell = players.filter((player) => player.after < player.before)
            return `Two players cannot reach 7 together, so ${listed(fell.map((player) => name(player.playerId)))} fell back to 5.`
        }
        case FinishLine.PlayAgain:
            return 'Two players cannot reach 7 together and they were level, so the hand is dealt again.'
        case FinishLine.Chaos: {
            const winner = players.find((player) => player.after > player.before)
            return `All three stood at 6, so Chaos gave both points to ${winner ? name(winner.playerId) : ''}.`
        }
        case undefined:
            return undefined
    }
}

// "Ana 1, Bruno 1", or "nobody".
export function awardText({ players }: HandResult, name: NameOf): string {
    const changed = players.filter((player) => player.after !== player.before)
    return changed.length === 0
        ? 'nobody'
        : changed
              .map((player) => `${name(player.playerId)} ${signed(player.after - player.before)}`)
              .join(', ')
}

export function signed(change: number): string {
    return change > 0 ? `+${change}` : change < 0 ? `−${-change}` : '0'
}
