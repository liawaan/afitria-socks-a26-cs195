import type { CSSProperties } from 'react'
import { galleryProducts, galleryTaglines } from '../data/gallery'
import { site } from '../data/site'

const delay = (ms: number): CSSProperties => ({ '--reveal-delay': `${ms}ms` }) as CSSProperties

export default function ProductGallery() {
  return (
    <section className="section gallery-section" id="gallery" aria-labelledby="gallery-h">
      <div className="wrap">
        <div className="gallery-header" data-reveal style={delay(0)}>
          <h2 id="gallery-h" className="gallery-title">
            Gallery Produk
          </h2>
          <ul className="gallery-taglines" aria-label="Keunggulan produk">
            {galleryTaglines.map((tag) => (
              <li key={tag} className="gallery-tagline">
                <span className="gallery-tagline__dot" aria-hidden="true" />
                {tag}
              </li>
            ))}
          </ul>
        </div>

        <div className="gallery-grid">
          {galleryProducts.map((product, index) => (
            <a
              key={product.id}
              className="product-card"
              href={product.shopeeUrl}
              target="_blank"
              rel="noopener noreferrer"
              data-reveal="scale"
              style={delay((index % 4) * 70)}
            >
              <div className="product-card__media">
                <img
                  src={product.image}
                  alt={product.name}
                  loading="lazy"
                  decoding="async"
                />
              </div>
              <div className="product-card__body">
                <h3 className="product-card__name">{product.name}</h3>
                <div className="product-card__meta">
                  <span className="product-card__rating">
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                      <path d="M12 2.5l2.9 5.9 6.5.9-4.7 4.6 1.1 6.5L12 17.3l-5.8 3.1 1.1-6.5-4.7-4.6 6.5-.9L12 2.5z" />
                    </svg>
                    {product.rating}
                  </span>
                  <span className="product-card__sold">{product.sold}</span>
                </div>
              </div>
            </a>
          ))}
        </div>

        <div className="gallery-footer" data-reveal style={delay(120)}>
          <p className="gallery-footer__text">Produk lebih lengkapnya, klik disini</p>
          <a
            className="btn btn--primary gallery-shopee-btn"
            href={site.links.shopee}
            target="_blank"
            rel="noopener noreferrer"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path
                d="M6.5 8h11l1.1 12.2a1.5 1.5 0 0 1-1.5 1.6H6.9a1.5 1.5 0 0 1-1.5-1.6L6.5 8Z"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinejoin="round"
              />
              <path
                d="M9 8V6.2a3 3 0 0 1 6 0V8"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
              />
              <path
                d="M14.2 12.1c-.3-.7-1.1-1.1-2.1-1.1-1.2 0-2 .6-2 1.4 0 .8.7 1.2 2 1.4 1.4.2 2.3.7 2.3 1.8 0 1.1-1 1.9-2.5 1.9-1.3 0-2.2-.5-2.6-1.4"
                stroke="currentColor"
                strokeWidth="1.7"
                strokeLinecap="round"
              />
            </svg>
            Shopee afitria89
          </a>
        </div>
      </div>
    </section>
  )
}
