import { useEffect, useState } from 'react'
import { site } from '../data/site'

/**
 * Primary CTA for phones. Appears only after the hero has scrolled out of view,
 * so it never covers the hero's own CTA. Space for it is reserved by the page padding.
 */
export default function MobileCta() {
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    const hero = document.getElementById('beranda')
    if (!hero || typeof IntersectionObserver === 'undefined') return
    const observer = new IntersectionObserver((entries) => {
      const entry = entries[0]
      if (entry) setVisible(!entry.isIntersecting)
    })
    observer.observe(hero)
    return () => observer.disconnect()
  }, [])

  if (!visible) return null

  return (
    <div
      className="fixed inset-x-0 bottom-0 z-sticky border-t border-line bg-paper px-4 pt-3 md:hidden"
      style={{ paddingBottom: 'max(0.75rem, env(safe-area-inset-bottom))' }}
    >
      <a className="btn btn-primary w-full" href="#form-partai-besar">
        {site.nav.cta}
      </a>
    </div>
  )
}
