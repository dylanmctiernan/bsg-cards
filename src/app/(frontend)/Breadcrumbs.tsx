import React from 'react'
import Link from 'next/link'

export type Crumb = { label: string; href?: string }

/**
 * Breadcrumb trail — accessible (nav > ol, aria-current), in the body font for
 * legibility, with the site's green links and a soft warm chevron. Sits at the
 * top of the content, above the page title.
 */
export function Breadcrumbs({ trail }: { trail: Crumb[] }) {
  return (
    <nav aria-label="Breadcrumb" style={{ marginBottom: 'clamp(16px,2.2vw,24px)' }}>
      <ol
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          gap: '2px 9px',
          listStyle: 'none',
          margin: 0,
          padding: 0,
          fontSize: 14,
        }}
      >
        {trail.map((c, i) => {
          const last = i === trail.length - 1
          return (
            <React.Fragment key={`${c.label}-${i}`}>
              <li>
                {c.href && !last ? (
                  <Link href={c.href} className="bsg-crumb">
                    {c.label}
                  </Link>
                ) : (
                  <span
                    aria-current={last ? 'page' : undefined}
                    style={{ color: last ? '#2f2c28' : '#8b857b' }}
                  >
                    {c.label}
                  </span>
                )}
              </li>
              {!last && (
                <li aria-hidden="true" style={{ color: '#cdbfae' }}>
                  ›
                </li>
              )}
            </React.Fragment>
          )
        })}
      </ol>
    </nav>
  )
}
