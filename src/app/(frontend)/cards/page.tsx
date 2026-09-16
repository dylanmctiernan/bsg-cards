import React from 'react'
import Link from 'next/link'

import { loadSiteData } from '../data'
import { GalleryView } from '../GalleryView'
import { Breadcrumbs } from '../Breadcrumbs'
import { SiteFooter } from '../SiteFooter'
import { BrushBackground } from '../BrushBackground'

export const dynamic = 'force-dynamic'

const CURSIVE = "var(--font-caveat), 'Caveat', cursive"

export const metadata = {
  title: 'Cards — BsG Cards',
}

export default async function GalleryPage() {
  const { cards, settings } = await loadSiteData()

  return (
    <div style={{ minHeight: '100vh', color: '#2f2c28', position: 'relative', overflowX: 'hidden' }}>
      <BrushBackground />
      <header
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '10px 20px',
          padding: 'clamp(14px,2vw,22px) clamp(20px,5vw,72px)',
          borderBottom: '1px solid #eae5da',
          flexWrap: 'wrap',
        }}
      >
        <Link href="/" style={{ fontFamily: CURSIVE, fontSize: 'clamp(27px,3.2vw,38px)', color: '#2f2c28', lineHeight: 1 }}>
          {settings.brandName}
        </Link>
      </header>

      <main id="main-content" tabIndex={-1} style={{ outline: 'none', display: 'block' }}>
        <section style={{ maxWidth: 1380, margin: '0 auto', padding: 'clamp(24px,4vw,48px) clamp(20px,5vw,72px) clamp(48px,8vw,88px)' }}>
          <Breadcrumbs trail={[{ label: 'Home', href: '/' }, { label: 'Cards' }]} />
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 14, flexWrap: 'wrap', marginBottom: 'clamp(20px,3vw,32px)' }}>
            <h1 style={{ fontFamily: CURSIVE, fontWeight: 600, fontSize: 'clamp(38px,5vw,64px)', lineHeight: 1, margin: 0 }}>
              Cards
            </h1>
            <span style={{ fontSize: 14, color: '#6b665e' }}>{cards.length} originals</span>
          </div>

          <GalleryView cards={cards} />
        </section>
      </main>

      <SiteFooter settings={settings} />
    </div>
  )
}
