'use client'

import React, { useCallback, useState } from 'react'
import Link from 'next/link'
import type { CardView } from './SiteClient'

const CURSIVE = "var(--font-caveat), 'Caveat', cursive"
const TILTS = [-1.1, 0.8, -0.7, 1.2, -0.9, 0.6, -1.3, 0.9, -0.5, 1.1]
const PER_PAGE = 24

// Windowed page list: 1 … current-1 current current+1 … last
function pageList(current: number, total: number): (number | '…')[] {
  const out: (number | '…')[] = []
  for (let p = 1; p <= total; p++) {
    if (p === 1 || p === total || Math.abs(p - current) <= 1) out.push(p)
    else if (out[out.length - 1] !== '…') out.push('…')
  }
  return out
}

/** A simple, paginated grid of cards. Each links to its own /cards/[slug] route. */
export function GalleryView({ cards }: { cards: CardView[] }) {
  const [page, setPage] = useState(1)
  const pageCount = Math.max(1, Math.ceil(cards.length / PER_PAGE))
  const current = Math.min(page, pageCount)
  const shown = cards.slice((current - 1) * PER_PAGE, current * PER_PAGE)

  const goToPage = useCallback((p: number) => {
    setPage(p)
    if (typeof window !== 'undefined') {
      const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
      window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' })
    }
  }, [])

  return (
    <>
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))',
          gap: 'clamp(16px,2.5vw,28px)',
        }}
      >
        {shown.map((card, i) => (
          <Link
            key={card.id}
            href={`/cards/${card.slug}`}
            aria-label={card.name}
            className="bsg-gallery-card"
            style={{ textDecoration: 'none', color: 'inherit', cursor: 'zoom-in' }}
          >
            <div
              className="bsg-gallery-card-inner"
              style={{
                background: '#fff',
                padding: '10px 10px 13px',
                boxShadow: '0 1px 3px rgba(60,50,35,.12),0 8px 20px rgba(60,50,35,.09)',
                transform: `rotate(${TILTS[i % TILTS.length]}deg) translateZ(0)`,
              }}
            >
              <img
                src={card.src}
                alt={card.alt}
                loading="lazy"
                style={{ width: '100%', height: 'auto', display: 'block' }}
              />
              <div style={{ marginTop: 10 }}>
                <span style={{ fontFamily: CURSIVE, fontSize: 21, lineHeight: 1.1 }}>{card.name}</span>
              </div>
            </div>
          </Link>
        ))}
      </div>

      {pageCount > 1 && (
        <nav
          aria-label="Gallery pages"
          style={{
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 8,
            padding: 'clamp(28px,4vw,48px) 0 4px',
          }}
        >
          <button className="bsg-page" onClick={() => goToPage(current - 1)} disabled={current === 1} aria-label="Previous page">
            ‹
          </button>
          {pageList(current, pageCount).map((p, idx) =>
            p === '…' ? (
              <span key={`e${idx}`} aria-hidden="true" style={{ color: '#6b665e', padding: '0 2px' }}>
                …
              </span>
            ) : (
              <button
                key={p}
                className="bsg-page"
                aria-current={p === current ? 'page' : undefined}
                data-active={p === current ? 'true' : undefined}
                onClick={() => goToPage(p)}
              >
                {p}
              </button>
            ),
          )}
          <button className="bsg-page" onClick={() => goToPage(current + 1)} disabled={current === pageCount} aria-label="Next page">
            ›
          </button>
        </nav>
      )}
    </>
  )
}
