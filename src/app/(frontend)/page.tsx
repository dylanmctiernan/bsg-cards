import React from 'react'

import { SiteClient } from './SiteClient'
import { loadSiteData } from './data'

export const dynamic = 'force-dynamic'

export default async function HomePage() {
  const { settings, cards, locations, highlightIndexes } = await loadSiteData()

  return (
    <SiteClient
      settings={settings}
      cards={cards}
      locations={locations}
      highlightIndexes={highlightIndexes}
    />
  )
}
