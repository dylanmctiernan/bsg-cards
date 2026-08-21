'use client'

import React, { useEffect, useRef } from 'react'
import type { CardView } from './SiteClient'

const COPIES = 5

/**
 * Infinite, swipeable card carousel for touch devices (tablet + phone). The deck
 * is repeated several times; when scrolling *settles*, we silently shift by whole
 * copies to keep it centred. Recentring only on settle (never mid-fling) + no
 * scroll-snap means smooth, jitter-free momentum scrolling. Tapping a card opens it.
 */
export function InfiniteCarousel({
  cards,
  onOpen,
}: {
  cards: CardView[]
  onOpen: (slug: string) => void
}) {
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const el = ref.current
    if (!el || cards.length === 0) return

    // Exact width of one copy (start of the 2nd copy minus the 1st), so a shift
    // lands on pixel-identical content — no visible jump.
    const oneSet = () => {
      const first = el.children[0] as HTMLElement | undefined
      const nextCopy = el.children[cards.length] as HTMLElement | undefined
      if (first && nextCopy) return nextCopy.offsetLeft - first.offsetLeft
      return el.scrollWidth / COPIES
    }

    const middle = () => oneSet() * Math.floor(COPIES / 2)
    const start = requestAnimationFrame(() => {
      el.scrollLeft = middle()
    })

    let t: ReturnType<typeof setTimeout>
    const recenter = () => {
      const w = oneSet()
      if (w <= 0) return
      // Keep the position within the inner copies; shift by whole sets if it drifts.
      if (el.scrollLeft < w) el.scrollLeft += w
      else if (el.scrollLeft > w * (COPIES - 2)) el.scrollLeft -= w
    }
    const onScroll = () => {
      clearTimeout(t)
      t = setTimeout(recenter, 130) // only after the fling has settled
    }
    el.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', recenter)
    return () => {
      cancelAnimationFrame(start)
      clearTimeout(t)
      el.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', recenter)
    }
  }, [cards.length])

  const loop = Array.from({ length: COPIES }, () => cards).flat()

  return (
    <div
      ref={ref}
      className="bsg-carousel"
      style={{
        display: 'flex',
        gap: 14,
        overflowX: 'auto',
        WebkitOverflowScrolling: 'touch',
        padding: '8px clamp(20px,5vw,72px) 18px',
      }}
    >
      {loop.map((c, i) => (
        <figure
          key={`${c.id}-${i}`}
          onClick={() => onOpen(c.slug)}
          role="button"
          aria-label={c.name}
          style={{
            flex: '0 0 auto',
            width: 'min(62vw,240px)',
            margin: 0,
            background: '#fff',
            padding: 8,
            boxSizing: 'border-box',
            boxShadow: '0 2px 5px rgba(60,50,35,.14),0 12px 26px rgba(60,50,35,.12)',
            cursor: 'pointer',
          }}
        >
          <img
            src={c.thumb}
            alt={c.name}
            style={{ width: '100%', aspectRatio: '3/4', objectFit: 'cover', display: 'block' }}
          />
        </figure>
      ))}
    </div>
  )
}
