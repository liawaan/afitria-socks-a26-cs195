/**
 * Seluruh salinan teks antarmuka, pemberitahuan privasi UU PDP No. 27/2022,
 * dan disclaimer batasan asisten AI dipusatkan di sini.
 * Sumber klaim toko: docs/DATA-SOURCES.md & data/products.csv.
 */
export const site = {
  brand: 'Afitria Socks',
  tagline: 'Produsen kaos kaki jempol nilon di Babelan, Bekasi',
  links: {
    shopee: 'https://shopee.co.id/afitria89',
    maps: 'https://maps.app.goo.gl/o4pVLV9Bo6DtWJv76',
    facebook: 'https://www.facebook.com/afitriasock/',
  },
  heroDefaults: {
    soldTotal: '71.158+',
    rating: '4,9 / 5',
    variants: '49',
    followers: '3,6 rb',
  },
  asisten: {
    title: 'Afitria AI',
    subtitle: 'Asisten informasi produk',
    disclaimer:
      'Info merujuk katalog publik Shopee afitria89; stok & harga dapat berubah. Bukan kanal transaksi/pembayaran—jangan masukkan data sensitif (no. HP/NIK).',
    adminShortcut: 'Hubungi Admin',
    placeholder: 'Contoh: bahannya nilon?',
    send: 'Kirim',
    loading: 'Sedang memproses…',
    errorPrefix: 'Asisten sedang tidak bisa dihubungi.',
    errorRateLimit: 'Permintaan terlalu cepat. Mohon tunggu sebentar lalu coba lagi.',
    errorInvalid: 'Pertanyaan belum valid (maksimal 300 karakter). Silakan periksa kembali.',
    degradedBadge: 'Mode cadangan katalog lokal',
    retry: 'Coba lagi',
    inputLabel: 'Pertanyaan Anda',
    transcriptLabel: 'Percakapan dengan Afitria AI',
    youLabel: 'Anda',
    assistantLabel: 'Afitria AI',
    sampleLabel: 'Contoh pertanyaan (klik untuk langsung kirim)',
    sampleQuestions: ['Bahannya apa?', 'Bisa kirim hari ini?', 'Saya mau pesan 20 lusin'],
    actionShopee: 'Buka etalase Shopee',
    actionForm: 'Isi formulir partai besar',
    actionSpecs: 'Tanya spesifikasi produk',
    actionClarifyProduct: 'Tanya Produk',
    actionClarifyShopee: 'Beli Eceran (Shopee)',
    actionClarifyWholesale: 'Pesan Partai Besar',
    actionHandoffWa: 'Hubungi Admin via WhatsApp',
    actionHandoffFallback: 'Isi Form Hubungi Pengelola',
    handoffHours: 'Jam layanan: Senin–Sabtu, 08.00–16.00 WIB',
  },
  form: {
    title: 'Pesan Partai Besar',
    nameLabel: 'Nama',
    variantLabel: 'Varian',
    variantPlaceholder: 'Pilih varian',
    dozensLabel: 'Jumlah (lusin)',
    submitting: 'Menyiapkan pesan…',
    previewLabel: 'Pratinjau pesan',
    previewEmpty: 'Pratinjau pesan akan muncul di sini setelah formulir dikirim.',
    copyFallback: 'Salin pesan',
    copied: 'Pesan disalin.',
    copyManualHint: 'Pesan belum bisa disalin otomatis. Pilih teks pratinjau lalu salin manual.',
    statusReady: 'Pesan disiapkan. Jika WhatsApp tidak terbuka, salin pesannya atau klik Buka WhatsApp.',
    openBlocked:
      'Jendela WhatsApp tidak terbuka otomatis. Salin pesan di bawah atau klik tombol Buka WhatsApp.',
    orderRefLabel: 'Nomor pesanan',
    variantsLoading: 'Memuat daftar varian…',
    variantsError: 'Daftar varian belum bisa dimuat.',
    retry: 'Coba lagi',
    serverInvalid: 'Ada isian yang perlu diperbaiki. Periksa kembali kolom yang ditandai.',
    serverRateLimit: 'Terlalu banyak pengiriman dalam waktu singkat. Mohon tunggu sebentar lalu coba lagi.',
    serverWaUnconfigured:
      'Nomor WhatsApp pengelola belum diatur di server. Coba lagi nanti atau hubungi kami lewat Shopee.',
    serverGeneric: 'Pesanan belum bisa dikirim. Periksa koneksi, lalu coba lagi.',
    // Pemberitahuan privasi & persetujuan eksplisit sesuai UU PDP No. 27/2022
    consentLabel:
      'Saya menyetujui data yang diisi (nama, varian, dan jumlah lusin) dicatat pada log pesanan Afitria Socks untuk menyusun pesan partai besar ke WhatsApp pengelola.',
    consentDisclaimer:
      'Sesuai UU PDP No. 27/2022, server hanya mencatat nama, varian, jumlah lusin, skor prioritas lead, dan waktu persetujuan untuk tindak lanjut pesanan—tanpa menyimpan nomor telepon Anda atau memproses pembayaran. Untuk koreksi/penghapusan data, hubungi pengelola melalui WhatsApp resmi atau chat Shopee afitria89.',
    consentError: 'Harap centang kotak persetujuan privasi terlebih dahulu.',
    fieldErrors: {
      name: 'Nama minimal 2 karakter.',
      nameMax: 'Nama maksimal 60 karakter dan tidak boleh memuat baris baru.',
      variantId: 'Pilih salah satu varian.',
      dozens: 'Jumlah lusin harus angka 1 sampai 500.',
    },
  },
  footer: {
    privacyTitle: 'Pemberitahuan Privasi & Sumber Data (UU PDP No. 27/2022):',
    privacyNotice:
      'Formulir partai besar mencatat nama, varian, jumlah lusin, skor prioritas, dan waktu persetujuan ke log pesanan server untuk meneruskan permintaan ke pengelola. Pertanyaan pada Afitria AI disamarkan (masking nomor telepon, NIK, dan email) sebelum diproses dan dicatat demi evaluasi kualitas layanan. Data katalog bersumber dari etalase publik Shopee afitria89. Permintaan koreksi atau penghapusan data dapat diajukan langsung kepada pengelola Afitria Socks.',
  },
} as const
