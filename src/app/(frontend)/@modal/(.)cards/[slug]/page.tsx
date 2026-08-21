import { notFound } from 'next/navigation'

import { loadSiteData } from '../../../data'
import { CardModal } from '../../../CardModal'

export const dynamic = 'force-dynamic'

// Intercepts /cards/[slug] when navigated to from within the app (home fan/
// carousel or the gallery grid) and shows it in a modal. A direct visit / refresh
// falls through to the real gallery/[slug] page instead.
export default async function InterceptedCardModal({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params

  const { cards } = await loadSiteData()
  const card = cards.find((c) => c.slug === slug)
  if (!card) notFound()

  return <CardModal cards={cards} slug={slug} />
}
