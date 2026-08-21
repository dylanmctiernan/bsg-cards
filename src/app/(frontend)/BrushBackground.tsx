import React from 'react'

// The meandering path the background line is drawn along (viewBox 0 0 100 1000).
const BRUSH_D =
  'M 16 -10 C 30 90 6 150 22 232 S 70 300 60 392 S 18 470 34 562 S 84 640 72 732 S 28 812 44 902 S 74 964 64 1010'

/**
 * A single thin, subtle line down the page. Rendered per-page inside each page's
 * `position:relative` container and absolutely sized to that container's full height,
 * so it SCROLLS with the page content (the behaviour the user preferred). zIndex -1
 * keeps it behind the content but above the paper body background. Colour drifts via
 * the animated gradient; no paint effect. Filter-free so it renders everywhere (Safari).
 */
export function BrushBackground() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 100 1000"
      preserveAspectRatio="none"
      style={{
        position: 'absolute',
        top: 0,
        left: 0,
        width: '100%',
        height: '100%',
        pointerEvents: 'none',
        zIndex: -1,
        opacity: 0.22,
      }}
    >
      <defs>
        <linearGradient id="wash" x1="0" y1="-1" x2="0" y2="1">
          <stop offset="0" stopColor="#4e9384" />
          <stop offset=".25" stopColor="#e0b04a" />
          <stop offset=".5" stopColor="#c9633f" />
          <stop offset=".75" stopColor="#7b6fa8" />
          <stop offset="1" stopColor="#4e9384" />
          <animate attributeName="y1" from="-1" to="0" dur="72s" repeatCount="indefinite" />
          <animate attributeName="y2" from="1" to="2" dur="72s" repeatCount="indefinite" />
        </linearGradient>
      </defs>
      <path
        d={BRUSH_D}
        fill="none"
        stroke="url(#wash)"
        strokeWidth="3"
        strokeLinecap="round"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  )
}
