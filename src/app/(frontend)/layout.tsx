import React from 'react'
import { Caveat, Nunito_Sans } from 'next/font/google'
import './styles.css'

const caveat = Caveat({
  subsets: ['latin'],
  weight: ['400', '600'],
  variable: '--font-caveat',
  display: 'swap',
})

const nunito = Nunito_Sans({
  subsets: ['latin'],
  weight: ['300', '400', '600'],
  variable: '--font-nunito',
  display: 'swap',
})

export const metadata = {
  title: 'BsG Cards — handmade cards by Donna',
  description:
    'Homemade greeting cards made at the kitchen table with ink and watercolour in Kingston, Ontario. No two quite the same.',
}

// Browser password-manager/autofill extensions (Bitwarden, Dashlane, 1Password…)
// throw inside their own injected scripts and it bubbles up as an unhandled
// rejection — which Next's dev error overlay then shows. This narrowly swallows
// ONLY errors that originate in an extension (identified by extension URLs /
// autofill APIs) so genuine app errors still surface. Registered inline in the
// document so it runs before Next's own listeners.
const SUPPRESS_EXTENSION_NOISE = `(function(){
  var re=/getUrlAutofillTargetingRules|sendExtensionMessage|webkit-masked-url|moz-extension:|chrome-extension:|safari-web-extension:/i;
  function ext(m,s){return re.test(String(m||'')+' '+String(s||''))}
  addEventListener('unhandledrejection',function(e){var r=e&&e.reason;if(r&&ext(r.message,r.stack)){e.preventDefault();e.stopImmediatePropagation&&e.stopImmediatePropagation()}},true);
  addEventListener('error',function(e){if(ext(e&&e.message,e&&e.error&&e.error.stack)){e.preventDefault();e.stopImmediatePropagation&&e.stopImmediatePropagation()}},true);
})();`

export default async function RootLayout(props: {
  children: React.ReactNode
  modal: React.ReactNode
}) {
  const { children, modal } = props

  return (
    <html lang="en" className={`${caveat.variable} ${nunito.variable}`}>
      <body>
        <script dangerouslySetInnerHTML={{ __html: SUPPRESS_EXTENSION_NOISE }} />
        <a href="#main-content" className="bsg-skip">
          Skip to content
        </a>
        {children}
        {modal}
      </body>
    </html>
  )
}
