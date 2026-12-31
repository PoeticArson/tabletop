// Cuts the scanned sheets of each suit into card faces, and the suit signs out of the faces.
//
//   node scripts/slice-cards.mjs <folder of cosmic-eidex-<suit>-suit.jpg>
//
// To use better scans, replace the sheets, set each sheet's cuts below and run it again. A sheet
// holds Ace, King, Queen / Jack, 10, 9 / 8, 7, 6.
import { mkdir, writeFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import path from 'node:path'

const require = createRequire(import.meta.url)
const sharp = require(process.env.SHARP ?? 'sharp')

const [folder] = process.argv.slice(2)
if (!folder) {
    throw new Error('Name the folder the scanned sheets are in')
}

const images = path.resolve(import.meta.dirname, '../src/lib/images')
const Face = { width: 320, height: 498 }
// Trims the paper's shaded edge, which shows between the cards of a sheet.
const Trim = 2
const Ranks = ['A', 'K', 'Q', 'J', '10', '9', '8', '7', '6']

// Where the cards meet, in the sheet's pixels, and a plain suit sign on one of the faces.
const Sheets = {
    hearts: { x: [0, 326, 660, 995], y: [0, 505, 1018, 1532], sign: [448, 1140, 90, 82] },
    lizards: { x: [0, 326, 660, 995], y: [0, 507, 1019, 1532], sign: [680, 1228, 104, 104] },
    stars: { x: [0, 326, 660, 995], y: [0, 507, 1020, 1532], sign: [18, 22, 58, 58] },
    ravens: { x: [0, 326, 660, 995], y: [0, 507, 1021, 1536], sign: [436, 1212, 100, 98] }
}

await mkdir(path.join(images, 'cards'), { recursive: true })
await mkdir(path.join(images, 'suits'), { recursive: true })

for (const [suit, { x, y, sign }] of Object.entries(Sheets)) {
    const sheet = path.join(folder, `cosmic-eidex-${suit}-suit.jpg`)
    for (const [index, rank] of Ranks.entries()) {
        const column = index % 3
        const row = Math.floor(index / 3)
        await sharp(sheet)
            .extract({
                left: x[column] + Trim,
                top: y[row] + Trim,
                width: x[column + 1] - x[column] - 2 * Trim,
                height: y[row + 1] - y[row] - 2 * Trim
            })
            .resize({ ...Face, fit: 'fill', kernel: 'lanczos3' })
            .webp({ quality: 88 })
            .toFile(path.join(images, 'cards', `${suit}-${rank}.webp`))
    }
    await cutSign(sheet, suit, sign)
}

const suits = Object.keys(Sheets)
const faces = suits.flatMap((suit) => Ranks.map((rank) => `${suit}-${rank}`))
await writeFile(
    path.join(images, 'cards.generated.ts'),
    [
        '// Written by scripts/slice-cards.mjs.',
        '',
        ...faces.map((face, index) => `import face${index} from './cards/${face}.webp'`),
        ...suits.map((suit) => `import ${suit} from './suits/${suit}.webp'`),
        '',
        'export const Faces: Readonly<Record<string, string>> = {',
        faces.map((face, index) => `    '${face}': face${index}`).join(',\n'),
        '}',
        '',
        `export const Signs = { ${suits.join(', ')} }`,
        ''
    ].join('\n')
)

// The white paper round a sign becomes transparent, darker paper partly so.
async function cutSign(sheet, suit, [left, top, width, height]) {
    const { data, info } = await sharp(sheet)
        .extract({ left, top, width, height })
        .removeAlpha()
        .resize({ width: width * 2, kernel: 'lanczos3' })
        .raw()
        .toBuffer({ resolveWithObject: true })
    const pixels = Buffer.alloc(info.width * info.height * 4)
    for (let pixel = 0; pixel < info.width * info.height; pixel++) {
        const [red, green, blue] = data.subarray(pixel * 3, pixel * 3 + 3)
        const ink = 255 - Math.min(red, green, blue)
        pixels.set([red, green, blue, Math.min(Math.max((ink - 24) * 5, 0), 255)], pixel * 4)
    }
    await sharp(pixels, { raw: { width: info.width, height: info.height, channels: 4 } })
        .trim()
        .resize({ width: 96, height: 96, fit: 'contain', background: '#0000' })
        .webp({ quality: 90, alphaQuality: 90 })
        .toFile(path.join(images, 'suits', `${suit}.webp`))
}
