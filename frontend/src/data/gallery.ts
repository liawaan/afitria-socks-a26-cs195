export interface GalleryProduct {
  id: string
  /** Nama produk yang tampil di bawah gambar */
  name: string
  /** Path gambar di folder frontend/public/assets/img/products/ */
  image: string
  /** Harga tampil (contoh: "Rp30.096") */
  price: string
  /** Rating produk (contoh: "4.9") */
  rating: string
  /** Jumlah terjual (contoh: "1RB+ Terjual/Bln" atau "244 Terjual/Bln") */
  sold: string
  /** Tautan langsung ke halaman produk di Shopee (ganti satu per satu sesuai produk) */
  shopeeUrl: string
}

/**
 * Daftar produk untuk section "Gallery Produk" (susunan 4 kolom di desktop).
 * - Edit `name`, `price`, `rating`, `sold`, dan `shopeeUrl` untuk masing-masing produk di sini.
 * - Untuk menambah hingga 16 produk (4x4), tambahkan gambar baru ke `frontend/public/assets/img/products/`
 *   lalu tambahkan objek baru ke array `galleryProducts` di bawah ini.
 */
export const galleryTaglines = ['Bahan adem', 'Ukuran variatif', 'Desain trendy'] as const

export const galleryProducts: GalleryProduct[] = [
  {
    id: 'jempol-polos-coksu',
    name: 'Kaos Kaki Jempol Muslimah Nilon Polos Coksu',
    image: '/assets/img/products/01-jempol-polos-coksu.webp',
    price: 'Rp30.096',
    rating: '4.9',
    sold: '10RB+ Terjual',
    shopeeUrl: 'https://shopee.co.id/Afitria-12-pasang-Kaos-Kaki-Jempol-Muslimah-Nylon-Polos-COKSU-Tapak-S-M-L-XL-nilonjariKrem-ademlembutlenturelastis-pelengkaphijabsyari-travelhajuumroh-penutupaurataorot-i.132193950.23021811312?extraParams=%7B%22display_model_id%22%3A293061257592%2C%22model_selection_logic%22%3A3%7D&image_ids=id-11134201-81ztg-msaq5waabcw841',
  },
  {
    id: 'jempol-polos-hitam',
    name: 'Kaos Kaki Jempol Muslimah Nilon Polos Hitam',
    image: '/assets/img/products/02-jempol-polos-hitam.webp',
    price: 'Rp30.880',
    rating: '4.9',
    sold: '4RB+ Terjual',
    shopeeUrl: 'https://shopee.co.id/Afitria-12-Pasang-Kaos-kaki-Jempol-Muslimah-Nylon-Polos-Hitam-S-M-L-XL-long-jarinilon-ademlembut-lenturelastis-pelengkapsyari-i.132193950.28077586775?extraParams=%7B%22display_model_id%22%3A400742176721%2C%22model_selection_logic%22%3A3%7D&image_ids=id-11134207-822wi-mmp90iuf0cu9c1',
  },
  {
    id: 'jempol-sekolah-putih-tapak',
    name: 'Kaos Kaki Jempol Sekolah Putih Tapak Hitam',
    image: '/assets/img/products/03-jempol-sekolah-putih-tapak.webp',
    price: 'Rp29.260',
    rating: '5.0',
    sold: '1RB+ Terjual',
    shopeeUrl: 'https://shopee.co.id/Afitria-12-Pasang-kaos-kaki-Jempol-Nylon-polos-Putih-Telapak-No-tapak-S-M-L-XL-long-nilon-jari-bisa-untuk-sekolah-ademlembutlenturelastis-paskibra-i.132193950.45050853446?extraParams=%7B%22display_model_id%22%3A405742250606%2C%22model_selection_logic%22%3A3%7D&image_ids=id-11134207-822wq-mmoq7ripvc3oc0',
  },
  {
    id: 'anak-motif-karakter',
    name: 'Kaos Kaki Jempol Anak Motif Karakter',
    image: '/assets/img/products/04-anak-motif-karakter.webp',
    price: 'Rp25.000',
    rating: '4.9',
    sold: '500+ Terjual',
    shopeeUrl: 'https://shopee.co.id/PerPasang-Kaos-Kaki-Jempol-Nilon-Anak-motif-Karakter-lucu-i.132193950.5500247640?extraParams=%7B%22display_model_id%22%3A282521273400%2C%22model_selection_logic%22%3A3%7D&image_ids=08dbcbc75a2b93c042167de624f658e7',
  },
  {
    id: 'mensock-kantoran',
    name: 'Kaos Kaki Pria Kantoran',
    image: '/assets/img/products/05-mensock-kantoran.webp',
    price: 'Rp32.000',
    rating: '4.9',
    sold: '500+ Terjual',
    shopeeUrl: 'https://shopee.co.id/Afitria-12-Pasang-Kaos-Kaki-pria-kantoran-katun-pe-mensock-cowo-kasua-casual-i.132193950.16456093028?extraParams=%7B%22display_model_id%22%3A267533740391%2C%22model_selection_logic%22%3A3%7D&image_ids=id-11134207-7r98u-luzsozyng98w00',
  },
  {
    id: 'sekolah-putih-hitam',
    name: 'Kaos Kaki Sekolah Putih & Hitam',
    image: '/assets/img/products/06-sekolah-putih-hitam.webp',
    price: 'Rp28.500',
    rating: '5.0',
    sold: '2RB+ Terjual',
    shopeeUrl: 'https://shopee.co.id/12-Pasang-Kaos-Kaki-Sekolah-Adem-Nyaman-(PE)-i.132193950.17402777877?extraParams=%7B%22display_model_id%22%3A370777018515%2C%22model_selection_logic%22%3A3%7D&image_ids=id-11134207-7r98u-lorxquri010j97',
  },
  {
    id: 'jempol-tapak-motif',
    name: 'Kaos Kaki Jempol Muslimah Nilon Tapak Bermotif Coksu',
    image: '/assets/img/products/07-jempol-tapak-motif.webp',
    price: 'Rp37.115',
    rating: '5.0',
    sold: '500+ Terjual',
    shopeeUrl: 'https://shopee.co.id/Afitria-Lusinan-Kaos-kaki-jempol-nilon-Muslimah-Polos-Coksu-Tapak-Motif-L-Jarinylonspnilonjari-ademlembutlenturelastis-polosmotif-pelengkap-hijab-syari-travel-haji-umroh-penutup-aurat-aorot-produsen-kaos-kaki-bekasi-i.132193950.2030794202?extraParams=%7B%22display_model_id%22%3A425776917011%2C%22model_selection_logic%22%3A3%7D&image_ids=id-11134207-822wh-mmy5g0owg74549',
  },
  {
    id: 'jempol-tapak-hitam-coksu',
    name: 'Kaos Kaki Jempol Muslimah Tapak Hitam Coksu',
    image: '/assets/img/products/08-jempol-tapak-hitam-coksu.webp',
    price: 'Rp31.488',
    rating: '4.9',
    sold: '10RB+ Terjual',
    shopeeUrl: 'https://shopee.co.id/Afitria-12-pasang-Kaos-Kaki-Jempol-Muslimah-Nylon-Polos-COKSU-Tapak-S-M-L-XL-nilonjariKrem-ademlembutlenturelastis-pelengkaphijabsyari-travelhajuumroh-penutupaurataorot-i.132193950.23021811312?extraParams=%7B%22display_model_id%22%3A293061257592%2C%22model_selection_logic%22%3A3%7D&image_ids=id-11134201-81ztg-msaq5waabcw841',
  },
]
