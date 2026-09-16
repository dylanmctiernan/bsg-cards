'use client'

import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'

import { InfiniteCarousel } from './InfiniteCarousel'
import { SiteFooter } from './SiteFooter'
import { BrushBackground } from './BrushBackground'

const CURSIVE = "var(--font-caveat), 'Caveat', cursive"
const SANS = "var(--font-nunito), 'Nunito Sans', system-ui, sans-serif"

export type CardView = {
  id: string
  name: string
  slug: string
  src: string
  thumb: string
  full: string
  alt: string
}

export type LocationView = {
  id: string
  name: string
  where: string
  days: string
  hours: string
  season: string
  map: string
  dir: string
}

export type Settings = {
  brandName: string
  heroTitle: string
  heroTitleAccent: string
  makerName: string
  heroButtonLabel: string
  aboutHeading: string
  aboutBody: string
  customHeading: string
  customBody: string
  locationsHeading: string
  fairsTitle: string
  fairsNote: string
  contactHeading: string
  email: string
  instagramUrl: string
  instagramHandle: string
  footerLocation: string
  footerSignoff: string
  density: 'compact' | 'comfortable' | 'airy'
}

const TILTS = [-1.1, 0.8, -0.7, 1.2, -0.9, 0.6, -1.3, 0.9, -0.5, 1.1]

function Heart() {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-label="love"
      role="img"
      style={{ width: '.85em', height: '.85em', verticalAlign: '-.1em', margin: '0 .06em', transform: 'rotate(-8deg)' }}
    >
      <path
        d="M12 20.6 C 11.4 20.4 3.2 14.6 3.1 8.9 C 3 5.7 5.6 3.3 8.2 3.5 C 10 3.6 11.4 4.6 12.1 5.9 C 12.9 4.5 14.3 3.4 16.2 3.5 C 18.8 3.6 21.1 5.9 20.9 9 C 20.7 14.7 12.6 20.5 12 20.6 Z"
        fill="#cf7f96"
        stroke="#b4657e"
        strokeWidth="1.1"
        strokeLinejoin="round"
      />
    </svg>
  )
}

export function SiteClient({
  settings,
  cards,
  locations,
  highlightIndexes,
}: {
  settings: Settings
  cards: CardView[]
  locations: LocationView[]
  highlightIndexes: number[]
}) {
  // hasFan: the fan is a hover interaction, so it's shown on pointer/hover devices
  // (mouse/trackpad). Touch devices (tablet + phone) get the infinite carousel.
  const [hasFan, setHasFan] = useState(true)
  const [side, setSide] = useState(true)
  const router = useRouter()

  const headerRef = useRef<HTMLElement>(null)
  const heroRef = useRef<HTMLElement>(null)
  const fanRef = useRef<HTMLDivElement>(null)
  const spotsRef = useRef<HTMLDivElement>(null)

  // The cards page is its own route (/cards); these buttons navigate there.
  const openGallery = useCallback(() => router.push('/cards'), [router])
  const openCard = useCallback((slug: string) => router.push(`/cards/${slug}`), [router])

  const countLabel = `${cards.length} originals`

  const fanCards = highlightIndexes.map((i) => cards[i]).filter(Boolean)

  // Imperative fan layout — ported from the original design.
  const layoutFan = useCallback((hover?: number) => {
    const el = fanRef.current
    if (!el || !el.children.length) return
    const kids = Array.prototype.slice.call(el.children) as HTMLElement[]
    const w = el.clientWidth || 600
    const mid = (kids.length - 1) / 2
    const cw = Math.max(150, Math.min(268, w * (w > 700 ? 0.3 : 0.38)))
    const rotRad = (mid * 7 * Math.PI) / 180
    const halfExtent = (cw * Math.cos(rotRad) + ((cw * 4) / 3) * Math.sin(rotRad)) / 2
    const step = Math.max(0, Math.min(cw * 0.62, (w / 2 - halfExtent - 4) / mid))
    const sink = cw * 0.05
    const base = mid * mid * sink + cw * 0.13
    el.style.height = Math.round((cw * 4) / 3 + 16 + base) + 'px'
    kids.forEach((k, i) => {
      const d = i - mid
      const off = hover == null ? null : i - hover
      const lift = off === 0 ? -40 : off !== null && Math.abs(off) === 1 ? -12 : 0
      const push = off ? Math.sign(off) * step * 0.18 : 0
      const rot = off === 0 ? d * 2 : d * 7
      k.style.width = Math.round(cw) + 'px'
      k.style.bottom = Math.round(base) + 'px'
      k.style.transformOrigin = 'center bottom'
      k.style.transform =
        'translate(calc(-50% + ' +
        (d * step + push) +
        'px), ' +
        (d * d * sink + lift) +
        'px) rotate(' +
        rot +
        'deg) scale(' +
        (off === 0 ? 1.06 : 1) +
        ')'
      k.style.zIndex = String(off === 0 ? 30 : Math.round(20 - Math.abs(d) * 2))
    })
  }, [])

  const onFanMove = useCallback(
    (e: React.MouseEvent) => {
      const el = fanRef.current
      if (!el) return
      const r = el.getBoundingClientRect()
      const kids = Array.prototype.slice.call(el.children) as HTMLElement[]
      let best = 0
      let bd = Infinity
      kids.forEach((k, i) => {
        const kr = k.getBoundingClientRect()
        const dist = Math.abs(kr.left + kr.width / 2 - e.clientX)
        if (dist < bd) {
          bd = dist
          best = i
        }
      })
      if (e.clientY >= r.top) layoutFan(best)
    },
    [layoutFan],
  )

  const onFanLeave = useCallback(() => layoutFan(), [layoutFan])

  // matchMedia-driven responsive state + scroll-reveal header.
  useEffect(() => {
    const mq = window.matchMedia('(min-width: 700px)')
    const mqSide = window.matchMedia('(min-width: 1100px)')
    // The fan is a hover interaction → only on pointer/hover (mouse) devices.
    const mqFan = window.matchMedia('(hover: hover) and (pointer: fine)')

    const onScroll = () => {
      const past = window.scrollY > (mq.matches ? window.innerHeight * 0.55 : 260)
      if (headerRef.current) headerRef.current.style.transform = past ? 'none' : 'translateY(-105%)'
    }
    const apply = () => {
      const fan = mqFan.matches
      setHasFan(fan)
      setSide(mqSide.matches)
      if (heroRef.current) {
        heroRef.current.style.gridTemplateColumns = fan && mqSide.matches
          ? 'minmax(0,1fr) minmax(0,1fr)'
          : '1fr'
        heroRef.current.style.minHeight = fan && mqSide.matches ? 'min(94vh,940px)' : '0px'
      }
      if (spotsRef.current) {
        spotsRef.current.style.maxWidth = Math.max(1, locations.length) * 440 + 'px'
      }
      onScroll()
    }
    const onResize = () => {
      apply()
      layoutFan()
    }

    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onResize)
    apply()
    layoutFan()

    return () => {
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onResize)
    }
  }, [layoutFan, locations.length])

  // Re-run the fan layout after every render that could reset inline styles.
  useLayoutEffect(() => {
    layoutFan()
  })

  return (
    <div
      style={{
        fontFamily: SANS,
        color: '#2f2c28',
        minHeight: '100vh',
        position: 'relative',
        overflowX: 'hidden',
      }}
    >
      <BrushBackground />

      {/* Header */}
      <header
        ref={headerRef}
        // Reveal the scroll-hidden header when a keyboard user tabs into it, so
        // focus never lands on off-screen links (WCAG 2.4.7).
        onFocus={() => {
          if (headerRef.current) headerRef.current.style.transform = 'none'
        }}
        style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          zIndex: 30,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '10px 20px',
          padding: 'clamp(11px,1.5vw,20px) clamp(16px,3vw,44px)',
          background: 'rgba(251,250,246,.95)',
          backdropFilter: 'blur(6px)',
          borderBottom: '1px solid #eae5da',
          flexWrap: 'wrap',
        }}
      >
        <a
          href="#top"
          style={{ fontFamily: CURSIVE, fontSize: 'clamp(27px,3.2vw,38px)', color: '#2f2c28', lineHeight: 1 }}
        >
          {settings.brandName}
        </a>
        <nav
          style={{
            display: 'flex',
            gap: '8px clamp(18px,2.4vw,30px)',
            flexWrap: 'wrap',
            fontSize: 'clamp(14px,1.5vw,17px)',
          }}
        >
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault()
              openGallery()
            }}
            className="bsg-navlink"
            style={{ color: '#6b665e' }}
          >
            Cards
          </a>
          <a href="#about" className="bsg-navlink" style={{ color: '#6b665e' }}>
            About
          </a>
          <a href="#find" className="bsg-navlink" style={{ color: '#6b665e' }}>
            Out and about
          </a>
          <a href="#contact" className="bsg-navlink" style={{ color: '#6b665e' }}>
            Send a note
          </a>
        </nav>
      </header>

      <main id="main-content" tabIndex={-1} style={{ outline: 'none' }}>
      {/* Hero */}
      <section
        id="top"
        ref={heroRef}
        style={{
          display: 'grid',
          gridTemplateColumns: '1fr',
          gap: 'clamp(28px,4vw,72px)',
          alignItems: 'center',
          padding: 'clamp(84px,11vw,132px) clamp(20px,5vw,72px) clamp(28px,5vw,72px)',
          maxWidth: 1600,
          margin: '0 auto',
          boxSizing: 'border-box',
          position: 'relative',
          zIndex: 1,
        }}
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          <h1 style={{ fontFamily: CURSIVE, fontWeight: 600, fontSize: 'clamp(64px,11vw,150px)', lineHeight: 0.85, margin: 0 }}>
            {settings.heroTitle} <span style={{ color: '#3f7d6e' }}>{settings.heroTitleAccent}</span>
          </h1>
          <p style={{ margin: 0, fontFamily: CURSIVE, fontSize: 'clamp(22px,2.6vw,32px)', color: '#5f5a52', lineHeight: 1.25 }}>
            Made with <Heart /> by {settings.makerName}
          </p>
          <button
            onClick={openGallery}
            className="bsg-cta"
            style={{
              alignSelf: 'flex-start',
              marginTop: 6,
              display: 'inline-flex',
              alignItems: 'center',
              gap: 10,
              fontFamily: CURSIVE,
              fontSize: 'clamp(22px,2.4vw,29px)',
              color: '#2f2c28',
              background: '#fff',
              border: '1.5px solid #2f2c28',
              borderRadius: 999,
              padding: '9px 24px 11px',
              cursor: 'pointer',
              boxShadow: '3px 3px 0 #e0b04a',
            }}
          >
            {settings.heroButtonLabel} <span style={{ fontSize: 20 }}>→</span>
          </button>
        </div>

        <div style={{ width: '100%', minWidth: 0 }}>
          {hasFan && (
            <>
              <div
                ref={fanRef}
                onMouseMove={onFanMove}
                onMouseLeave={onFanLeave}
                style={{ position: 'relative', width: '100%', height: 420 }}
              >
                {fanCards.map((c, i) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => openCard(c.slug)}
                    aria-label={`View card: ${c.name}`}
                    style={{
                      position: 'absolute',
                      left: '50%',
                      bottom: 0,
                      margin: 0,
                      background: '#fff',
                      padding: 8,
                      border: 'none',
                      boxSizing: 'border-box',
                      boxShadow: '0 3px 8px rgba(60,50,35,.16),0 18px 40px rgba(60,50,35,.15)',
                      cursor: 'zoom-in',
                      transform: 'translateX(-50%)',
                      transition: 'transform .4s cubic-bezier(.22,1,.36,1)',
                    }}
                  >
                    <img
                      src={c.thumb}
                      alt={c.name}
                      style={{ width: '100%', aspectRatio: '3/4', objectFit: 'cover', display: 'block' }}
                    />
                  </button>
                ))}
              </div>
              <p style={{ margin: '18px 0 0', textAlign: 'center', fontFamily: CURSIVE, fontSize: 20, color: '#6b665e' }}>
                have a look
              </p>
            </>
          )}
        </div>
      </section>

      {/* Touch devices (tablet + phone): infinite swipeable carousel of all cards */}
      {!hasFan && (
        <section style={{ position: 'relative', zIndex: 1, padding: '0 0 clamp(28px,6vw,44px)' }}>
          <InfiniteCarousel cards={cards} onOpen={openCard} />
          <button
            type="button"
            onClick={openGallery}
            aria-label={`Open the cards — ${countLabel}`}
            style={{
              display: 'block',
              width: 'calc(100% - 2 * clamp(20px,5vw,72px))',
              margin: '0 clamp(20px,5vw,72px)',
              border: '2px dashed #d9d2c2',
              borderRadius: 6,
              padding: 22,
              textAlign: 'center',
              background: 'transparent',
              cursor: 'pointer',
              color: 'inherit',
              fontFamily: 'inherit',
            }}
          >
            <span style={{ display: 'block', fontFamily: CURSIVE, fontSize: 38, lineHeight: 1 }}>Cards</span>
            <span style={{ display: 'block', fontSize: 14, color: '#6b665e', marginTop: 6 }}>{countLabel} →</span>
          </button>
        </section>
      )}

      {/* About */}
      <section
        id="about"
        style={{
          background: '#f6f3ea',
          borderTop: '1px solid #ece7dd',
          borderBottom: '1px solid #ece7dd',
          position: 'relative',
          zIndex: 1,
        }}
      >
        <div
          style={{
            maxWidth: 1240,
            margin: '0 auto',
            padding: 'clamp(52px,9vw,120px) clamp(20px,5vw,72px)',
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit,minmax(460px,1fr))',
            gap: 'clamp(38px,5vw,72px)',
          }}
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <h2 style={{ fontFamily: CURSIVE, fontWeight: 600, fontSize: 'clamp(38px,5vw,64px)', lineHeight: 1, margin: 0 }}>
              {settings.aboutHeading}
            </h2>
            <p style={{ margin: 0, fontSize: 'clamp(16px,1.5vw,19px)', lineHeight: 1.7, textWrap: 'pretty', color: '#4c4740' }}>
              {settings.aboutBody}
            </p>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <h2 style={{ fontFamily: CURSIVE, fontWeight: 600, fontSize: 'clamp(38px,5vw,64px)', lineHeight: 1, margin: 0 }}>
              {settings.customHeading}
            </h2>
            <p style={{ margin: 0, fontSize: 'clamp(16px,1.5vw,19px)', lineHeight: 1.7, textWrap: 'pretty', color: '#4c4740' }}>
              {settings.customBody}{' '}
              <a href={`mailto:${settings.email}`}>send me a note</a>.
            </p>
          </div>
        </div>
      </section>

      {/* Out and about */}
      <section
        id="find"
        style={{
          padding: 'clamp(52px,9vw,120px) clamp(20px,5vw,72px)',
          maxWidth: 1320,
          margin: '0 auto',
          position: 'relative',
          zIndex: 1,
        }}
      >
        <h2
          style={{
            fontFamily: CURSIVE,
            fontWeight: 600,
            fontSize: 'clamp(38px,5vw,64px)',
            lineHeight: 1,
            margin: '0 0 clamp(28px,4vw,44px)',
          }}
        >
          {settings.locationsHeading}
        </h2>
        <div
          ref={spotsRef}
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit,minmax(290px,1fr))',
            gap: 'clamp(20px,2.5vw,32px)',
          }}
        >
          {locations.map((s) => (
            <article
              key={s.id}
              style={{
                background: '#fff',
                border: '1px solid #ece7dd',
                borderRadius: 5,
                overflow: 'hidden',
                display: 'flex',
                flexDirection: 'column',
                boxShadow: '0 1px 3px rgba(60,50,35,.07)',
              }}
            >
              {s.map && (
                <iframe
                  src={s.map}
                  title={s.name}
                  loading="lazy"
                  style={{ width: '100%', aspectRatio: '16/10', border: 0, display: 'block', background: '#eee9de' }}
                />
              )}
              <div
                style={{
                  padding: 'clamp(18px,4vw,22px) clamp(18px,4vw,22px) clamp(20px,4vw,22px)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 9,
                  flex: 1,
                }}
              >
                <h3 style={{ fontFamily: CURSIVE, fontWeight: 600, fontSize: 'clamp(28px,6vw,31px)', lineHeight: 1, margin: 0 }}>
                  {s.name}
                </h3>
                <div style={{ fontSize: 14, color: '#6b665e' }}>{s.where}</div>
                <div style={{ display: 'flex', alignItems: 'baseline', gap: 11, flexWrap: 'wrap', marginTop: 4 }}>
                  <span style={{ fontFamily: CURSIVE, fontSize: 'clamp(26px,5.5vw,29px)', lineHeight: 1, color: '#3f7d6e' }}>
                    {s.days}
                  </span>
                  <span style={{ fontSize: 16, fontWeight: 600 }}>{s.hours}</span>
                </div>
                <div style={{ fontSize: 13, color: '#6b665e' }}>{s.season}</div>
                {s.dir && (
                  <a
                    href={s.dir}
                    target="_blank"
                    rel="noopener"
                    style={{ marginTop: 'auto', paddingTop: 14, fontSize: 15, minHeight: 24 }}
                  >
                    Get directions ↗
                  </a>
                )}
              </div>
            </article>
          ))}
        </div>
        <div
          style={{
            marginTop: 'clamp(16px,3vw,32px)',
            border: '2px dashed #ded7c9',
            borderRadius: 5,
            padding: 'clamp(20px,4vw,30px)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'baseline',
            gap: '14px 32px',
            flexWrap: 'wrap',
          }}
        >
          <div>
            <div style={{ fontFamily: CURSIVE, fontSize: 'clamp(28px,6vw,31px)', lineHeight: 1, marginBottom: 6 }}>
              {settings.fairsTitle}
            </div>
            <div style={{ fontSize: 15, color: '#6b665e' }}>{settings.fairsNote}</div>
          </div>
          <a href={settings.instagramUrl} target="_blank" rel="noopener" style={{ fontSize: 15 }}>
            Dates on Instagram ↗
          </a>
        </div>
      </section>

      </main>

      {/* Footer / contact — shared across every page */}
      <SiteFooter settings={settings} />
    </div>
  )
}

