'use client'

import React, { useState } from 'react'
import type { Settings } from './SiteClient'

const CURSIVE = "var(--font-caveat), 'Caveat', cursive"

/**
 * The site-wide footer (contact heading + note form + links + bottom bar). Shared
 * across home, gallery, and card pages so the footer is identical everywhere. The
 * in-page anchors point at the home page (`/#…`) so they work from any route.
 */
export function SiteFooter({ settings }: { settings: Settings }) {
  return (
    <footer id="contact" style={{ background: '#f6f3ea', borderTop: '1px solid #ece7dd', position: 'relative', zIndex: 1 }}>
      <div
        style={{
          maxWidth: 1320,
          margin: '0 auto',
          padding: 'clamp(40px,8vw,88px) clamp(20px,5vw,72px) clamp(30px,4vw,44px)',
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit,minmax(min(100%,300px),1fr))',
          gap: 'clamp(30px,4vw,56px) clamp(28px,4vw,72px)',
          alignItems: 'start',
        }}
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <h2 style={{ fontFamily: CURSIVE, fontWeight: 600, fontSize: 'clamp(38px,7vw,54px)', lineHeight: 0.95, margin: 0 }}>
            {settings.contactHeading}
          </h2>
          <a
            href={`mailto:${settings.email}`}
            style={{
              fontSize: 'clamp(18px,2vw,21px)',
              color: '#2c5d51',
              display: 'inline-flex',
              alignItems: 'center',
              alignSelf: 'flex-start',
              width: 'fit-content',
              minHeight: 44,
            }}
          >
            {settings.email}
          </a>
          <ContactForm email={settings.email} />
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit,minmax(min(100%,190px),1fr))',
            gap: 'clamp(24px,3vw,40px)',
            alignItems: 'start',
          }}
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            <h3 style={{ fontSize: 12, letterSpacing: '.2em', textTransform: 'uppercase', color: '#6b665e', fontWeight: 600, margin: '0 0 4px' }}>
              {settings.customHeading}
            </h3>
            <p style={{ margin: '0 0 2px', fontSize: 16, lineHeight: 1.6, color: '#4c4740', maxWidth: '30ch', textWrap: 'pretty' }}>
              Tell me the occasion and who it&apos;s for.
            </p>
            <a
              href={`mailto:${settings.email}?subject=Custom%20card`}
              style={{ fontSize: 16, color: '#2c5d51', display: 'inline-flex', alignItems: 'center', alignSelf: 'flex-start', width: 'fit-content', minHeight: 44 }}
            >
              Start a custom order ↗
            </a>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            <h3 style={{ fontSize: 12, letterSpacing: '.2em', textTransform: 'uppercase', color: '#6b665e', fontWeight: 600, margin: '0 0 4px' }}>
              Elsewhere
            </h3>
            <a
              href={settings.instagramUrl}
              target="_blank"
              rel="noopener"
              style={{ fontSize: 16, color: '#2c5d51', display: 'inline-flex', alignItems: 'center', alignSelf: 'flex-start', width: 'fit-content', minHeight: 44 }}
            >
              Instagram — {settings.instagramHandle}
            </a>
            <a
              href="/#find"
              style={{ fontSize: 16, color: '#2c5d51', display: 'inline-flex', alignItems: 'center', alignSelf: 'flex-start', width: 'fit-content', minHeight: 44 }}
            >
              Markets &amp; shops ↓
            </a>
          </div>
        </div>
      </div>
      <div style={{ borderTop: '1px solid #e6e0d3' }}>
        <div
          style={{
            maxWidth: 1320,
            margin: '0 auto',
            padding: '16px clamp(20px,5vw,72px) 24px',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'baseline',
            gap: '6px 28px',
            flexWrap: 'wrap',
            fontSize: 13,
            color: '#6b665e',
          }}
        >
          <span>{settings.footerLocation}</span>
          <span>{settings.footerSignoff}</span>
        </div>
      </div>
    </footer>
  )
}

function ContactForm({ email }: { email: string }) {
  const [status, setStatus] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle')

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = e.currentTarget
    const data = new FormData(form)
    setStatus('sending')
    try {
      const res = await fetch('/api/submissions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: data.get('name'),
          email: data.get('email'),
          occasion: data.get('occasion'),
          message: data.get('message'),
        }),
      })
      if (!res.ok) throw new Error('bad status')
      form.reset()
      setStatus('sent')
    } catch {
      setStatus('error')
    }
  }

  if (status === 'sent') {
    return (
      <div
        role="status"
        aria-live="polite"
        style={{
          marginTop: 8,
          border: '2px dashed #cdd8c6',
          borderRadius: 10,
          padding: '20px 22px',
          background: '#fbfdf9',
        }}
      >
        <div style={{ fontFamily: CURSIVE, fontSize: 28, lineHeight: 1, marginBottom: 4 }}>Thank you — note sent!</div>
        <div style={{ fontSize: 15, color: '#5f5a52' }}>Donna will get back to you at the email you gave.</div>
      </div>
    )
  }

  return (
    <form onSubmit={onSubmit} style={{ marginTop: 8, display: 'flex', flexDirection: 'column', gap: 10, maxWidth: 460 }}>
      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
        <label className="bsg-sr-only" htmlFor="cf-name">Your name</label>
        <input id="cf-name" name="name" required placeholder="Your name" autoComplete="name" className="bsg-field" style={{ flex: '1 1 160px' }} />
        <label className="bsg-sr-only" htmlFor="cf-email">Your email</label>
        <input id="cf-email" name="email" type="email" required placeholder="Your email" autoComplete="email" className="bsg-field" style={{ flex: '1 1 160px' }} />
      </div>
      <label className="bsg-sr-only" htmlFor="cf-occasion">Occasion or who it&apos;s for (optional)</label>
      <input id="cf-occasion" name="occasion" placeholder="Occasion / who it's for (optional)" className="bsg-field" />
      <label className="bsg-sr-only" htmlFor="cf-message">Your note</label>
      <textarea id="cf-message" name="message" required placeholder="Your note…" rows={4} className="bsg-field" style={{ resize: 'vertical' }} />
      {status === 'error' && (
        <div role="alert" style={{ fontSize: 14, color: '#9e4a64' }}>
          Something went wrong — you can also email <a href={`mailto:${email}`}>{email}</a>.
        </div>
      )}
      <button
        type="submit"
        disabled={status === 'sending'}
        className="bsg-cta"
        style={{
          alignSelf: 'flex-start',
          display: 'inline-flex',
          alignItems: 'center',
          gap: 10,
          fontFamily: CURSIVE,
          fontSize: 24,
          color: '#2f2c28',
          background: '#fff',
          border: '1.5px solid #2f2c28',
          borderRadius: 999,
          padding: '8px 22px 10px',
          cursor: status === 'sending' ? 'default' : 'pointer',
          boxShadow: '3px 3px 0 #e0b04a',
          opacity: status === 'sending' ? 0.6 : 1,
        }}
      >
        {status === 'sending' ? 'sending…' : 'send a note'} <span style={{ fontSize: 18 }}>→</span>
      </button>
    </form>
  )
}
