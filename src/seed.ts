/**
 * Seed the BsG Cards site with the original design's content:
 * 10 cards (with images), 3 locations, the hero highlights, and site settings.
 *
 * Run with:            pnpm seed              → the 10 real cards
 * Scale testing:       SEED_MOCK=150 pnpm seed → pad to 150 with generated stock-art cards
 * (idempotent — it clears cards / locations / media first, then re-creates them)
 */
import 'dotenv/config'
import os from 'os'
import path from 'path'
import { fileURLToPath } from 'url'
import { readFileSync, mkdirSync } from 'fs'
import sharp from 'sharp'
import { getPayload } from 'payload'
import config from './payload.config'

const dirname = path.dirname(fileURLToPath(import.meta.url))
const imagesDir = path.resolve(dirname, '../seed/images')

type Manifest = { file: string; name: string; kind: string }[]

const LOCATIONS = [
  {
    name: 'Kingston Public Market',
    where: 'Springer Market Square, behind City Hall',
    days: 'Sat & Tue',
    hours: '8am – 4pm',
    season: 'April through November · rain or shine',
    mapEmbedUrl:
      'https://www.openstreetmap.org/export/embed.html?bbox=-76.4893%2C44.2258%2C-76.4733%2C44.2338&layer=mapnik&marker=44.2298%2C-76.4813',
    directionsUrl: 'https://maps.google.com/?q=Springer+Market+Square,+Kingston+ON',
  },
  {
    name: 'Downtown stockists',
    where: 'Princess St, between King & Division',
    days: 'Mon – Sat',
    hours: 'shop hours',
    season: 'Year-round · restocked every few weeks',
    mapEmbedUrl:
      'https://www.openstreetmap.org/export/embed.html?bbox=-76.4950%2C44.2280%2C-76.4790%2C44.2360&layer=mapnik&marker=44.2320%2C-76.4870',
    directionsUrl: 'https://maps.google.com/?q=Princess+Street,+Kingston+ON',
  },
  {
    name: 'Memorial Centre Market',
    where: '303 York St, Memorial Centre grounds',
    days: 'Sundays',
    hours: '9am – 2pm',
    season: 'Seasonal · May through October',
    mapEmbedUrl:
      'https://www.openstreetmap.org/export/embed.html?bbox=-76.5140%2C44.2360%2C-76.4980%2C44.2440&layer=mapnik&marker=44.2400%2C-76.5060',
    directionsUrl: 'https://maps.google.com/?q=Memorial+Centre+Farmers+Market,+Kingston+ON',
  },
]

// The original design fanned these card indexes into the hero.
const HIGHLIGHT_INDEXES = [0, 2, 8, 5, 4]

const slugify = (v: string) =>
  v.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')

// ─── Mock-scale seeding (SEED_MOCK=150 pnpm seed) ──────────────────────────────
// Pads the catalog to N cards so we can see the site at scale, with deterministic,
// varied names and generated abstract "stock art" images (rasterised offline via
// sharp — no external services).

// Deterministic PRNG (mulberry32) so re-seeds are stable and reproducible.
function prng(seed: number) {
  let t = (seed + 0x6d2b79f5) | 0
  t = Math.imul(t ^ (t >>> 15), t | 1)
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}

const MOCK_SUBJECTS = [
  'fox', 'hedgehog', 'bumblebee', 'otter', 'narwhal', 'sloth', 'raccoon', 'heron',
  'toad', 'moose', 'puffin', 'wombat', 'ladybug', 'snail', 'crab', 'owl', 'badger',
  'newt', 'goose', 'llama', 'axolotl', 'capybara', 'pufferfish', 'gecko',
]
const MOCK_OPENERS = [
  'A very confused', 'Two tired', 'The world’s okayest', 'One grumpy', 'A hopeful',
  'Slightly startled', 'Extremely proud', 'A cautiously optimistic',
]
const MOCK_PHRASES = [
  'You’ve got this', 'Sorry, not sorry', 'Let’s grow old and weird together',
  'Congrats on the thing', 'Thinking of you (a lot)', 'It’s your day', 'Wish you were here',
  'Take it easy', 'Big hugs from very far away', 'Onwards and slightly upwards',
  'Hang in there, buttercup', 'Oh deer', 'Bloom', 'Hey you', 'Be brave, little bean',
]

// A varied card name for mock card `i` — mixes short single words, animal combos, and
// full phrases so we exercise short and long titles.
function mockName(i: number): string {
  const r = prng(i * 2 + 1)
  if (r < 0.4) {
    return MOCK_PHRASES[Math.floor(prng(i * 3 + 2) * MOCK_PHRASES.length)]
  }
  if (r < 0.75) {
    const opener = MOCK_OPENERS[Math.floor(prng(i * 5 + 3) * MOCK_OPENERS.length)]
    const subject = MOCK_SUBJECTS[Math.floor(prng(i * 7 + 4) * MOCK_SUBJECTS.length)]
    return `${opener} ${subject}`
  }
  const subject = MOCK_SUBJECTS[Math.floor(prng(i * 11 + 5) * MOCK_SUBJECTS.length)]
  return subject.charAt(0).toUpperCase() + subject.slice(1)
}

// Abstract "stock art" placeholder — a coloured field with a few overlapping
// translucent shapes. Deterministic per index; portrait 3:4 to match real cards.
const ART_PALETTES = [
  ['#f4a261', '#e76f51', '#2a9d8f'],
  ['#264653', '#2a9d8f', '#e9c46a'],
  ['#e63946', '#457b9d', '#a8dadc'],
  ['#ffb4a2', '#e5989b', '#6d6875'],
  ['#cdb4db', '#ffc8dd', '#8093f1'],
  ['#8ecae6', '#219ebc', '#ffb703'],
  ['#606c38', '#dda15e', '#bc6c25'],
  ['#7b6fa8', '#e0b04a', '#4e9384'],
  ['#3a5a40', '#a3b18a', '#dad7cd'],
  ['#f28482', '#f6bd60', '#84a59d'],
]

function makeArtSvg(i: number): string {
  const W = 600
  const H = 800
  const pal = ART_PALETTES[Math.floor(prng(i * 31 + 2) * ART_PALETTES.length)]
  const n = 4 + Math.floor(prng(i * 37 + 3) * 4) // 4–7 shapes
  let shapes = ''
  for (let s = 0; s < n; s++) {
    const color = pal[1 + (s % (pal.length - 1))]
    const cx = Math.round(prng(i * 101 + s * 7 + 1) * W)
    const cy = Math.round(prng(i * 101 + s * 7 + 2) * H)
    const r = Math.round(70 + prng(i * 101 + s * 7 + 3) * 230)
    const op = (0.3 + prng(i * 101 + s * 7 + 4) * 0.5).toFixed(2)
    const kind = prng(i * 101 + s * 7 + 5)
    if (kind < 0.5) {
      shapes += `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${color}" opacity="${op}"/>`
    } else if (kind < 0.8) {
      const rot = Math.round(prng(i * 101 + s * 7 + 6) * 90)
      shapes += `<rect x="${cx - r}" y="${cy - r}" width="${r * 1.5}" height="${r * 1.5}" fill="${color}" opacity="${op}" transform="rotate(${rot} ${cx} ${cy})"/>`
    } else {
      shapes += `<polygon points="${cx},${cy - r} ${cx - r},${cy + r} ${cx + r},${cy + r}" fill="${color}" opacity="${op}"/>`
    }
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><rect width="${W}" height="${H}" fill="${pal[0]}"/>${shapes}</svg>`
}

async function clearCollection(
  payload: Awaited<ReturnType<typeof getPayload>>,
  slug: 'cards' | 'locations' | 'media',
) {
  const { docs } = await payload.find({ collection: slug, limit: 500, depth: 0 })
  for (const doc of docs) {
    await payload.delete({ collection: slug, id: doc.id })
  }
}

async function seed() {
  const payload = await getPayload({ config: await config })

  // Ensure the admin account exists BEFORE anything else. Account creation is
  // structurally disabled everywhere else (Users beforeValidate hook — even the
  // /admin create-first-user flow is blocked); this seed, flagged with
  // context.seedBootstrap, is the only sanctioned path.
  const adminEmail = process.env.ADMIN_EMAIL
  const { totalDocs: userCount } = await payload.count({ collection: 'users' })
  if (userCount === 0) {
    const password = process.env.ADMIN_PASSWORD
    if (adminEmail && password) {
      await payload.create({
        collection: 'users',
        data: { email: adminEmail, password, roles: ['admin'] },
        context: { seedBootstrap: true },
      })
      console.log(`Created admin user ${adminEmail}`)
    } else if (process.env.NODE_ENV === 'production') {
      throw new Error(
        'No users exist and ADMIN_EMAIL / ADMIN_PASSWORD are not set — stopping so the site is not left without an admin account. Set both and re-run the seed.',
      )
    } else {
      console.warn(
        '⚠ No users exist — set ADMIN_EMAIL / ADMIN_PASSWORD and re-run the seed (account creation via /admin is disabled).',
      )
    }
  } else if (adminEmail) {
    // Lost-race detection: users exist but none is the expected admin —
    // someone else may have claimed the site before this seed ran. Refuse to
    // seed content on top of an unknown account.
    const { totalDocs: adminExists } = await payload.count({
      collection: 'users',
      where: { email: { equals: adminEmail } },
    })
    if (adminExists === 0) {
      throw new Error(
        `${userCount} user(s) exist but none matches ADMIN_EMAIL (${adminEmail}) — inspect the users table before seeding.`,
      )
    }
  }

  console.log('Clearing existing content…')
  await clearCollection(payload, 'cards')
  await clearCollection(payload, 'locations')
  await clearCollection(payload, 'media')

  const manifest: Manifest = JSON.parse(readFileSync(path.join(imagesDir, 'manifest.json'), 'utf8'))

  console.log(`Creating ${manifest.length} cards…`)
  const cardIds: number[] = []
  for (let i = 0; i < manifest.length; i++) {
    const entry = manifest[i]
    const media = await payload.create({
      collection: 'media',
      data: { alt: entry.name },
      filePath: path.join(imagesDir, entry.file),
    })
    const card = await payload.create({
      collection: 'cards',
      data: { name: entry.name, image: media.id, order: i },
    })
    cardIds.push(card.id as number)
  }

  // Optional mock padding for scale testing (SEED_MOCK=150 pnpm seed). Each mock card
  // gets its own generated abstract stock-art image.
  const mockTotal = Number(process.env.SEED_MOCK) || 0
  if (mockTotal > manifest.length) {
    console.log(`Padding to ${mockTotal} cards with generated stock-art…`)
    const tmpDir = path.join(os.tmpdir(), 'bsg-seed-art')
    mkdirSync(tmpDir, { recursive: true })
    for (let i = manifest.length; i < mockTotal; i++) {
      const name = mockName(i)
      const artPath = path.join(tmpDir, `art-${i}.jpg`)
      await sharp(Buffer.from(makeArtSvg(i))).jpeg({ quality: 82 }).toFile(artPath)
      const media = await payload.create({
        collection: 'media',
        data: { alt: name },
        filePath: artPath,
      })
      await payload.create({
        collection: 'cards',
        // Mock names repeat, so give an explicit index-suffixed slug (slug is unique).
        data: { name, slug: `${slugify(name)}-${i}`, image: media.id, order: i },
      })
    }
  }

  console.log(`Creating ${LOCATIONS.length} locations…`)
  for (let i = 0; i < LOCATIONS.length; i++) {
    await payload.create({
      collection: 'locations',
      data: { ...LOCATIONS[i], order: i },
    })
  }

  console.log('Setting the homepage fan…')
  await payload.updateGlobal({
    slug: 'hero-fan',
    data: {
      cards: HIGHLIGHT_INDEXES.map((idx) => cardIds[idx]).filter(Boolean),
    },
  })

  console.log('✅ Seed complete.')
  process.exit(0)
}

seed().catch((err) => {
  console.error(err)
  process.exit(1)
})
