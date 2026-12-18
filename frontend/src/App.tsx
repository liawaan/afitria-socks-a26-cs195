import { useEffect, useState } from 'react'
import type { CSSProperties } from 'react'
import AssistantWidget from './components/AssistantWidget'
import HowToOrder from './components/HowToOrder'
import ProductGallery from './components/ProductGallery'
import WholesaleForm from './components/WholesaleForm'
import { site } from './data/site'
import { api } from './lib/api'

const delay = (ms: number): CSSProperties => ({ '--reveal-delay': `${ms}ms` }) as CSSProperties

interface HeroMetrics {
  soldTotal: string
  rating: string
  variants: string
  followers: string
}

export default function App() {
  const [chatOpen, setChatOpen] = useState(false)
  const [metrics, setMetrics] = useState<HeroMetrics>(site.heroDefaults)

  useEffect(() => {
    let active = true
    api
      .stats()
      .then((data) => {
        if (!active || !Array.isArray(data.metrics)) return
        const byKey = new Map(data.metrics.map((m) => [m.key, m]))
        const sold = byKey.get('sold_total')?.display
        const rating = byKey.get('rating')?.display
        const variants = byKey.get('variants')?.display
        const followers = byKey.get('followers')?.display
        setMetrics({
          soldTotal: sold ?? site.heroDefaults.soldTotal,
          rating: rating ? `${rating} / 5` : site.heroDefaults.rating,
          variants: variants ?? site.heroDefaults.variants,
          followers: followers ?? site.heroDefaults.followers,
        })
      })
      .catch(() => {
        // Keep static verified fallback defaults on offline/cold-start failure.
      })
    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    const targets = Array.from(document.querySelectorAll<HTMLElement>('[data-reveal]'))
    if (targets.length === 0) return

    const reducedMotion =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches

    if (reducedMotion || typeof IntersectionObserver === 'undefined') {
      targets.forEach((el) => el.classList.add('is-revealed'))
      return
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-revealed')
            observer.unobserve(entry.target)
          }
        }
      },
      { threshold: 0.08, rootMargin: '0px 0px -24px 0px' },
    )

    const timer = window.setTimeout(() => {
      targets.forEach((el) => observer.observe(el))
    }, 80)

    return () => {
      window.clearTimeout(timer)
      observer.disconnect()
    }
  }, [])

  return (
    <>
      <a className="skip-link" href="#main">
        Lewati ke isi
      </a>

      <main id="main" tabIndex={-1}>
        <section className="hero hero--word hero--centered" aria-labelledby="hero-h">
          <div className="wrap">
            <div className="hero-text hero__in hero__in--centered">
              <div className="hero__brand" data-reveal style={delay(40)}>
                <a className="hero__brand-mark" href="#top">
                  <img
                    className="hero__logo-img"
                    src="/assets/img/store/logo-afitria.png"
                    alt=""
                    aria-hidden="true"
                    width={48}
                    height={48}
                  />
                  <span className="hero__brand-name">Afitria Socks</span>
                </a>
              </div>

              <h1 id="hero-h">
                <span className="hero__num" data-reveal style={delay(120)}>
                  {metrics.soldTotal}
                </span>
                <span className="hero__headline block" data-reveal style={delay(200)}>
                  Kaos Kaki terjual langsung dari produsen tangan pertama kaos kaki di Babelan.
                </span>
              </h1>

              <p className="hero__lead" data-reveal style={delay(280)}>
                <strong>Afitria Socks</strong> adalah produsen tangan pertama kaos kaki jempol nilon
                (varian muslimah dewasa, sekolah, pria kantoran, dan motif anak) yang dirajut langsung
                di pabrik sendiri di Babelan, Bekasi — melayani eceran lewat Shopee <em>afitria89</em>{' '}
                dan partai besar langsung dari pengelola.
              </p>

              <dl className="hero-metrics">
                <div className="hero__metric" data-reveal style={delay(340)}>
                  <dt className="hero__metric-label">Penilaian toko</dt>
                  <dd className="hero__metric-val">
                    <span className="hero__metric-icon" aria-hidden="true">
                      <svg width="26" height="26" viewBox="0 0 24 24" fill="currentColor">
                        <path d="M12 2.5l2.9 5.9 6.5.9-4.7 4.6 1.1 6.5L12 17.3l-5.8 3.1 1.1-6.5-4.7-4.6 6.5-.9L12 2.5z" />
                      </svg>
                    </span>
                    {metrics.rating}
                  </dd>
                </div>

                <div className="hero__metric" data-reveal style={delay(400)}>
                  <dt className="hero__metric-label">Varian kaos kaki</dt>
                  <dd className="hero__metric-val">
                    <span className="hero__metric-icon" aria-hidden="true">
                      <svg
                        width="26"
                        height="26"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.9"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <rect x="3" y="3" width="7" height="7" rx="1.5" />
                        <rect x="14" y="3" width="7" height="7" rx="1.5" />
                        <rect x="3" y="14" width="7" height="7" rx="1.5" />
                        <rect x="14" y="14" width="7" height="7" rx="1.5" />
                      </svg>
                    </span>
                    {metrics.variants}
                  </dd>
                </div>

                <div className="hero__metric" data-reveal style={delay(460)}>
                  <dt className="hero__metric-label">Pengikut toko</dt>
                  <dd className="hero__metric-val">
                    <span className="hero__metric-icon" aria-hidden="true">
                      <svg
                        width="26"
                        height="26"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.9"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
                        <circle cx="9" cy="7" r="4" />
                        <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
                        <path d="M16 3.13a4 4 0 0 1 0 7.75" />
                      </svg>
                    </span>
                    {metrics.followers}
                  </dd>
                </div>
              </dl>
            </div>
          </div>
        </section>

        <ProductGallery />

        <HowToOrder onOpenAi={() => setChatOpen(true)} />

        <WholesaleForm />
      </main>

      <footer className="site-footer" id="contact">
        <div className="wrap">
          <div className="site-footer__grid">
            <div className="site-footer__col" data-reveal style={delay(0)}>
              <a className="site-footer__brand" href="#top">
                <img
                  className="site-footer__logo-img"
                  src="/assets/img/store/logo-afitria.png"
                  alt=""
                  aria-hidden="true"
                  width={34}
                  height={34}
                />
                <span>Afitria Socks</span>
              </a>
              <p className="site-footer__desc">
                Afitria Socks adalah produsen tangan pertama kaos kaki jempol nilon (varian muslimah
                dewasa, sekolah, pria kantoran, dan motif anak) yang dirajut langsung di pabrik
                sendiri di Babelan, Bekasi — melayani eceran lewat Shopee afitria89 dan partai besar
                langsung dari pengelola.
              </p>
            </div>

            <div className="site-footer__col" data-reveal style={delay(80)}>
              <h3 className="site-footer__heading">Jam Operasional</h3>
              <dl className="site-footer__hours">
                <div className="site-footer__hour-row">
                  <dt>Senin – Sabtu</dt>
                  <dd className="site-footer__hour-open">08.00 – 16.00 WIB</dd>
                </div>
                <div className="site-footer__hour-row">
                  <dt>Minggu &amp; Hari Besar</dt>
                  <dd className="site-footer__hour-closed">Libur (tidak ada pengiriman)</dd>
                </div>
              </dl>
              <div className="site-footer__shipping">
                <p>
                  <strong>(SHOPEE ONLY) Kirim hari yang sama:</strong> pembayaran sebelum pukul{' '}
                  <strong>14.00 WIB</strong> (bila tidak ada halangan).
                </p>
                <p>
                  <strong>Tips ekspedisi:</strong> disarankan memilih layanan{' '}
                  <strong>Reguler / Same Day</strong> bila ingin tiba lebih cepat dibandingkan{' '}
                  <strong>Hemat / Cargo</strong>.
                </p>
              </div>
            </div>

            <div className="site-footer__col" data-reveal style={delay(160)}>
              <h3 className="site-footer__heading">Lokasi</h3>
              <p className="site-footer__desc">
                Workshop Afitria Socks, Babelan, Kabupaten Bekasi, Jawa Barat.
              </p>
              <div className="site-footer__links">
                <a href={site.links.maps} target="_blank" rel="noopener noreferrer">
                  Lihat di Google Maps &rarr;
                </a>
                <a href={site.links.shopee} target="_blank" rel="noopener noreferrer">
                  Etalase Shopee afitria89 &rarr;
                </a>
                <a href={site.links.facebook} target="_blank" rel="noopener noreferrer">
                  Facebook afitriasock &rarr;
                </a>
              </div>
            </div>
          </div>

          <section className="site-footer__privacy" aria-label="Pemberitahuan Privasi">
            <p>
              <strong>{site.footer.privacyTitle}</strong> {site.footer.privacyNotice}
            </p>
          </section>

          <div className="site-footer__bottom">
            <p>&copy; 2026 Afitria Socks. Dibangun oleh Capstone Team A26-CS195.</p>
          </div>
        </div>
      </footer>

      <AssistantWidget open={chatOpen} onOpenChange={setChatOpen} />
    </>
  )
}
