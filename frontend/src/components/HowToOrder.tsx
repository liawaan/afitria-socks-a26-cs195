import type { CSSProperties } from 'react'
import { site } from '../data/site'

interface HowToOrderProps {
  onOpenAi: () => void
}

const delay = (ms: number): CSSProperties => ({ '--reveal-delay': `${ms}ms` }) as CSSProperties

function scrollToLusinan() {
  const target = document.getElementById('form-partai-besar')
  if (!target) return
  const reduceMotion =
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  target.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' })
}

export default function HowToOrder({ onOpenAi }: HowToOrderProps) {
  return (
    <section className="section order-section" id="cara-pemesanan" aria-labelledby="order-h">
      <div className="wrap">
        <div className="order-header" data-reveal style={delay(0)}>
          <h2 id="order-h" className="order-title">
            Cara Pemesanan
          </h2>
          <p className="order-subtitle">
            Pilih jalur pemesanan yang sesuai dengan kebutuhan Anda, eceran maupun partai besar.
          </p>
        </div>

        <div className="order-grid">
          <article className="order-card order-card--accent" data-reveal style={delay(60)}>
            <div className="order-card__head">
              <span className="order-card__pill order-card__pill--accent">Cara 1</span>
              <h3 className="order-card__title">Beli Eceran</h3>
            </div>
            <ol className="order-steps">
              <li>
                <span className="order-step__num">1</span>
                <div className="order-step__body">
                  <span>Kunjungi Shopee Afitria89</span>
                  <a
                    className="order-inline-btn order-inline-btn--shopee"
                    href={site.links.shopee}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="Buka Shopee Afitria89"
                  >
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                      <path
                        d="M6.5 8h11l1.1 12.2a1.5 1.5 0 0 1-1.5 1.6H6.9a1.5 1.5 0 0 1-1.5-1.6L6.5 8Z"
                        stroke="currentColor"
                        strokeWidth="1.9"
                        strokeLinejoin="round"
                      />
                      <path
                        d="M9 8V6.2a3 3 0 0 1 6 0V8"
                        stroke="currentColor"
                        strokeWidth="1.9"
                        strokeLinecap="round"
                      />
                      <path
                        d="M14.2 12.1c-.3-.7-1.1-1.1-2.1-1.1-1.2 0-2 .6-2 1.4 0 .8.7 1.2 2 1.4 1.4.2 2.3.7 2.3 1.8 0 1.1-1 1.9-2.5 1.9-1.3 0-2.2-.5-2.6-1.4"
                        stroke="currentColor"
                        strokeWidth="1.7"
                        strokeLinecap="round"
                      />
                    </svg>
                    Shopee Afitria89
                  </a>
                </div>
              </li>
              <li>
                <span className="order-step__num">2</span>
                <span>Pilih produk yang diinginkan.</span>
              </li>
              <li>
                <span className="order-step__num">3</span>
                <span>Pilih motif / ukuran yang tersedia.</span>
              </li>
              <li>
                <span className="order-step__num">4</span>
                <span>Masukkan jumlah yang ingin dibeli.</span>
              </li>
              <li>
                <span className="order-step__num">5</span>
                <span>Lakukan pembayaran di checkout Shopee.</span>
              </li>
            </ol>
          </article>

          <article className="order-card order-card--accent" data-reveal style={delay(120)}>
            <div className="order-card__head">
              <span className="order-card__pill order-card__pill--accent">Cara 2</span>
              <h3 className="order-card__title">Beli Partai Besar</h3>
            </div>
            <ol className="order-steps">
              <li>
                <span className="order-step__num">1</span>
                <div className="order-step__body">
                  <span>Menuju formulir Pesan Partai Besar</span>
                  <button
                    type="button"
                    className="order-inline-btn order-inline-btn--down"
                    onClick={scrollToLusinan}
                  >
                    Ke Pesan Partai Besar
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                      <path
                        d="M12 5v14m0 0-6-6m6 6 6-6"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </button>
                </div>
              </li>
              <li>
                <span className="order-step__num">2</span>
                <span>Masukkan nama Anda.</span>
              </li>
              <li>
                <span className="order-step__num">3</span>
                <span>Pilih varian yang diinginkan.</span>
              </li>
              <li>
                <span className="order-step__num">4</span>
                <span>Masukkan jumlah barang (dalam lusin).</span>
              </li>
              <li>
                <span className="order-step__num">5</span>
                <span>Centang persetujuan privasi, lalu tekan tombol &ldquo;Kirim&rdquo;.</span>
              </li>
            </ol>
          </article>
        </div>

        <div className="order-ai-bar" data-reveal style={delay(160)}>
          <p className="order-ai-bar__text">
            Punya pertanyaan seputar produk atau pemesanan? <strong>Afitria AI siap bantu!</strong>{' '}
            Klik di sini.
          </p>
          <button
            type="button"
            className="order-ai-shortcut"
            onClick={onOpenAi}
            aria-label="Buka Afitria AI"
          >
            <span className="order-ai-shortcut__icon" aria-hidden="true">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
                <path
                  d="M12 2l2.1 6.1L20 10l-5.9 1.9L12 18l-2.1-6.1L4 10l5.9-1.9L12 2z"
                  fill="currentColor"
                />
                <path
                  d="M19 15l1 3 3 1-3 1-1 3-1-3-3-1 3-1 1-3z"
                  fill="currentColor"
                  opacity="0.85"
                />
              </svg>
            </span>
            Afitria AI
          </button>
        </div>
      </div>
    </section>
  )
}
