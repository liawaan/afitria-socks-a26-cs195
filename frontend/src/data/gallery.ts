import staticRecommendations from './recommendations.json'
import type { CatalogInsight, Recommendation, RecommendationsResponse } from '../lib/api'

export const galleryTaglines = ['Bahan adem', 'Ukuran variatif', 'Desain trendy'] as const

export const LOCAL_PRODUCT_IMAGES: Record<string, string> = {
  '23021811312': '/assets/img/products/01-jempol-polos-coksu.webp',
  '5500247640': '/assets/img/products/04-anak-motif-karakter.webp',
  '16456093028': '/assets/img/products/05-mensock-kantoran.webp',
  '17402777877': '/assets/img/products/06-sekolah-putih-hitam.webp',
}

export const FALLBACK_RECOMMENDATIONS: RecommendationsResponse = {
  generatedAt: staticRecommendations.generated_at,
  source: staticRecommendations.source,
  insights: staticRecommendations.insights as CatalogInsight[],
  recommendations: staticRecommendations.recommendations as Recommendation[],
}

export function resolveProductImage(product: Recommendation): string {
  return LOCAL_PRODUCT_IMAGES[product.id] ?? product.image
}
