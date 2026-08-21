'use client'

import React, { useCallback, useEffect, useRef } from 'react'
import { useRouter } from 'next/navigation'
import type { CardView } from './SiteClient'

const CURSIVE = "var(--font-caveat), 'Caveat', cursive"

// Minimal cream chevron that matches the modal's text controls (close / full page)
// rather than a generic filled photo-viewer button. Hover lives in styles.css.
const arrowPos = (side: 'left' | 'right'): React.CSSProperties => ({
  position: 'absolute',
  top: 'calc(50% - 34px)',
  [side]: 'clamp(2px,2vw,20px)',
})

/**
 * Photo-viewer modal (intercepting route). Instead of blind prev/next arrows, a
 * thumbnail filmstrip along the bottom shows every card in the current set (the
 * active filter, or all cards) — the current one highlighted as your position,
 * click any to jump. Backdrop / Escape / ✕ closes (router.back → returns to where
 * you were); "full page ↗" leaves for the standalone page. `cards` is the scoped
 * set so the strip matches the filter you're browsing.
 */
export function CardModal({
  cards,
  slug,
}: {
  cards: CardView[]
  slug: string
}) {
  const router = useRouter()
  const dialogRef = useRef<HTMLDivElement>(null)
  const activeRef = useRef<HTMLButtonElement>(null)

  const i = Math.max(0, cards.findIndex((c) => c.slug === slug))
  const card = cards[i]
  const canNav = cards.length > 1
  const prev = cards[(i - 1 + cards.length) % cards.length]
  const next = cards[(i + 1) % cards.length]

  const close = useCallback(() => router.back(), [router])
  const go = useCallback((s: string) => router.replace(`/cards/${s}`), [router])

  // Scroll lock + move focus in on open, return it to the trigger on close.
  useEffect(() => {
    document.body.style.overflow = 'hidden'
    const trigger = document.activeElement as HTMLElement | null
    dialogRef.current?.focus()
    return () => {
      document.body.style.overflow = ''
      if (trigger && document.contains(trigger)) trigger.focus?.()
    }
  }, [])

  // Escape closes; ← → flip cards (when there's more than one); Tab is trapped inside.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') return close()
      if (canNav && e.key === 'ArrowLeft') return go(prev.slug)
      if (canNav && e.key === 'ArrowRight') return go(next.slug)
      if (e.key === 'Tab') {
        const dialog = dialogRef.current
        if (!dialog) return
        const f = Array.from(
          dialog.querySelectorAll<HTMLElement>('a[href], button, [tabindex]:not([tabindex="-1"])'),
        )
        if (!f.length) return
        const first = f[0]
        const last = f[f.length - 1]
        const active = document.activeElement
        if (e.shiftKey && (active === first || active === dialog)) {
          e.preventDefault()
          last.focus()
        } else if (!e.shiftKey && active === last) {
          e.preventDefault()
          first.focus()
        }
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [close, go, canNav, prev.slug, next.slug])

  // Keep the active thumbnail in view.
  useEffect(() => {
    activeRef.current?.scrollIntoView({ inline: 'center', block: 'nearest' })
  }, [slug])

  if (!card) return null

  return (
    <div
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-label={`${card.name} — card viewer`}
      tabIndex={-1}
      onClick={close}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 60,
        background: 'rgba(40,36,30,.82)',
        backdropFilter: 'blur(3px)',
        display: 'flex',
        flexDirection: 'column',
        padding: 'clamp(12px,3vw,28px)',
        outline: 'none',
      }}
    >
      <a
        href={`/cards/${card.slug}`}
        onClick={(e) => e.stopPropagation()}
        style={{ position: 'absolute', top: 18, left: 'clamp(16px,3vw,28px)', color: '#fbfaf6', fontSize: 14, textDecoration: 'none' }}
      >
        full page ↗
      </a>
      <button
        onClick={close}
        aria-label="Close"
        style={{ position: 'absolute', top: 14, right: 'clamp(14px,3vw,24px)', background: 'transparent', border: 'none', color: '#fbfaf6', fontSize: 15, cursor: 'pointer' }}
      >
        close ✕
      </button>

      {canNav && (
        <>
          <button
            onClick={(e) => { e.stopPropagation(); go(prev.slug) }}
            aria-label="Previous card"
            className="bsg-modal-arrow"
            style={arrowPos('left')}
          >
            ‹
          </button>
          <button
            onClick={(e) => { e.stopPropagation(); go(next.slug) }}
            aria-label="Next card"
            className="bsg-modal-arrow"
            style={arrowPos('right')}
          >
            ›
          </button>
        </>
      )}

      {/* The current card */}
      <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: 0, marginTop: 36 }}>
        <figure
          onClick={(e) => e.stopPropagation()}
          style={{
            margin: 0,
            background: '#fff',
            padding: '14px 14px 16px',
            boxShadow: '0 24px 60px rgba(0,0,0,.4)',
            display: 'flex',
            flexDirection: 'column',
            gap: 10,
            maxWidth: '92vw',
          }}
        >
          <img src={card.full} alt={card.alt} style={{ maxHeight: '58vh', maxWidth: '84vw', display: 'block' }} />
          <figcaption style={{ display: 'flex', justifyContent: 'center', alignItems: 'baseline' }}>
            <span style={{ fontFamily: CURSIVE, fontSize: 26, lineHeight: 1 }}>{card.name}</span>
          </figcaption>
        </figure>
      </div>

      {/* Position + thumbnail strip: shows the whole set, current highlighted; click to
          jump. Scales to a large set — the strip scrolls and keeps the active thumb
          centered, and the counter tells you where you are. */}
      <div onClick={(e) => e.stopPropagation()} style={{ marginTop: 6 }}>
        {canNav && (
          <p style={{ textAlign: 'center', margin: '0 0 4px', fontSize: 12, color: 'rgba(251,250,246,.65)', letterSpacing: '.04em' }}>
            {i + 1} / {cards.length}
          </p>
        )}
        <div
          className="bsg-carousel"
          aria-label="All cards"
          style={{ overflowX: 'auto', padding: '2px 4px' }}
        >
          <div style={{ display: 'flex', gap: 8, width: 'max-content', margin: '0 auto' }}>
            {cards.map((c) => {
              const active = c.slug === slug
              return (
                <button
                  key={c.id}
                  ref={active ? activeRef : undefined}
                  onClick={() => !active && go(c.slug)}
                  aria-label={c.name}
                  aria-current={active ? 'true' : undefined}
                  style={{
                    flex: '0 0 auto',
                    width: 52,
                    height: 66,
                    padding: 0,
                    border: `2px solid ${active ? '#fbfaf6' : 'transparent'}`,
                    borderRadius: 4,
                    background: 'none',
                    cursor: active ? 'default' : 'pointer',
                    opacity: active ? 1 : 0.5,
                    transition: 'opacity .15s ease, border-color .15s ease',
                    overflow: 'hidden',
                  }}
                >
                  <img
                    src={c.thumb}
                    alt=""
                    loading="lazy"
                    style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                  />
                </button>
              )
            })}
          </div>
        </div>
      </div>
    </div>
  )
}
