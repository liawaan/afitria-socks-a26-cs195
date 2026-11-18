import AssistantWidget from './components/AssistantWidget'
import CatalogSection from './components/CatalogSection'
import MobileCta from './components/MobileCta'
import StatsSection from './components/StatsSection'
import WholesaleForm from './components/WholesaleForm'
import { site } from './data/site'

export default function App() {
  const [address, , wholesaleChannel, openingHours] = site.profil.facts

  return (
    <>
      <a className="skip-link" href="#isi">
        {site.nav.skip}
      </a>

      <header className="border-b border-line">
        <div className="page flex flex-wrap items-center justify-between gap-x-6 gap-y-3 py-4">
          <div className="min-w-0">
            <a className="wordmark inline-flex min-h-[44px] items-center" href="#beranda">
              {site.brand}
            </a>
            <p className="mt-1 text-sm text-muted">{site.tagline}</p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <a className="btn btn-secondary" href="/profil/" rel="noopener">
              {site.nav.story}
            </a>
            <a className="btn btn-primary" href="#form-partai-besar">
              {site.nav.cta}
            </a>
          </div>
        </div>
      </header>

      <main id="isi" tabIndex={-1}>
        <section id="beranda" className="scroll-mt-4 pb-16 pt-12 sm:pb-24 sm:pt-16">
          <div className="page grid gap-10 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:gap-16">
            <div className="min-w-0">
              <h1 className="text-display-s">{site.hero.headline}</h1>
              <p className="mt-5 max-w-[58ch] text-md text-muted">{site.hero.sub}</p>
              <div className="mt-8 flex flex-wrap items-center gap-3">
                <a className="btn btn-primary" href="#form-partai-besar">
                  {site.hero.primaryCta}
                </a>
                <a
                  className="btn btn-quiet"
                  href={site.links.shopee}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {site.hero.secondaryCta}
                </a>
              </div>
            </div>

            <div className="min-w-0 self-start">
              <nav className="rule-heading" aria-labelledby="isi-halaman-label">
                <h2 className="text-md" id="isi-halaman-label">
                  {site.hero.contentsLabel}
                </h2>
                <ul className="mt-2 divide-y divide-line border-b border-line">
                  {site.hero.contents.map((entry) => (
                    <li key={entry.href}>
                      <a className="link inline-flex min-h-[44px] items-center" href={entry.href}>
                        {entry.label}
                      </a>
                    </li>
                  ))}
                </ul>
              </nav>
              <p className="mt-5 text-sm">{site.hero.proof}</p>
              <p className="mt-1 text-sm text-muted">{site.hero.proofSource}</p>
            </div>
          </div>
        </section>

        <section id="profil" className="scroll-mt-4 border-t border-line py-14 sm:py-20">
          <div className="page grid gap-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-16">
            <dl className="min-w-0 divide-y divide-line border-y border-line">
              {site.profil.facts.map((fact) => (
                <div key={fact.label} className="py-4">
                  <dt className="text-sm text-muted">{fact.label}</dt>
                  <dd className="mt-1">{fact.value}</dd>
                </div>
              ))}
            </dl>
            <div className="min-w-0">
              <h2 className="text-display-s">{site.profil.title}</h2>
              {site.profil.paragraphs.map((paragraph) => (
                <p key={paragraph} className="mt-4 max-w-[65ch]">
                  {paragraph}
                </p>
              ))}
              <p className="mt-6 max-w-[65ch] text-sm text-muted">{site.profil.sourceNote}</p>
            </div>
          </div>
        </section>

        <CatalogSection />

        <StatsSection />

        <section id="spesifikasi" className="scroll-mt-4 border-t border-line py-14 sm:py-20">
          <div className="page">
            <h2 className="text-display-s">{site.spesifikasi.title}</h2>
            <div className="mt-6 grid gap-10 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:gap-16">
              <div className="min-w-0">
                <p className="max-w-[60ch]">{site.spesifikasi.status}</p>
                <p className="mt-4 max-w-[60ch] text-sm text-muted">{site.spesifikasi.note}</p>
                <a className="btn btn-quiet mt-6" href="#asisten">
                  {site.spesifikasi.cta}
                </a>
              </div>
              <dl className="min-w-0 self-start divide-y divide-line border-y border-line">
                {site.spesifikasi.rows.map((row) => (
                  <div key={row.label} className="flex flex-wrap justify-between gap-x-6 py-3">
                    <dt className="text-sm text-muted">{row.label}</dt>
                    <dd className="text-sm">{row.value}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </div>
        </section>

        <AssistantWidget />

        <WholesaleForm />
      </main>

      <footer className="border-t-2 border-ink bg-paper-2">
        <div className="page grid gap-8 pt-12 pb-28 md:pb-12 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:gap-16">
          <div className="min-w-0">
            <p className="wordmark">{site.brand}</p>
            <p className="mt-2 max-w-[60ch] text-sm text-muted">{site.footer.sourceNote}</p>
            <p className="mt-2 max-w-[60ch] text-sm text-muted">{site.footer.rights}</p>
          </div>
          <dl className="min-w-0 grid gap-3 text-sm">
            <div>
              <dt className="text-muted">{site.footer.addressTitle}</dt>
              <dd className="mt-1">{address.value}</dd>
            </div>
            <div>
              <dt className="text-muted">{site.footer.contactTitle}</dt>
              <dd className="mt-1">
                <a
                  className="link inline-flex min-h-[44px] items-center whitespace-nowrap"
                  href={site.links.shopee}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {site.footer.shopeeLabel}
                </a>
                <span className="block">{wholesaleChannel.value}</span>
                <span className="mt-1 block">{openingHours.value}</span>
              </dd>
            </div>
          </dl>
        </div>
      </footer>

      <MobileCta />
    </>
  )
}
