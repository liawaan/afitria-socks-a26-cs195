/**
 * Semua teks yang tampil di UI ada di file ini.
 * Sumber setiap klaim: docs/DATA-SOURCES.md. Jangan menambah klaim baru di komponen.
 */
export const site = {
  brand: 'Afitria Socks',
  tagline: 'Produsen kaos kaki jempol (nilon), Babelan, Bekasi',
  links: {
    shopee: 'https://shopee.co.id/afitria89',
  },
  nav: {
    skip: 'Lewati ke isi halaman',
    cta: 'Pesan partai besar',
    story: 'Cerita toko',
  },
  hero: {
    headline: 'Kaos kaki jempol nilon, produksi sendiri di Bekasi',
    sub: 'Varian muslimah dewasa dan motif anak. Eceran lewat Shopee, partai besar langsung ke pengelola.',
    primaryCta: 'Isi formulir partai besar',
    secondaryCta: 'Beli eceran di Shopee',
    proof: 'Rating 4,9 dari 26,9RB penilaian di etalase Shopee afitria89.',
    proofSource: 'Data etalase publik Shopee afitria89.',
    contentsLabel: 'Isi halaman',
    contents: [
      { href: '#katalog', label: 'Katalog produk' },
      { href: '#spesifikasi', label: 'Spesifikasi dan ukuran' },
      { href: '#asisten', label: 'Tanya asisten' },
      { href: '#form-partai-besar', label: 'Formulir partai besar' },
    ],
  },
  profil: {
    title: 'Profil produsen',
    paragraphs: [
      'Afitria Socks memproduksi kaos kaki jempol dan kaos kaki motif anak di Babelan, Kabupaten Bekasi. Produk dijual eceran lewat etalase Shopee dan partai besar lewat pengelola.',
      'Untuk pembelian eceran, silakan buka etalase Shopee afitria89. Untuk kebutuhan reseller atau toko, isi formulir partai besar agar pengelola menerima rincian varian dan jumlah lusin lewat WhatsApp.',
    ],
    facts: [
      {
        label: 'Lokasi workshop',
        value:
          'Jl. Raya Pd. Ungu Permai Sektor 5 No.11 Blok N6, Bahagia, Kec. Babelan, Kab. Bekasi',
      },
      {
        label: 'Kanal eceran',
        value: 'Shopee afitria89 (Star+, rating 4,9 dari 26,9RB penilaian)',
      },
      { label: 'Kanal grosir', value: 'WhatsApp pengelola dan halaman Facebook afitriasock' },
      {
        label: 'Jam operasional',
        value: 'Senin sampai Sabtu 08.00 sampai 16.00 WIB; Minggu dan hari besar libur',
      },
    ],
    sourceNote:
      'Sumber: wawancara PIC dan data publik etalase Shopee afitria89 (lihat docs/DATA-SOURCES.md).',
  },
  katalog: {
    title: 'Katalog',
    filterAll: 'Semua',
    filterLabels: {
      muslimah: 'Muslimah dewasa',
      anak: 'Motif anak',
      lainnya: 'Lainnya',
    } as Record<string, string>,
    filterGroupLabel: 'Saring katalog',
    searchLabel: 'Cari produk',
    searchPlaceholder: 'Contoh: motif anak',
    empty: 'Tidak ada produk yang cocok dengan pencarian itu.',
    reset: 'Tampilkan semua',
    loading: 'Memuat katalog…',
    error: 'Katalog belum bisa dimuat. Periksa koneksi, lalu coba lagi.',
    retry: 'Coba lagi',
    resultPrefix: 'produk ditampilkan',
    priceNote: 'Harga eceran dari etalase Shopee; harga partai besar dikonfirmasi pengelola.',
    buyLabel: 'Lihat di Shopee',
    detailLabel: 'Detail',
    detailMaterialLabel: 'Bahan',
    detailSizeLabel: 'Ukuran',
    unconfirmed: 'Belum dikonfirmasi PIC',
  },
  spesifikasi: {
    title: 'Spesifikasi dan panduan ukuran',
    status:
      'Panduan ukuran per varian belum tersedia. Kami belum menerima hasil analisis ukuran, jadi halaman ini tidak menampilkan angka perkiraan.',
    note: 'Informasi yang belum ada tidak kami isi dengan perkiraan. Silakan tanyakan langsung lewat asisten atau pengelola.',
    rows: [
      { label: 'Panjang per varian', value: 'Belum tersedia' },
      { label: 'Ketebalan', value: 'Belum tersedia' },
      { label: 'Elastisitas', value: 'Belum tersedia' },
      { label: 'Rekomendasi pemakaian', value: 'Belum tersedia' },
    ],
    cta: 'Tanya lewat asisten',
  },
  asisten: {
    title: 'Asisten informasi produk',
    hint: 'Tanya spesifikasi (bahan, ukuran, pengiriman) atau minta diarahkan ke pembelian.',
    placeholder: 'Contoh: bahannya nilon?',
    send: 'Kirim',
    loading: 'Sedang memproses…',
    errorPrefix: 'Asisten sedang tidak bisa dihubungi.',
    retry: 'Coba lagi',
    inputLabel: 'Pertanyaan Anda',
    transcriptLabel: 'Percakapan dengan asisten',
    youLabel: 'Anda',
    assistantLabel: 'Asisten',
    empty: 'Belum ada pertanyaan. Pilih contoh di atas atau tulis pertanyaan sendiri.',
    sampleLabel: 'Contoh pertanyaan',
    sampleQuestions: ['Bahannya apa?', 'Bisa kirim hari ini?', 'Saya mau pesan 20 lusin'],
    actionShopee: 'Buka etalase Shopee',
    actionForm: 'Isi formulir partai besar',
    actionSpecs: 'Tanya spesifikasi produk',
    declineLead: 'Asisten belum punya jawaban itu. Pilih salah satu langkah ini:',
  },
  form: {
    title: 'Pesan partai besar',
    intro:
      'Isi data di bawah, lalu kirim lewat WhatsApp pengelola. Data hanya dipakai untuk pesanan ini.',
    nameLabel: 'Nama',
    variantLabel: 'Varian',
    variantPlaceholder: 'Pilih varian',
    dozensLabel: 'Jumlah (lusin)',
    submit: 'Buka WhatsApp pengelola',
    submitting: 'Menyiapkan pesan…',
    previewLabel: 'Pratinjau pesan',
    previewEmpty: 'Pratinjau pesan akan muncul di sini setelah formulir dikirim.',
    copyFallback: 'Salin pesan',
    copied: 'Pesan disalin.',
    copyManualHint: 'Pesan belum bisa disalin otomatis. Pilih teks pratinjau lalu salin manual.',
    statusReady: 'Pesan disiapkan. Jika WhatsApp tidak terbuka, salin pesannya.',
    openBlocked:
      'Jendela WhatsApp tidak terbuka. Salin pesan di bawah, lalu kirim ke pengelola dari WhatsApp Anda.',
    orderRefLabel: 'Nomor pesanan',
    variantsLoading: 'Memuat daftar varian…',
    variantsError: 'Daftar varian belum bisa dimuat.',
    retry: 'Coba lagi',
    serverInvalid: 'Ada isian yang perlu diperbaiki. Periksa kembali kolom yang ditandai.',
    serverWaUnconfigured:
      'Nomor WhatsApp pengelola belum diatur di server. Coba lagi nanti atau hubungi kami lewat Shopee.',
    serverGeneric: 'Pesanan belum bisa dikirim. Periksa koneksi, lalu coba lagi.',
    // Teks persetujuan privasi & disclaimer (UU PDP No. 27/2022) — redaksi final dapat disesuaikan oleh Arizal
    consentLabel:
      'Saya menyetujui data yang diisi (nama, varian, dan jumlah lusin) digunakan untuk menyusun pesan pemesanan partai besar ke WhatsApp pengelola Afitria Socks.',
    consentDisclaimer:
      'Website ini hanya membantu penyusunan pesan dan tidak menyimpan nomor telepon atau memproses pembayaran. Konfirmasi ketersediaan, harga grosir, dan transaksi dilakukan langsung dengan pengelola.',
    consentError: 'Harap centang kotak persetujuan privasi terlebih dahulu.',
    fieldErrors: {
      name: 'Nama minimal 2 karakter.',
      variantId: 'Pilih salah satu varian.',
      dozens: 'Jumlah lusin harus angka 1 sampai 500.',
    },
  },
  stats: {
    eyebrow: 'Angka toko',
    title: 'Yang sudah terjadi di etalase',
    intro:
      'Angka di bawah diambil dari etalase publik toko dan dihitung ulang dari data panen, bukan perkiraan pemasaran.',
    sourceLabel: 'Sumber',
    harvestLabel: 'panen',
    unverifiedNote: 'Ditandai belum terverifikasi: angka perkiraan, bukan angka etalase.',
    loading: 'Memuat angka toko…',
    error: 'Angka toko gagal dimuat.',
    retry: 'Coba lagi',
  },
  footer: {
    addressTitle: 'Alamat workshop',
    contactTitle: 'Kanal',
    shopeeLabel: 'Buka etalase Shopee afitria89',
    sourceNote: 'Data katalog berasal dari etalase publik Shopee afitria89.',
    rights: 'Afitria Socks, Babelan, Kabupaten Bekasi.',
  },
} as const
