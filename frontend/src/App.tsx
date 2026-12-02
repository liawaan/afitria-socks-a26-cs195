import { useState } from 'react'
import AssistantWidget from './components/AssistantWidget'
import WholesaleForm from './components/WholesaleForm'
import { site } from './data/site'

export default function App() {
  const [navOpen, setNavOpen] = useState(false)

  function closeNav() {
    setNavOpen(false)
  }

  return (
    <>
      <header className={navOpen ? 'nav is-open' : 'nav'}>
        <div className="wrap nav__bar">
          <a className="skip-link" href="#main">
            Lewati ke isi
          </a>
          <a className="nav__logo" href="#top" onClick={closeNav}>
            <span className="mark" data-mark="stack" aria-hidden="true" />
            Afitria Socks
          </a>
          <nav className="nav__links" aria-label="Utama">
            <div className="nav__item">
              <a className="nav__link" href="#bukti" onClick={closeNav}>
                Angka
              </a>
            </div>
            <div className="nav__item">
              <a className="nav__link" href="#terlaris" onClick={closeNav}>
                Varian
              </a>
            </div>
            <div className="nav__item">
              <a className="nav__link" href="#cara-pesan" onClick={closeNav}>
                Cara pesan
              </a>
            </div>
            <div className="nav__item">
              <a className="nav__link" href="#asisten" onClick={closeNav}>
                Asisten
              </a>
            </div>
          </nav>
          <div className="nav__actions">
            <a className="btn btn--primary" href="#form-partai-besar" onClick={closeNav}>
              Pesan partai besar
            </a>
          </div>
          <button
            className="nav__toggle"
            type="button"
            aria-expanded={navOpen}
            aria-label="Menu"
            onClick={() => setNavOpen((open) => !open)}
          >
            <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">
              <path
                d="M2 5h14M2 13h14"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
              />
            </svg>
          </button>
        </div>
      </header>

      <main id="main" tabIndex={-1}>
        <section className="hero hero--word" data-enter aria-labelledby="hero-h">
          <div className="wrap">
            <div className="hero-text hero__in">
              <h1 id="hero-h">
                <span className="hero__num">61.514</span>Unit terjual dari satu etalase kaos kaki di
                Babelan.
              </h1>
              <div className="grid hero__foot">
                <div className="span-7">
                  <p className="hero__lead">
                    Dirajut di Babelan, Bekasi, dan dijual lewat Shopee <em>afitria89</em>. Angka
                    itu batas bawah dari 47 listing pada 8 November 2026, “RB+” dibulatkan ke bawah.
                  </p>
                  <div className="btn-row">
                    <a className="btn btn--primary" href="#form-partai-besar">
                      Pesan partai besar
                    </a>
                    <a
                      className="btn btn--secondary"
                      href={site.links.shopee}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      Buka etalase
                    </a>
                  </div>
                </div>
              </div>
              <dl className="hero__facts">
                <div>
                  <dt>Penilaian toko</dt>
                  <dd>4,9 dari 5</dd>
                </div>
                <div>
                  <dt>Ulasan</dt>
                  <dd>26,9 rb</dd>
                </div>
                <div>
                  <dt>Varian terpantau</dt>
                  <dd>47</dd>
                </div>
                <div>
                  <dt>Pengikut</dt>
                  <dd>3,6 rb</dd>
                </div>
              </dl>
            </div>
          </div>
        </section>

        <section className="section" id="bukti" aria-labelledby="bukti-h">
          <div className="wrap grid">
            <div className="span-7">
              <div className="section-head">
                <h2 id="bukti-h">
                  Angka etalase yang bisa diperiksa sendiri.{' '}
                  <span className="muted">Semua berasal dari halaman toko, bukan perkiraan kami.</span>
                </h2>
              </div>
              <ol className="rows rows--spec">
                <li>
                  <span className="rows__name">
                    Unit terjual <small>batas bawah · 45 dari 47 listing</small>
                  </span>
                  <span className="rows__value">lebih dari 61.514</span>
                </li>
                <li>
                  <span className="rows__name">
                    Perkiraan paket terkirim <small>unit dibagi rata-rata 12 pasang per paket</small>
                  </span>
                  <span className="rows__value">sekitar 5.126</span>
                </li>
                <li>
                  <span className="rows__name">Varian di etalase</span>
                  <span className="rows__value">47 terpantau</span>
                </li>
                <li>
                  <span className="rows__name">Harga eceran</span>
                  <span className="rows__value">Rp 2.500 – 72.000</span>
                </li>
              </ol>
            </div>
            <figure className="span-5 start-8">
              <img
                src="/assets/img/store/varian.jpg"
                width={800}
                height={800}
                alt="Gulungan kaos kaki berbagai warna dari etalase Afitria, masing-masing berlabel nama warna"
                loading="lazy"
                decoding="async"
              />
            </figure>
          </div>
        </section>

        <section className="section" id="terlaris" aria-labelledby="terlaris-h">
          <div className="wrap grid">
            <div className="span-7">
              <div className="section-head">
                <h2 id="terlaris-h">
                  Varian yang paling sering keluar.{' '}
                  <span className="muted">Angka terjual per listing, apa adanya.</span>
                </h2>
              </div>
              <ol className="rows">
                <li>
                  <span className="rows__name">
                    Kaos kaki jempol muslimah, 12 pasang, nilon polos
                  </span>
                  <span className="rows__value">10.000 terjual</span>
                </li>
                <li>
                  <span className="rows__name">Kemasan per lusin</span>
                  <span className="rows__value">7.000 terjual</span>
                </li>
                <li>
                  <span className="rows__name">
                    Kaos kaki jempol nilon, 12 pasang, campur motif
                  </span>
                  <span className="rows__value">7.000 terjual</span>
                </li>
                <li>
                  <span className="rows__name">
                    Kaos kaki jempol nilon, 12 pasang, tapak ber-motif
                  </span>
                  <span className="rows__value">5.000 terjual</span>
                </li>
                <li>
                  <span className="rows__name">
                    Kaos kaki jempol nilon, 12 pasang, polos hitam–putih
                  </span>
                  <span className="rows__value">5.000 terjual</span>
                </li>
              </ol>
            </div>
            <figure className="span-5 start-8">
              <img
                src="/assets/img/store/motif.jpg"
                width={800}
                height={800}
                alt="Tiga pasang kaos kaki motif dari etalase Afitria, difoto di atas meja kayu"
                loading="lazy"
                decoding="async"
              />
            </figure>
          </div>
        </section>

        <section
          className="section statement"
          id="transparan"
          data-moment="word-highlight"
          aria-label="Catatan angka"
        >
          <div className="wrap">
            <p className="t-label">Catatan angka</p>
            <p className="mo-wh__text">
              Setiap angka di halaman ini bisa kamu <strong>periksa sendiri</strong> di etalase
              toko. Yang belum bisa dibuktikan, kami tandai, bukan kami sembunyikan.
            </p>
          </div>
        </section>

        <section className="section" id="cara-pesan" aria-labelledby="cara-h">
          <div className="wrap grid">
            <div className="span-7">
              <div className="section-head">
                <h2 id="cara-h">Cara pesan kaos kaki per lusin</h2>
              </div>
              <ol className="rows">
                <li>
                  <span className="rows__name">
                    Sebut jumlah lusin dan warna{' '}
                    <small>lewat formulir partai besar di bawah atau chat Shopee</small>
                  </span>
                  <span className="rows__value">Sen–Sab</span>
                </li>
                <li>
                  <span className="rows__name">
                    Konfirmasi ketersediaan{' '}
                    <small>motif campur berubah tiap minggu; warna polos lebih pasti</small>
                  </span>
                  <span className="rows__value">hari yang sama</span>
                </li>
                <li>
                  <span className="rows__name">
                    Harga dan ongkos dihitung{' '}
                    <small>harga partai berbeda dari harga eceran</small>
                  </span>
                  <span className="rows__value">per lusin</span>
                </li>
                <li>
                  <span className="rows__name">
                    Dikirim dari Babelan{' '}
                    <small>alamat workshop dipakai untuk pengambilan langsung</small>
                  </span>
                  <span className="rows__value">darat / kargo</span>
                </li>
              </ol>
            </div>
            <figure className="span-5 start-8">
              <img
                src="/assets/img/store/lusin.jpg"
                width={800}
                height={800}
                alt="Kaos kaki jempol hitam yang dijual per lusin di etalase Afitria"
                loading="lazy"
                decoding="async"
              />
            </figure>
          </div>
        </section>

        <AssistantWidget />

        <WholesaleForm />
      </main>

      <footer className="footer closing" id="contact" aria-labelledby="close-h">
        <div className="wrap">
          <div className="closing__cta close--type">
            <div className="section-head">
              <h2 id="close-h">Partai besar dihitung per lusin</h2>
              <p>Mulai dari satu lusin. Balasan di jam kerja, Senin–Sabtu 08.00–16.00 WIB.</p>
            </div>
            <a className="btn btn--primary btn--xl btn--wide" href="#form-partai-besar">
              Isi formulir partai besar
              <svg className="m-arrow" viewBox="0 0 12 12" aria-hidden="true">
                <path className="m-arrow__stem" d="M1 6h8" />
                <path className="m-arrow__head" d="M4.5 2.5 8 6l-3.5 3.5" />
              </svg>
            </a>
          </div>
          <div className="closing__links">
            <div className="grid">
              <div className="span-3 stack-4">
                <a className="nav__logo" href="#top">
                  <span className="mark" data-mark="stack" aria-hidden="true" />
                  Afitria Socks
                </a>
                <p className="footer__lede">
                  Kaos kaki jempol nilon, dirajut di Babelan, Kabupaten Bekasi.
                </p>
              </div>
              <div className="span-3 footer__col">
                <h3>Halaman</h3>
                <ul>
                  <li>
                    <a href="#bukti">Angka</a>
                  </li>
                  <li>
                    <a href="#terlaris">Varian</a>
                  </li>
                  <li>
                    <a href="#cara-pesan">Cara pesan</a>
                  </li>
                  <li>
                    <a href="#asisten">Asisten produk</a>
                  </li>
                  <li>
                    <a href="#form-partai-besar">Pesan partai besar</a>
                  </li>
                </ul>
              </div>
              <div className="span-3 footer__col">
                <h3>Belanja</h3>
                <ul>
                  <li>
                    <a href={site.links.shopee} target="_blank" rel="noopener noreferrer">
                      Shopee afitria89
                    </a>
                  </li>
                  <li>
                    <a
                      href="https://www.facebook.com/afitriasock/"
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      Facebook afitriasock
                    </a>
                  </li>
                  <li>
                    <a href="#form-partai-besar">Pesan partai besar</a>
                  </li>
                </ul>
              </div>
              <div className="span-3 footer__col">
                <h3>Lokasi</h3>
                <ul>
                  <li>
                    <a
                      href="https://maps.app.goo.gl/o4pVLV9Bo6DtWJv76"
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      Workshop Babelan
                    </a>
                  </li>
                  <li>
                    <a href="#cara-pesan">Jam buka</a>
                  </li>
                  <li>
                    <a href="#catatan-angka">Catatan angka</a>
                  </li>
                </ul>
              </div>
            </div>
            <div className="footer__legal" id="catatan-angka">
              <span>&copy; 2026 Afitria Socks</span>
              <p className="t-small muted">
                Angka dari 47 listing Shopee, 8 November 2026; “4RB+” dibulatkan ke bawah, jadi
                jumlah aslinya lebih tinggi. Belum terverifikasi: sejak 2016
                <sup className="fact--unverified" data-unverified>
                  *
                </sup>
                , 8 dari 10
                <sup className="fact--unverified" data-unverified>
                  *
                </sup>{' '}
                pembeli kembali, 34
                <sup className="fact--unverified" data-unverified>
                  *
                </sup>{' '}
                provinsi.
              </p>
            </div>
          </div>
        </div>
      </footer>
    </>
  )
}
