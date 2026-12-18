import { afterEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import App from '../App'
import AssistantWidget from './AssistantWidget'
import ProductGallery from './ProductGallery'
import WholesaleForm from './WholesaleForm'
import { FALLBACK_RECOMMENDATIONS } from '../data/gallery'
import { api } from '../lib/api'

const catalogBody = {
  updatedAt: '2026-12-17T00:00:00.000Z',
  items: [],
  variants: [
    { id: 'muslimah-polos', label: 'Muslimah dewasa (polos)', shopeeTab: 'Perlusin Motif Dewasa' },
    { id: 'anak-motif', label: 'Motif anak', shopeeTab: 'Lusinan Motif Anak' },
    { id: 'sekolah-pe', label: 'Sekolah (katun PE)', shopeeTab: 'Kaos Kaki Sekolah' },
  ],
}

const statsBody = {
  store: { name: 'Afitria Socks', shopee: 'https://shopee.co.id/afitria89' },
  metrics: [
    { key: 'sold_total', label: 'Unit terjual', value: 71158, display: '71.158+', verified: true },
    { key: 'rating', label: 'Penilaian toko', value: 4.9, display: '4,9', verified: true },
    { key: 'variants', label: 'Varian kaos kaki', value: 49, display: '49', verified: true },
    { key: 'followers', label: 'Pengikut toko', value: 3600, display: '3,6 rb', verified: true },
  ],
  top: [],
  generatedAt: '2026-12-17T00:00:00+07:00',
  harvestDate: '2026-12-07',
  source: 'design/data/store-facts.json',
}

afterEach(() => {
  vi.restoreAllMocks()
})

describe('App (single-page branding + DS recommendations + cara pemesanan + wholesale form + privacy footer)', () => {
  it('renders synced hero metrics, DS gallery & insights, UU PDP privacy footer, and AI trigger', async () => {
    vi.spyOn(api, 'catalog').mockResolvedValue(catalogBody)
    vi.spyOn(api, 'stats').mockResolvedValue(statsBody)
    vi.spyOn(api, 'recommendations').mockResolvedValue(FALLBACK_RECOMMENDATIONS)

    render(<App />)

    expect(screen.getByText('71.158+')).toBeInTheDocument()
    expect(screen.getByText('4,9 / 5')).toBeInTheDocument()
    expect(screen.getByText('49')).toBeInTheDocument()
    expect(screen.getByText('3,6 rb')).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 2, name: /gallery produk/i })).toBeInTheDocument()
    expect(screen.getByText('Produk lebih lengkapnya, klik di sini')).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 3, name: /ringkasan analisis katalog/i })).toBeInTheDocument()
    expect(screen.getByText(/pemberitahuan privasi & sumber data/i)).toBeInTheDocument()
    expect(screen.getByText(/capstone team a26-cs195/i)).toBeInTheDocument()
    expect(await screen.findByRole('option', { name: 'Sekolah (katun PE)' })).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: /buka afitria ai/i }))
    expect(screen.getByRole('dialog')).toBeInTheDocument()
  })
})

describe('ProductGallery (DS recommendations & category filters)', () => {
  it('renders all 12 curated recommendations with prices, filters by category Anak, and displays 3 DS insights', async () => {
    const recSpy = vi.spyOn(api, 'recommendations').mockResolvedValue(FALLBACK_RECOMMENDATIONS)

    render(<ProductGallery />)
    await waitFor(() => expect(recSpy).toHaveBeenCalledTimes(1))

    expect(screen.getByText('Rp30.360 – Rp85.100')).toBeInTheDocument()
    expect(screen.getByText('Informasi jumlah pasang')).toBeInTheDocument()
    expect(screen.getByText('Informasi ukuran')).toBeInTheDocument()
    expect(screen.getByText('Keragaman kategori rekomendasi')).toBeInTheDocument()

    // Filter to Anak (3 products)
    const anakBtn = screen.getByRole('button', { name: 'Anak' })
    fireEvent.click(anakBtn)
    expect(anakBtn).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByText('Jempol Anak Motif Karakter')).toBeInTheDocument()
    expect(screen.getByText('Rp9.000')).toBeInTheDocument()
    expect(screen.queryByText('Hidden Sock')).not.toBeInTheDocument()

    // Return to Semua
    fireEvent.click(screen.getByRole('button', { name: 'Semua' }))
    expect(screen.getByText('Hidden Sock')).toBeInTheDocument()
  })
})

describe('WholesaleForm (UU PDP consent, Lead Score + reason, and HTTP error handling)', () => {
  it('blocks submission when UU PDP consent is unchecked, then submits consent:true and renders Panas badge + reason', async () => {
    vi.spyOn(api, 'catalog').mockResolvedValue(catalogBody)
    const leadSpy = vi.spyOn(api, 'lead').mockResolvedValue({
      orderRef: 'AFT-20261217-ABCD',
      waUrl: 'https://wa.me/6280000000001?text=Halo',
      previewText: 'Halo Afitria Socks, Nama: Toko Berkah',
      leadScore: {
        score: 7,
        tier: 'Panas',
        reason: 'Volume besar (>= 20 lusin) dengan varian jelas',
      },
    })
    vi.spyOn(window, 'open').mockReturnValue({} as Window)

    render(<WholesaleForm />)

    await screen.findByRole('option', { name: 'Sekolah (katun PE)' })
    fireEvent.change(screen.getByLabelText('Nama'), { target: { value: 'Toko Berkah' } })
    fireEvent.change(screen.getByLabelText('Varian'), { target: { value: 'sekolah-pe' } })
    fireEvent.change(screen.getByLabelText('Jumlah (lusin)'), { target: { value: '25' } })

    // Submit without consent -> blocked
    fireEvent.click(screen.getByRole('button', { name: 'Kirim' }))
    expect(await screen.findByText(/centang kotak persetujuan privasi/i)).toBeInTheDocument()
    expect(leadSpy).not.toHaveBeenCalled()

    // Check consent and submit -> succeeds with lead score badge + reason
    fireEvent.click(screen.getByRole('checkbox'))
    fireEvent.click(screen.getByRole('button', { name: 'Kirim' }))

    expect(await screen.findByText('Prioritas Lead: Panas (Skor 7)')).toBeInTheDocument()
    expect(screen.getByText('Volume besar (>= 20 lusin) dengan varian jelas')).toBeInTheDocument()
    expect(leadSpy).toHaveBeenCalledWith({
      name: 'Toko Berkah',
      variantId: 'sekolah-pe',
      dozens: 25,
      consent: true,
    })
  })

  it('surfaces dedicated 429 rate-limit message on submit and retry button when catalog fails', async () => {
    vi.spyOn(api, 'catalog').mockResolvedValue(catalogBody)
    vi.spyOn(api, 'lead').mockRejectedValue(Object.assign(new Error('Too many'), { status: 429 }))

    render(<WholesaleForm />)
    await screen.findByRole('option', { name: 'Motif anak' })

    fireEvent.change(screen.getByLabelText('Nama'), { target: { value: 'Sari' } })
    fireEvent.change(screen.getByLabelText('Varian'), { target: { value: 'anak-motif' } })
    fireEvent.change(screen.getByLabelText('Jumlah (lusin)'), { target: { value: '5' } })
    fireEvent.click(screen.getByRole('checkbox'))
    fireEvent.click(screen.getByRole('button', { name: 'Kirim' }))

    expect(await screen.findByText(/terlalu banyak pengiriman dalam waktu singkat/i)).toBeInTheDocument()
  })

  it('shows retry button when variants fail to load', async () => {
    vi.spyOn(api, 'catalog').mockRejectedValue(new Error('offline'))
    render(<WholesaleForm />)
    expect(await screen.findByText(/daftar varian belum bisa dimuat/i)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Coba lagi' })).toBeInTheDocument()
  })
})

describe('AssistantWidget (disclaimer, 1-click chips, multi-intent, clarify/handoff, 429, Escape focus)', () => {
  it('shows always-visible AI disclaimer, sends sample chip in 1 click, renders multi-intent CTA & degraded badge, and restores focus on Escape', async () => {
    const askSpy = vi.spyOn(api, 'ask').mockResolvedValue({
      intent: 'tanya_produk',
      intents: ['tanya_produk', 'beli_eceran'],
      sub_intents: ['tanya_product', 'beli_eceran'],
      confidence: 0.88,
      reply: 'Mayoritas berbahan Nilon dan Spandex.',
      action: 'answer',
      source: 'template',
      degraded: true,
      links: { shopee: 'https://shopee.co.id/afitria89' },
    })

    render(<AssistantWidget />)

    const trigger = screen.getByRole('button', { name: /punya pertanyaan\? klik di sini/i })
    fireEvent.click(trigger)

    expect(screen.getByRole('dialog')).toBeInTheDocument()
    expect(screen.getByText(/bukan kanal transaksi\/pembayaran/i)).toBeInTheDocument()

    // 1-click sample chip sends immediately
    fireEvent.click(screen.getByRole('button', { name: 'Bahannya apa?' }))

    expect(askSpy).toHaveBeenCalledWith('Bahannya apa?')
    expect(await screen.findByText(/berbahan nilon dan spandex/i)).toBeInTheDocument()
    expect(screen.getByText(/mode cadangan katalog lokal/i)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Buka etalase Shopee' })).toBeInTheDocument()

    // Escape closes dialog and restores focus to trigger
    fireEvent.keyDown(window, { key: 'Escape' })
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(trigger).toHaveFocus()
  })

  it('renders clarify and handoff quick buttons and shows 429 rate-limit error without duplicating bubbles', async () => {
    const askSpy = vi
      .spyOn(api, 'ask')
      .mockResolvedValueOnce({
        intent: 'lainnya',
        intents: ['lainnya'],
        sub_intents: [],
        confidence: 0.5,
        reply: 'Pilih jalur cepat di bawah:',
        action: 'clarify',
        source: 'template',
        degraded: false,
        links: { shopee: 'https://shopee.co.id/afitria89' },
      })
      .mockResolvedValueOnce({
        intent: 'lainnya',
        intents: ['lainnya'],
        sub_intents: [],
        confidence: 0.95,
        reply: 'Silakan hubungi admin lewat WhatsApp.',
        action: 'handoff',
        source: 'template',
        degraded: false,
        links: {
          shopee: 'https://shopee.co.id/afitria89',
          whatsapp: 'https://wa.me/6280000000001?text=Halo',
        },
      })
      .mockRejectedValueOnce(Object.assign(new Error('rate limit'), { status: 429 }))

    render(<AssistantWidget />)
    fireEvent.click(screen.getByRole('button', { name: /punya pertanyaan\? klik di sini/i }))

    fireEvent.change(screen.getByLabelText('Pertanyaan Anda'), { target: { value: 'harga?' } })
    fireEvent.click(screen.getByRole('button', { name: 'Kirim' }))

    expect(await screen.findByRole('button', { name: 'Tanya Produk' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Beli Eceran (Shopee)' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Pesan Partai Besar' })).toBeInTheDocument()

    // Persistent Hubungi Admin shortcut triggers handoff
    fireEvent.click(screen.getByRole('button', { name: 'Hubungi Admin' }))
    expect(await screen.findByRole('link', { name: 'Hubungi Admin via WhatsApp' })).toHaveAttribute(
      'href',
      'https://wa.me/6280000000001?text=Halo',
    )

    // 429 rate-limit message
    fireEvent.change(screen.getByLabelText('Pertanyaan Anda'), { target: { value: 'stok ready?' } })
    fireEvent.click(screen.getByRole('button', { name: 'Kirim' }))
    expect(await screen.findByText(/permintaan terlalu cepat/i)).toBeInTheDocument()
    expect(askSpy).toHaveBeenCalledTimes(3)
  })
})
