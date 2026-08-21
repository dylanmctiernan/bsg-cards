import { getPayload } from 'payload'

import config from '@/payload.config'
import type { Media } from '@/payload-types'
import type { CardView, LocationView, Settings } from './SiteClient'

function mediaUrls(image: number | Media | null | undefined) {
  if (!image || typeof image === 'number') {
    return { thumb: '', card: '', full: '', alt: '' }
  }
  const full = image.url ?? ''
  const card = image.sizes?.card?.url ?? full
  const thumb = image.sizes?.thumbnail?.url ?? card
  return { thumb, card, full, alt: image.alt ?? '' }
}

export type SiteData = {
  settings: Settings
  cards: CardView[]
  locations: LocationView[]
  highlightIndexes: number[]
}

/** Load everything the site needs from Payload (shared by home + gallery pages). */
export async function loadSiteData(): Promise<SiteData> {
  const payload = await getPayload({ config: await config })

  const [settingsDoc, heroFanDoc, cardsRes, locationsRes] = await Promise.all([
    payload.findGlobal({ slug: 'site-settings', depth: 0 }),
    payload.findGlobal({ slug: 'hero-fan', depth: 0 }),
    payload.find({ collection: 'cards', depth: 1, sort: 'order', limit: 200 }),
    payload.find({ collection: 'locations', depth: 0, sort: 'order', limit: 200 }),
  ])

  const cards: CardView[] = cardsRes.docs.map((c) => {
    const urls = mediaUrls(c.image)
    return {
      id: String(c.id),
      name: c.name,
      slug: c.slug ?? String(c.id),
      src: urls.card,
      thumb: urls.thumb,
      full: urls.full,
      alt: urls.alt || c.name,
    }
  })

  // The hero fan is its own global ("Homepage Fan"), linked to gallery cards.
  const rawFan = (heroFanDoc.cards ?? []) as (number | string | { id: number | string })[]
  const fanIds = rawFan.map((h) => String(typeof h === 'object' ? h.id : h))
  let highlightIndexes = fanIds.map((id) => cards.findIndex((c) => c.id === id)).filter((i) => i >= 0)
  if (highlightIndexes.length === 0) {
    highlightIndexes = cards.slice(0, 5).map((_, i) => i)
  }

  const settings: Settings = {
    brandName: settingsDoc.brandName ?? 'BsG',
    heroTitle: settingsDoc.heroTitle ?? 'BsG',
    heroTitleAccent: settingsDoc.heroTitleAccent ?? 'Cards',
    makerName: settingsDoc.makerName ?? 'Donna',
    heroButtonLabel: settingsDoc.heroButtonLabel ?? 'open the cards',
    aboutHeading: settingsDoc.aboutHeading ?? 'About',
    aboutBody: settingsDoc.aboutBody ?? '',
    customHeading: settingsDoc.customHeading ?? 'Custom orders',
    customBody: settingsDoc.customBody ?? '',
    locationsHeading: settingsDoc.locationsHeading ?? 'Out and about',
    fairsTitle: settingsDoc.fairsTitle ?? '',
    fairsNote: settingsDoc.fairsNote ?? '',
    contactHeading: settingsDoc.contactHeading ?? 'Send a note',
    email: settingsDoc.email ?? 'hello@bsg.cards',
    instagramUrl: settingsDoc.instagramUrl ?? 'https://instagram.com',
    instagramHandle: settingsDoc.instagramHandle ?? '@bsgcards',
    footerLocation: settingsDoc.footerLocation ?? '',
    footerSignoff: settingsDoc.footerSignoff ?? '',
    density: (settingsDoc.density ?? 'comfortable') as Settings['density'],
  }

  const locations: LocationView[] = locationsRes.docs.map((l) => ({
    id: String(l.id),
    name: l.name,
    where: l.where ?? '',
    days: l.days ?? '',
    hours: l.hours ?? '',
    season: l.season ?? '',
    map: l.mapEmbedUrl ?? '',
    dir: l.directionsUrl ?? '',
  }))

  return { settings, cards, locations, highlightIndexes }
}
