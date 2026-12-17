import { useEffect, useMemo, useState } from 'react'
import { FALLBACK_RECOMMENDATIONS, galleryTaglines, resolveProductImage } from '../data/gallery'
import { site } from '../data/site'
import { api } from '../lib/api'
import type { Recommendation, RecommendationsResponse } from '../lib/api'

const ALL_CATEGORY = 'Semua'

function ProductImage({ product }: { product: Recommendation }) {
  const [failed, setFailed] = useState(false)
  const src = resolveProductImage(product)

  if (failed || !src) {
    return (
      <div className="product-card__fallback" role="img" aria-label={product.name}>
        <svg width="32" height="32" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <rect x="3" y="3" width="18" height="18" rx="3" stroke="currentColor" strokeWidth="1.6" />
          <path d="M7 15l3-3 3 3 4-5 2 3" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        <span>{product.category}</span>
      </div>
    )
  }

  return (
    <img
      src={src}
      alt={product.name}
      loading="lazy"
      decoding="async"
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
    />
  )
}

export default function ProductGallery() {
  const [data, setData] = useState<RecommendationsResponse>(FALLBACK_RECOMMENDATIONS)
  const [selectedCategory, setSelectedCategory] = useState<string>(ALL_CATEGORY)

  useEffect(() => {
    let active = true
    api
      .recommendations()
      .then((res) => {
        if (active && Array.isArray(res.recommendations) && res.recommendations.length > 0) {
          setData(res)
        }
      })
      .catch(() => {
        // Keep synced static recommendations fallback if gateway is cold-starting/offline.
      })
    return () => {
      active = false
    }
  }, [])

  const categories = useMemo(() => {
    const unique = Array.from(new Set(data.recommendations.map((item) => item.category)))
    return [ALL_CATEGORY, ...unique]
  }, [data.recommendations])

  const filteredProducts = useMemo(() => {
    if (selectedCategory === ALL_CATEGORY) return data.recommendations
    return data.recommendations.filter((item) => item.category === selectedCategory)
  }, [data.recommendations, selectedCategory])

  return (
    <section className="section gallery-section" id="gallery" aria-labelledby="gallery-h">
      <div className="wrap">
        <div className="gallery-header">
          <h2 id="gallery-h" className="gallery-title">
            Gallery Produk &amp; Rekomendasi
          </h2>
          <p className="gallery-subtitle">
            Pilihan produk kaos kaki unggulan hasil analisis katalog publik Shopee{' '}
            <em>afitria89</em> — lengkap dengan kategori, bahan, ukuran, dan kisaran harga.
          </p>
          <ul className="gallery-taglines" aria-label="Keunggulan produk">
            {galleryTaglines.map((tag) => (
              <li key={tag} className="gallery-tagline">
                <span className="gallery-tagline__dot" aria-hidden="true" />
                {tag}
              </li>
            ))}
          </ul>
        </div>

        <div className="gallery-filters" role="group" aria-label="Filter kategori produk">
          {categories.map((category) => (
            <button
              key={category}
              type="button"
              className="gallery-filter-btn"
              aria-pressed={selectedCategory === category}
              onClick={() => setSelectedCategory(category)}
            >
              {category}
            </button>
          ))}
        </div>

        <div className="gallery-grid">
          {filteredProducts.map((product) => (
            <a
              key={product.id}
              className="product-card"
              href={product.shopee_url}
              target="_blank"
              rel="noopener noreferrer"
            >
              <div className="product-card__media">
                <ProductImage key={resolveProductImage(product)} product={product} />
                {product.badge && <span className="product-card__badge">{product.badge}</span>}
              </div>
              <div className="product-card__body">
                <p className="product-card__category">{product.category}</p>
                <h3 className="product-card__name">{product.name}</h3>
                <p className="product-card__price">{product.price}</p>
                <p className="product-card__specs">
                  Bahan: {product.material} &middot; Ukuran: {product.size_info}
                </p>
                <p className="product-card__reason">{product.reason}</p>
                <div className="product-card__meta">
                  <span className="product-card__rating">
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                      <path d="M12 2.5l2.9 5.9 6.5.9-4.7 4.6 1.1 6.5L12 17.3l-5.8 3.1 1.1-6.5-4.7-4.6 6.5-.9L12 2.5z" />
                    </svg>
                    {product.rating.toFixed(1)}
                  </span>
                  <span className="product-card__sold">{product.sold} terjual</span>
                </div>
              </div>
            </a>
          ))}
        </div>

        <div className="ds-insights" id="spesifikasi" aria-labelledby="insights-h">
          <div className="ds-insights__head">
            <h3 id="insights-h" className="ds-insights__title">
              Ringkasan Analisis Katalog &amp; Spesifikasi (Tim Data Science)
            </h3>
            <p className="ds-insights__source">
              Sumber: {data.source} (diperbarui {data.generatedAt})
            </p>
          </div>
          <div className="ds-insights__grid">
            {data.insights.map((insight) => (
              <article key={insight.title} className="ds-insight-card">
                <h4>{insight.title}</h4>
                <p>{insight.description}</p>
              </article>
            ))}
          </div>
        </div>

        <div className="gallery-footer">
          <p className="gallery-footer__text">Produk lebih lengkapnya, klik di sini</p>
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
