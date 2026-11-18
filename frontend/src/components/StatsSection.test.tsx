import { afterEach, describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import StatsSection from './StatsSection'

const statsBody = {
  store: { name: 'Afitria Socks', shopee: 'https://shopee.co.id/afitria89' },
  metrics: [
    { key: 'sold_total', label: 'Unit terjual', value: 61514, display: '61.514', note: 'batas bawah', verified: true },
    { key: 'rating', label: 'Penilaian', value: 4.9, display: '4,9', note: 'dari 26,9 rb ulasan', verified: true },
    { key: 'followers', label: 'Pengikut', value: 3600, display: '3,6 rb', note: '', verified: true },
    { key: 'variants', label: 'Varian terpantau', value: 47, display: '47', note: '', verified: true },
    { key: 'since', label: 'Berdiri sejak', value: 2016, display: '2016', note: 'belum terverifikasi', verified: false },
  ],
  top: [],
  generatedAt: '2026-11-18T09:49:28+07:00',
  harvestDate: '2026-11-08',
  source: 'design/data/store-facts.json',
}

function jsonResponse(body: unknown) {
  return { ok: true, status: 200, json: async () => body } as unknown as Response
}

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('StatsSection', () => {
  it('menampilkan angka toko dari endpoint dan menyebut sumbernya', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(jsonResponse(statsBody)))

    render(<StatsSection />)

    expect(await screen.findByText('61.514')).toBeInTheDocument()
    expect(screen.getByText('4,9')).toBeInTheDocument()
    expect(screen.getByText('3,6 rb')).toBeInTheDocument()
    expect(screen.getByText('47')).toBeInTheDocument()
    expect(screen.getByText(/design\/data\/store-facts\.json/)).toBeInTheDocument()
    expect(screen.getByText(/8 November 2026/)).toBeInTheDocument()
  })

  it('memisahkan angka yang belum terverifikasi dan menyebutnya', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(jsonResponse(statsBody)))

    render(<StatsSection />)

    expect(await screen.findByText('2016')).toBeInTheDocument()
    expect(screen.getByText(/belum terverifikasi/i)).toBeInTheDocument()
  })

  it('menampilkan pesan yang jelas saat angka gagal dimuat', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('offline')))

    render(<StatsSection />)

    expect(await screen.findByText(/gagal dimuat/i)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /coba lagi/i })).toBeInTheDocument()
  })
})
