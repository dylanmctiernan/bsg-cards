import React from 'react'
import Link from 'next/link'
import { notFound } from 'next/navigation'

import { loadSiteData } from '../../data'
import { Breadcrumbs } from '../../Breadcrumbs'
import { SiteFooter } from '../../SiteFooter'
import { BrushBackground } from '../../BrushBackground'

export const dynamic = 'force-dynamic'

const CURSIVE = "var(--font-caveat), 'Caveat', cursive"

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const { cards } = await loadSiteData()
  const card = cards.find((c) => c.slug === slug)
  return { title: card ? `${card.name} — BsG Cards` : 'Card not found' }
}

export default async function CardPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const { cards, settings } = await loadSiteData()

  const card = cards.find((c) => c.slug === slug)
  if (!card) notFound()

  const i = cards.findIndex((c) => c.slug === slug)
  const prev = cards[(i - 1 + cards.length) % cards.length]
  const next = cards[(i + 1) % cards.length]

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
      <div style={{ maxWidth: 720, margin: '0 auto', padding: 'clamp(20px,4vw,40px) clamp(20px,5vw,72px) 0' }}>
        <Breadcrumbs trail={[{ label: 'Home', href: '/' }, { label: 'Cards', href: '/cards' }, { label: card.name }]} />
      </div>

      <section
        style={{
          maxWidth: 720,
          margin: '0 auto',
          padding: 'clamp(12px,2vw,20px) clamp(20px,5vw,72px) clamp(40px,7vw,80px)',
          display: 'flex',
          flexDirection: 'column',
          gap: 'clamp(18px,3vw,28px)',
        }}
      >
        <h1 style={{ fontFamily: CURSIVE, fontWeight: 600, fontSize: 'clamp(34px,5vw,56px)', lineHeight: 1, margin: 0, textAlign: 'center' }}>
          {card.name}
        </h1>

        <figure style={{ margin: 0, background: '#fff', padding: '14px 14px 16px', boxShadow: '0 24px 60px rgba(60,50,35,.18)' }}>
          <img src={card.full} alt={card.alt} style={{ width: '100%', height: 'auto', display: 'block' }} />
        </figure>

        <nav aria-label="Nearby cards" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'clamp(8px,1.5vw,12px)' }}>
          {(
            [
              { c: prev, label: '← Previous', reverse: false },
              { c: next, label: 'Next →', reverse: true },
            ] as const
          ).map(({ c, label, reverse }) => (
            // Plain <a> (not <Link>) so prev/next on the FULL page do a real navigation
            // to the next full page instead of triggering the modal.
            <a
              key={label}
              href={`/cards/${c.slug}`}
              className="bsg-nav-card"
              style={{
                display: 'flex',
                flexDirection: reverse ? 'row-reverse' : 'row',
                alignItems: 'center',
                gap: 12,
                padding: 8,
                border: '1px solid #eae5da',
                borderRadius: 10,
                background: '#fff',
                textDecoration: 'none',
                color: 'inherit',
                minWidth: 0,
              }}
            >
              <img
                src={c.thumb}
                alt=""
                aria-hidden="true"
                style={{ width: 46, height: 58, objectFit: 'cover', flexShrink: 0, borderRadius: 4, boxShadow: '0 1px 3px rgba(60,50,35,.15)' }}
              />
              <span style={{ display: 'flex', flexDirection: 'column', minWidth: 0, textAlign: reverse ? 'right' : 'left' }}>
                <small style={{ fontSize: 11, letterSpacing: '.1em', textTransform: 'uppercase', color: '#6b665e' }}>{label}</small>
                <span style={{ fontFamily: CURSIVE, fontSize: 18, lineHeight: 1.15, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  {c.name}
                </span>
              </span>
            </a>
          ))}
        </nav>
      </section>
      </main>

      <SiteFooter settings={settings} />
    </div>
  )
}
