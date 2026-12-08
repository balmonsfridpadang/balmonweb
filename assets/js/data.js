/* ==========================================================================
   DATA & KONFIGURASI TERPUSAT — BALAI MONITOR SFRID KELAS II PADANG
   ========================================================================== */

window.BALMON_DATA = {
  siteConfig: {
    shortName: "Balmon Padang",
    headerName: "Balai Monitor SFRID Kelas II Padang",
    fullName: "Balai Monitor SFRID Kelas II Padang",
    officialLongName: "Balai Monitor Spektrum Frekuensi Radio dan Infrastruktur Digital Kelas II Padang",
    parentAgency: "Kementerian Komunikasi dan Digital Republik Indonesia",
    directorate: "Direktorat Jenderal Infrastruktur Digital",
    logoPath: "assets/images/logo/logo-balmon.png",
    footerLogoPath: "assets/images/logo/logo-balmon.png",
    address: "Kota Padang, Provinsi Sumatera Barat",
    email: "upt_padang@postel.go.id",
    whatsappNumber: "628116600111",
    whatsappMessage: "Assalamu'alaikum warahmatullahi wabarakatuh.\n\nYth. Bapak/Ibu Admin Balai Monitor Spektrum Frekuensi Radio Kelas II Padang,\n\nPerkenalkan, saya ingin menghubungi pihak Balai Monitor Spektrum Frekuensi Radio Kelas II Padang untuk memperoleh informasi lebih lanjut terkait layanan atau keperluan yang ingin saya sampaikan.\n\nMohon kiranya Bapak/Ibu berkenan memberikan informasi dan arahan lebih lanjut.\n\nAtas perhatian dan bantuan Bapak/Ibu, saya ucapkan terima kasih.\n\nWassalamu'alaikum warahmatullahi wabarakatuh.",
    serviceHours: "Senin – Kamis: 08.00 – 16.00 WIB | Jumat: 08.00 – 16.30 WIB",
    sp4nLaporUrl: "https://www.lapor.go.id",
    socialMedia: {
      instagram: "https://www.instagram.com/balmonsfrid_padang/",
      instagramHandle: "@balmonsfrid_padang",
      instagramDeepLink: "instagram://user?username=balmonsfrid_padang",
      facebook: "https://www.facebook.com/profile.php?id=100069122885383",
      facebookName: "Balmon Padang",
      facebookDeepLink: "fb://profile/100069122885383"
    },
    instagramConfig: {
      handle: "@balmonsfrid_padang",
      profileUrl: "https://www.instagram.com/balmonsfrid_padang/",
      // Opsional: Isi dengan Instagram Graph API Access Token resmi (Meta Business/Creator)
      // apabila integrasi feed otomatis diaktifkan melalui akun resmi instansi.
      graphApiAccessToken: "",
      graphApiUserId: "",
      maxPosts: 6,
      // Opsional: Daftar permalink postingan Instagram resmi untuk metode embed resmi (oEmbed/blockquote),
      // contoh: "https://www.instagram.com/p/KODE_POSTINGAN/"
      officialEmbedUrls: []
    },
    mapsConfig: {
      regionQuery: "Provinsi Sumatera Barat, Indonesia",
      // Opsional: Isi Google Maps Embed API Key resmi jika ingin menggunakan Google Maps Embed API v1.
      // Jika dikosongkan, sistem menggunakan Google Maps Embed standar untuk wilayah Provinsi Sumatera Barat.
      googleMapsEmbedApiKey: "",
      openMapsUrl: "https://www.google.com/maps/search/?api=1&query=Provinsi+Sumatera+Barat+Indonesia",
      // Opsional: Path ke file GeoJSON resmi batas Kab/Kota Sumatera Barat apabila tersedia
      sumbarGeoJsonUrl: ""
    },
    reportsApiConfig: {
      // Fallback opsional ke endpoint Node.js lokal ("/api/reports") saat Supabase belum dikonfigurasi.
      // Pada deployment produksi GitHub Pages + Supabase, daftar laporan diambil langsung dari Supabase.
      endpoint: "/api/reports"
    },
    contactApiConfig: {
      // Fallback opsional saat Supabase Edge Function (contact-submit) belum dikonfigurasi.
      endpoint: "api/contact.php",
      nodeFallbackEndpoint: "/api/contact"
    },
    copyrightYear: "2026"
  },

  heroBgImages: [
    "assets/images/hero/hero-1.jpg",
    "assets/images/hero/hero-2.jpg",
    "assets/images/hero/hero-3.jpg",
    "assets/images/hero/hero-4.jpg",
    "assets/images/hero/hero-5.jpg"
  ],

  // Daftar foto untuk Card Slider / Carousel Foto di Hero Beranda.
  // Cukup tambah, hapus, atau ganti path file JPG di bawah ini tanpa mengubah kode program lainnya.
  heroSlides: [
    {
      image: "assets/images/slider/slider-1.jpg",
      alt: "Gedung Kantor Balai Monitor SFRID Kelas II Padang"
    },
    {
      image: "assets/images/slider/slider-2.jpg",
      alt: "Pegawai Balai Monitor SFRID Kelas II Padang"
    },
    {
      image: "assets/images/slider/slider-3.jpg",
      alt: "Tim lapangan Balai Monitor SFRID Kelas II Padang"
    },
    {
      image: "assets/images/slider/slider-4.jpg",
      alt: "Rapat koordinasi Balai Monitor SFRID Kelas II Padang"
    },
    {
      image: "assets/images/slider/slider-5.jpg",
      alt: "Kegiatan asistensi dan pelayanan publik Balai Monitor SFRID Kelas II Padang"
    }
  ],

  homeServices: [
    {
      id: "asistensi-perizinan-konsultasi",
      icon: "radio",
      title: "Asistensi Perizinan SFR & Layanan Konsultasi Terpadu",
      shortDesc: "Pendampingan teknis pengajuan Izin Stasiun Radio (ISR), informasi regulasi spektrum frekuensi radio, serta konsultasi standar perangkat telekomunikasi.",
      image: "assets/images/layanan/asistensi-perizinan-konsultasi.jpg",
      imagePosition: "center center",
      linkUrl: "layanan.html#perizinan-sfr"
    },
    {
      id: "pengawasan-penertiban-sfr",
      icon: "activity",
      title: "Pengawasan & Penertiban Spektrum Frekuensi Radio",
      shortDesc: "Pemantauan spektrum frekuensi radio, pengukuran parameter teknis, pelacakan arah sinyal (direction finding), dan penanganan gangguan interferensi.",
      image: "assets/images/hero/banner-monitoring.JPG",
      imagePosition: "center 30%",
      linkUrl: "layanan.html#penanganan-gangguan"
    },
    {
      id: "unar-sertifikasi-operator",
      icon: "award",
      title: "Ujian Negara Amatir Radio (UNAR) & Sertifikasi Operator",
      shortDesc: "Penyelenggaraan Ujian Negara Amatir Radio (UNAR) tingkat Siaga, Penggalang, dan Penegak serta informasi sertifikasi kecakapan operator radio.",
      image: "assets/images/hero/banner-unar.jpeg",
      imagePosition: "center 25%",
      linkUrl: "layanan.html#unar"
    }
  ],

  services: [
    {
      id: "perizinan-sfr",
      icon: "radio",
      title: "Perizinan Spektrum Frekuensi Radio",
      shortDesc: "Informasi, asistensi teknis, dan pendampingan pengajuan Izin Stasiun Radio (ISR) sesuai ketentuan regulasi.",
      description:
        "Layanan fasilitasi informasi dan pendampingan teknis bagi instansi, badan usaha, maupun masyarakat dalam pengurusan perizinan penggunaan spektrum frekuensi radio.",
      requirements: [
        "Identitas pemohon / legalitas badan hukum atau instansi yang sah.",
        "Data teknis perangkat pemancar dan spesifikasi antena yang sesuai standar.",
        "Titik koordinat lokasi stasiun radio dan rencana penggunaan kanal frekuensi.",
        "Dokumen persyaratan teknis lainnya sesuai jenis layanan ISR pada portal perizinan resmi DJID."
      ],
      procedures: [
        "Pemohon berkonsultasi mengenai alokasi pita frekuensi dan kelengkapan data teknis.",
        "Pengajuan permohonan dilakukan melalui portal perizinan resmi yang ditetapkan Kementerian.",
        "Tim teknis melakukan verifikasi administrasi serta evaluasi kesesuaian parameter teknis.",
        "Penerbitan dokumen perizinan resmi setelah seluruh ketentuan terpenuhi."
      ],
      contactNote: "Layanan Asistensi Perizinan — upt_padang@postel.go.id"
    },
    {
      id: "konsultasi-informasi",
      icon: "message-square",
      title: "Konsultasi dan Informasi",
      shortDesc: "Pelayanan informasi publik, konsultasi regulasi telekomunikasi, dan edukasi penggunaan perangkat bersertifikat.",
      description:
        "Kanal konsultasi resmi bagi pengguna frekuensi, penyelenggara telekomunikasi, serta masyarakat umum mengenai aturan spektrum dan infrastruktur digital.",
      requirements: [
        "Identitas pemohon informasi atau perwakilan instansi/lembaga.",
        "Uraian singkat pertanyaan, topik konsultasi, atau permohonan data publik.",
        "Surat permohonan resmi apabila membutuhkan data kelembagaan."
      ],
      procedures: [
        "Menyampaikan permohonan konsultasi secara langsung di loket pelayanan, melalui email resmi upt_padang@postel.go.id, atau melalui WhatsApp resmi Balmon Padang.",
        "Petugas pelayanan mencatat dan mengklasifikasikan topik konsultasi.",
        "Tim teknis memberikan penjelasan berdasarkan regulasi yang berlaku.",
        "Masyarakat menerima jawaban tertulis atau pendampingan lanjutan bila diperlukan."
      ],
      contactNote: "Loket Pelayanan Publik Balmon Padang — upt_padang@postel.go.id"
    },
    {
      id: "penanganan-gangguan",
      icon: "activity",
      title: "Penanganan Gangguan Frekuensi Radio",
      shortDesc: "Pengaduan, pelacakan arah sinyal (direction finding), dan penyelesaian interferensi frekuensi radio.",
      description:
        "Penanganan cepat terhadap laporan gangguan sinyal yang mengganggu komunikasi penerbangan, maritim, kebencanaan, maupun operator berizin.",
      requirements: [
        "Identitas pelapor (nama, nomor kontak, dan alamat pelapor).",
        "Lokasi stasiun yang mengalami gangguan, frekuensi terganggu, tanggal/waktu kejadian, dan sifat gangguan.",
        "Nomor atau salinan Izin Stasiun Radio (ISR) apabila dipersyaratkan.",
        "Bukti pendukung berupa foto, video, atau rekaman suara."
      ],
      procedures: [
        "Pelapor menyampaikan laporan gangguan melalui kanal pengaduan resmi DJID atau surat/email ke Balmon Padang.",
        "Tim monitoring melakukan pemindaian awal dan verifikasi parameter spektrum.",
        "Pelaksanaan pelacakan sumber interferensi di lapangan oleh tim teknis.",
        "Penertiban sumber gangguan serta penyampaian laporan hasil penanganan kepada pelapor."
      ],
      contactNote: "Tim Monitoring & Penertiban — upt_padang@postel.go.id"
    },
    {
      id: "sertifikasi-operator",
      icon: "award",
      title: "Sertifikasi Operator Radio",
      shortDesc: "Fasilitasi informasi dan layanan teknis sertifikasi kecakapan operator radio sesuai standar nasional.",
      description:
        "Pelayanan informasi serta dukungan teknis penyelenggaraan sertifikasi bagi operator radio dinas bergerak darat, maritim, maupun penerbangan.",
      requirements: [
        "Kartu Tanda Penduduk (KTP) atau identitas diri yang masih berlaku.",
        "Pas foto formal terbaru sesuai ketentuan administrasi.",
        "Dokumen pendukung sertifikasi atau surat keterangan diklat terkait sesuai ketentuan Direktorat Jenderal Infrastruktur Digital."
      ],
      procedures: [
        "Memverifikasi jadwal dan kategori sertifikasi operator radio yang dibuka.",
        "Melengkapi berkas pendaftaran pada sistem layanan sertifikasi resmi.",
        "Mengikuti tahapan verifikasi dan evaluasi kompetensi sesuai jadwal.",
        "Menerima sertifikat kecakapan operator radio setelah dinyatakan lulus."
      ],
      contactNote: "Unit Pelayanan Sertifikasi — upt_padang@postel.go.id"
    },
    {
      id: "unar",
      icon: "book-open",
      title: "Ujian Negara Amatir Radio",
      shortDesc: "Penyelenggaraan Ujian Negara Amatir Radio (UNAR) tingkat Siaga, Penggalang, dan Penegak secara transparan.",
      description:
        "Pelaksanaan Ujian Negara Amatir Radio (UNAR) untuk memperoleh Izin Amatir Radio (IAR) bagi calon anggota maupun kenaikan tingkat amatir radio.",
      requirements: [
        "Memiliki akun pada sistem e-Licensing resmi (https://iar-ikrap.postel.go.id).",
        "Pas foto terbaru dengan latar belakang merah.",
        "Foto atau hasil pemindaian KTP yang masih berlaku.",
        "Surat rekomendasi organisasi untuk peserta ujian kenaikan tingkat apabila dipersyaratkan.",
        "Surat pernyataan tidak keberatan dari orang tua/wali atau keterangan kepala sekolah bagi peserta yang belum berusia 17 tahun."
      ],
      procedures: [
        "Calon peserta mendaftar secara daring melalui portal resmi layanan amatir radio (iar-ikrap.postel.go.id).",
        "Melakukan verifikasi dokumen dan konfirmasi jadwal pelaksanaan ujian sesuai pengumuman resmi.",
        "Mengikuti pelaksanaan UNAR berbasis komputer sesuai tata tertib pengawas.",
        "Hasil kelulusan diumumkan secara resmi dan diproses untuk penerbitan IAR."
      ],
      contactNote: "Panitia UNAR Balmon SFRID Kelas II Padang — https://iar-ikrap.postel.go.id"
    }
  ],

  // Berita resmi disiapkan untuk terintegrasi dengan akun Instagram resmi @balmonsfrid_padang.
  // Tidak menampilkan berita fiktif; apabila integrasi otomatis belum dikonfigurasi,
  // antarmuka mengarahkan masyarakat ke akun Instagram resmi instansi.
  news: [],

  gallery: [
    {
      id: "galeri-1",
      title: "Monitoring Stasiun Tetap & Bergerak",
      category: "Monitoring",
      year: "2026",
      image: "assets/images/galeri/galeri-1-monitoring.jpg",
      caption: "Dokumentasi kegiatan monitoring spektrum frekuensi radio menggunakan stasiun pemantau tetap dan bergerak."
    },
    {
      id: "galeri-2",
      title: "Pengukuran Perangkat",
      category: "Pengukuran",
      year: "2026",
      image: "assets/images/galeri/galeri-2-pengukuran.jpg",
      caption: "Dokumentasi pengujian dan pengukuran parameter teknis perangkat telekomunikasi di lapangan."
    },
    {
      id: "galeri-3",
      title: "Sosialisasi Publik",
      category: "Sosialisasi",
      year: "2026",
      image: "assets/images/galeri/galeri-3-sosialisasi.jpg",
      caption: "Dokumentasi kegiatan sosialisasi publik penggunaan spektrum frekuensi radio dan layanan telekomunikasi."
    },
    {
      id: "galeri-4",
      title: "Kegiatan Pegawai",
      category: "Kegiatan Pegawai",
      year: "2026",
      image: "assets/images/galeri/galeri-4-kegiatan-pegawai.jpg",
      caption: "Dokumentasi kegiatan internal dan pembinaan pegawai Balai Monitor SFRID Kelas II Padang."
    },
    {
      id: "galeri-5",
      title: "Infrastruktur Telekomunikasi",
      category: "Infrastruktur",
      year: "2026",
      image: "assets/images/galeri/galeri-5-infrastruktur.jpg",
      caption: "Dokumentasi infrastruktur dan menara pemantau spektrum frekuensi radio Balai Monitor SFRID Kelas II Padang."
    }
  ],

  // Laporan Kinerja diambil langsung dari database backend (/api/reports, status_publikasi = 'published').
  // Tidak menggunakan data laporan dummy atau hardcode.
  reports: [],

  regulations: [
    {
      id: "reg-uu-36-1999",
      title: "Undang-Undang Nomor 36 Tahun 1999 tentang Telekomunikasi",
      year: "1999",
      category: "Undang-Undang",
      summary: "[Status: Berlaku — sebagian diubah melalui UU No. 6 Tahun 2023] Payung hukum utama penyelenggaraan telekomunikasi di Indonesia, mencakup pengelolaan, penggunaan, pengawasan, dan pengendalian spektrum frekuensi radio serta orbit satelit.",
      pdfUrl: "https://jdih.komdigi.go.id/"
    },
    {
      id: "reg-uu-17-2003",
      title: "Undang-Undang Nomor 17 Tahun 2003 tentang Keuangan Negara",
      year: "2003",
      category: "Undang-Undang",
      summary: "[Status: Berlaku] Pedoman pengelolaan keuangan negara, penyusunan anggaran, dan pertanggungjawaban pelaksanaan APBN pada satuan kerja unit pelaksana teknis pemerintah.",
      pdfUrl: "https://peraturan.go.id/"
    },
    {
      id: "reg-uu-11-2020",
      title: "Undang-Undang Nomor 11 Tahun 2020 tentang Cipta Kerja (Dicabut oleh UU Nomor 6 Tahun 2023)",
      year: "2020",
      category: "Undang-Undang",
      summary: "[Status: Dicabut oleh Perppu No. 2 Tahun 2022 jo. UU No. 6 Tahun 2023] Ketentuan perubahan di sektor pos, telekomunikasi, dan penyiaran termasuk perizinan berusaha berbasis risiko dan tata kelola spektrum frekuensi radio kini mengacu pada UU Nomor 6 Tahun 2023.",
      pdfUrl: "https://peraturan.go.id/"
    },
    {
      id: "reg-pp-46-2021",
      title: "Peraturan Pemerintah Nomor 46 Tahun 2021 tentang Pos, Telekomunikasi, dan Penyiaran",
      year: "2021",
      category: "Peraturan Pemerintah",
      summary: "[Status: Berlaku] Peraturan pelaksana yang mengatur penyelenggaraan pos, telekomunikasi, dan penyiaran, termasuk pemanfaatan spektrum frekuensi radio, standar perangkat telekomunikasi, serta pengawasan dan pengendaliannya.",
      pdfUrl: "https://jdih.komdigi.go.id/"
    },
    {
      id: "reg-pp-43-2023",
      title: "Peraturan Pemerintah Nomor 43 Tahun 2023 tentang Jenis dan Tarif atas Jenis Penerimaan Negara Bukan Pajak yang Berlaku pada Kementerian Komunikasi dan Informatika",
      year: "2023",
      category: "Peraturan Pemerintah",
      summary: "[Status: Berlaku — mencabut PP No. 80 Tahun 2015] Mengatur jenis dan tarif PNBP di lingkungan kementerian, termasuk Biaya Hak Penggunaan (BHP) spektrum frekuensi radio, sertifikasi/pengujian perangkat, serta denda administratif.",
      pdfUrl: "https://jdih.komdigi.go.id/"
    },
    {
      id: "reg-pm-2-2011",
      title: "Peraturan Menteri Komunikasi dan Informatika Nomor 2/PER/M.KOMINFO/03/2011 tentang Sertifikasi Radio Elektronika dan Operator Radio",
      year: "2011",
      category: "Peraturan Menteri",
      summary: "[Status: Berlaku] Mengatur persyaratan teknis, tata cara ujian, dan penerbitan sertifikat radio elektronika serta sertifikat operator radio.",
      pdfUrl: "https://jdih.komdigi.go.id/"
    },
    {
      id: "reg-pm-17-2018",
      title: "Peraturan Menteri Komunikasi dan Informatika Nomor 17 Tahun 2018 tentang Kegiatan Amatir Radio dan Komunikasi Radio Antar Penduduk",
      year: "2018",
      category: "Peraturan Menteri",
      summary: "[Status: Berlaku] Mengatur penyelenggaraan kegiatan amatir radio, komunikasi radio antar penduduk (KRAP), pelaksanaan Ujian Negara Amatir Radio (UNAR), serta penerbitan IAR dan IKRAP.",
      pdfUrl: "https://jdih.komdigi.go.id/"
    },
    {
      id: "reg-pm-7-2021",
      title: "Peraturan Menteri Komunikasi dan Informatika Nomor 7 Tahun 2021 tentang Penggunaan Spektrum Frekuensi Radio",
      year: "2021",
      category: "Peraturan Menteri",
      summary: "[Status: Berlaku — sebagian ketentuan Bab VIII dicabut oleh Permenkominfo No. 9 Tahun 2023] Mengatur tata cara perizinan penggunaan spektrum frekuensi radio (ISR dan izin pita), perpanjangan, perubahan data teknis, serta kewajiban pemegang izin.",
      pdfUrl: "https://jdih.komdigi.go.id/"
    },
    {
      id: "reg-pm-1-2025",
      title: "Peraturan Menteri Komunikasi dan Digital Nomor 1 Tahun 2025 tentang Organisasi dan Tata Kerja Kementerian Komunikasi dan Digital",
      year: "2025",
      category: "Peraturan Menteri",
      summary: "[Status: Berlaku — mencabut Permenkominfo No. 12 Tahun 2021] Menetapkan struktur organisasi dan tata kerja Kementerian Komunikasi dan Digital, termasuk Direktorat Jenderal Infrastruktur Digital (DJID) sebagai unit pembina teknis Balai Monitor SFRID.",
      pdfUrl: "https://jdih.komdigi.go.id/"
    },
    {
      id: "reg-pedoman-6-2017",
      title: "Pedoman Menteri Komunikasi dan Informatika Nomor 6 Tahun 2017 tentang Manajemen Risiko di Lingkungan Kementerian Komunikasi dan Informatika",
      year: "2017",
      category: "Pedoman Menteri",
      summary: "[Status: Berlaku] Acuan penerapan manajemen risiko pada satuan kerja di lingkungan kementerian guna mendukung pencapaian sasaran organisasi dan Sistem Pengendalian Intern Pemerintah (SPIP).",
      pdfUrl: "https://jdih.komdigi.go.id/"
    },
    {
      id: "reg-perdirjen-4-2018",
      title: "Peraturan Direktur Jenderal Sumber Daya dan Perangkat Pos dan Informatika Nomor 4 Tahun 2018 tentang Manajemen Penegakan Hukum untuk Penyidik Pegawai Negeri Sipil di Lingkungan Direktorat Jenderal Sumber Daya dan Perangkat Pos dan Informatika",
      year: "2018",
      category: "Peraturan Dirjen",
      summary: "[Status: Berlaku] Pedoman tata kelola dan manajemen penegakan hukum bagi Penyidik Pegawai Negeri Sipil (PPNS) dalam penanganan pelanggaran penggunaan spektrum frekuensi radio dan perangkat telekomunikasi.",
      pdfUrl: "https://jdih.komdigi.go.id/"
    },
    {
      id: "reg-perdirjen-6-2020",
      title: "Peraturan Direktur Jenderal Sumber Daya dan Perangkat Pos dan Informatika Nomor 6 Tahun 2020 tentang Monitoring dan Penanganan Gangguan Spektrum Frekuensi Radio",
      year: "2020",
      category: "Peraturan Dirjen",
      summary: "[Status: Berlaku] Pedoman teknis pelaksanaan monitoring spektrum, deteksi sumber pancaran, pengukuran parameter teknis, serta prosedur dan skala prioritas penanganan pengaduan gangguan frekuensi radio.",
      pdfUrl: "https://jdih.komdigi.go.id/"
    },
    {
      id: "reg-perdirjen-3-2024",
      title: "Peraturan Direktur Jenderal Sumber Daya dan Perangkat Pos dan Informatika Nomor 3 Tahun 2024 tentang Tata Cara Pembinaan, Pengawasan, dan Pengenaan Sanksi Terhadap Pelanggaran Penggunaan Spektrum Frekuensi Radio dan Alat Telekomunikasi dan/atau Perangkat Telekomunikasi",
      year: "2024",
      category: "Peraturan Dirjen",
      summary: "[Status: Berlaku] Mengatur mekanisme pembinaan, pengawasan lapangan, penertiban, serta pengenaan sanksi administratif atas pelanggaran penggunaan spektrum frekuensi radio dan alat/perangkat telekomunikasi.",
      pdfUrl: "https://jdih.komdigi.go.id/"
    },
    {
      id: "reg-pm-11-2026",
      title: "Peraturan Menteri Komunikasi dan Digital Nomor 11 Tahun 2026 tentang Organisasi dan Tata Kerja Unit Pelaksana Teknis Bidang Monitor Spektrum Frekuensi Radio dan Infrastruktur Digital",
      year: "2026",
      category: "Peraturan Menteri",
      summary: "[Status: Berlaku — mencabut Permenkominfo No. 1 Tahun 2022] Menetapkan kedudukan, tugas, fungsi, susunan organisasi, dan wilayah kerja Unit Pelaksana Teknis Balai Monitor SFRID di bawah Direktorat Jenderal Infrastruktur Digital.",
      pdfUrl: "https://jdih.komdigi.go.id/"
    }
  ],

  faqCategories: [
    "Informasi Umum Balmon",
    "Persyaratan Layanan",
    "Perizinan Spektrum Frekuensi Radio",
    "Penanganan Gangguan Frekuensi Radio",
    "Sertifikasi dan Ujian Negara Amatir Radio (UNAR)",
    "Infrastruktur Digital"
  ],

  faqs: [
    {
      id: "faq-1",
      category: "Informasi Umum Balmon",
      question: "Apa tugas dan fungsi Balai Monitor Spektrum Frekuensi Radio?",
      answer:
        "Balai Monitor Spektrum Frekuensi Radio merupakan Unit Pelaksana Teknis di bawah Direktorat Jenderal Infrastruktur Digital (DJID) Kementerian Komunikasi dan Digital RI yang bertugas melaksanakan pengawasan dan pengendalian penggunaan spektrum frekuensi radio. Kegiatannya meliputi pengamatan, deteksi sumber pancaran, monitoring, pengukuran, penertiban, serta pelayanan pengaduan gangguan spektrum frekuensi radio.",
      sources: [
        { label: "Portal Resmi DJID Komdigi", url: "https://infradigital.komdigi.go.id/" },
        { label: "JDIH Komdigi", url: "https://jdih.komdigi.go.id/" }
      ]
    },
    {
      id: "faq-2",
      category: "Informasi Umum Balmon",
      question: "Bagaimana masyarakat dapat memperoleh informasi pelayanan Balmon Padang?",
      answer:
        "Masyarakat dapat memperoleh informasi pelayanan melalui website resmi Balai Monitor SFRID Kelas II Padang, email resmi upt_padang@postel.go.id, akun media sosial resmi Instagram (@balmonsfrid_padang) dan Facebook (Balmon Padang), serta kanal pelayanan resmi Direktorat Jenderal Infrastruktur Digital Kementerian Komunikasi dan Digital RI.",
      sources: [
        { label: "Portal Resmi DJID Komdigi", url: "https://infradigital.komdigi.go.id/" },
        { label: "Instagram @balmonsfrid_padang", url: "https://www.instagram.com/balmonsfrid_padang/" }
      ]
    },
    {
      id: "faq-3",
      category: "Persyaratan Layanan",
      question: "Apa saja persyaratan untuk melaporkan gangguan frekuensi radio?",
      answer:
        "Persyaratan laporan pengaduan gangguan spektrum frekuensi radio meliputi: (1) Nama pelapor, (2) Nomor kontak pelapor, (3) Alamat pelapor, (4) Lokasi stasiun yang mengalami gangguan, (5) Frekuensi yang terganggu, (6) Sifat gangguan, (7) Tanggal dan waktu terjadinya gangguan, (8) Nomor atau salinan Izin Stasiun Radio (ISR) apabila dipersyaratkan, serta (9) Bukti pendukung berupa foto, video, atau rekaman suara.",
      sources: [
        { label: "Portal Resmi DJID Komdigi", url: "https://infradigital.komdigi.go.id/" }
      ]
    },
    {
      id: "faq-4",
      category: "Persyaratan Layanan",
      question: "Apa persyaratan untuk mengikuti Ujian Negara Amatir Radio (UNAR)?",
      answer:
        "Persyaratan administrasi yang perlu dipersiapkan antara lain: (1) Memiliki akun pada sistem e-Licensing resmi (https://iar-ikrap.postel.go.id), (2) Pas foto terbaru dengan latar belakang merah, (3) Foto atau hasil pemindaian KTP yang masih berlaku, (4) Surat rekomendasi organisasi untuk peserta ujian kenaikan tingkat apabila dipersyaratkan, serta (5) Surat pernyataan tidak keberatan dari orang tua/wali atau keterangan kepala sekolah bagi peserta yang belum berusia 17 tahun. Persyaratan akhir wajib disesuaikan dengan ketentuan dan pengumuman resmi penyelenggaraan UNAR terbaru.",
      sources: [
        { label: "Portal e-Licensing IAR & IKRAP", url: "https://iar-ikrap.postel.go.id" },
        { label: "Portal Resmi DJID Komdigi", url: "https://infradigital.komdigi.go.id/" }
      ]
    },
    {
      id: "faq-5",
      category: "Perizinan Spektrum Frekuensi Radio",
      question: "Apa yang dimaksud dengan spektrum frekuensi radio?",
      answer:
        "Spektrum frekuensi radio merupakan sumber daya alam terbatas yang digunakan untuk penyelenggaraan komunikasi radio dan berbagai layanan telekomunikasi nirkabel. Karena sifatnya yang terbatas dan dapat saling mengganggu jika digunakan tanpa pengaturan, penggunaannya perlu diatur dan diawasi agar tertib, efisien, serta tidak menimbulkan gangguan yang merugikan.",
      sources: [
        { label: "JDIH Komdigi (UU No. 36/1999 & PP No. 46/2021)", url: "https://jdih.komdigi.go.id/" },
        { label: "Portal Resmi DJID Komdigi", url: "https://infradigital.komdigi.go.id/" }
      ]
    },
    {
      id: "faq-6",
      category: "Perizinan Spektrum Frekuensi Radio",
      question: "Apa yang dimaksud dengan Izin Stasiun Radio (ISR)?",
      answer:
        "Izin Stasiun Radio (ISR) merupakan izin penggunaan spektrum frekuensi radio dalam bentuk kanal frekuensi radio tertentu untuk mengoperasikan stasiun radio sesuai ketentuan peraturan perundang-undangan yang berlaku di Indonesia.",
      sources: [
        { label: "Portal Resmi DJID Komdigi", url: "https://infradigital.komdigi.go.id/" },
        { label: "JDIH Komdigi", url: "https://jdih.komdigi.go.id/" }
      ]
    },
    {
      id: "faq-7",
      category: "Perizinan Spektrum Frekuensi Radio",
      question: "Mengapa penggunaan frekuensi radio harus memiliki izin?",
      answer:
        "Penggunaan spektrum frekuensi radio perlu diatur dan memiliki izin agar tidak terjadi interferensi (gangguan) yang merugikan—terutama pada frekuensi keselamatan jiwa seperti penerbangan, maritim, dan kebencanaan—serta menjaga ketertiban penggunaan frekuensi dan memastikan pemanfaatan sumber daya frekuensi secara efisien.",
      sources: [
        { label: "JDIH Komdigi", url: "https://jdih.komdigi.go.id/" },
        { label: "Portal Resmi DJID Komdigi", url: "https://infradigital.komdigi.go.id/" }
      ]
    },
    {
      id: "faq-8",
      category: "Penanganan Gangguan Frekuensi Radio",
      question: "Apa yang harus dilakukan apabila mengalami gangguan frekuensi radio?",
      answer:
        "Pengguna frekuensi radio yang mengalami gangguan (interferensi) dapat menyampaikan pengaduan melalui kanal pelayanan resmi Direktorat Jenderal Infrastruktur Digital (DJID) atau Balai Monitor terkait (termasuk email resmi upt_padang@postel.go.id maupun portal pengaduan resmi). Pengaduan perlu dilengkapi informasi identitas pelapor, lokasi gangguan, frekuensi yang terganggu, waktu kejadian, sifat gangguan, nomor/salinan ISR (bila dipersyaratkan), serta bukti pendukung.",
      sources: [
        { label: "Portal Resmi DJID Komdigi", url: "https://infradigital.komdigi.go.id/" }
      ]
    },
    {
      id: "faq-9",
      category: "Sertifikasi dan Ujian Negara Amatir Radio (UNAR)",
      question: "Apa itu Ujian Negara Amatir Radio (UNAR)?",
      answer:
        "Ujian Negara Amatir Radio (UNAR) merupakan ujian resmi yang diselenggarakan oleh pemerintah dan harus diikuti oleh pemohon Izin Amatir Radio (IAR) sesuai ketentuan peraturan perundang-undangan yang berlaku. Ujian ini digunakan untuk menguji pengetahuan teknis, regulasi, dan kemampuan calon amatir radio (tingkat Siaga, Penggalang, dan Penegak).",
      sources: [
        { label: "Portal e-Licensing IAR & IKRAP", url: "https://iar-ikrap.postel.go.id" },
        { label: "Portal Resmi DJID Komdigi", url: "https://infradigital.komdigi.go.id/" }
      ]
    },
    {
      id: "faq-10",
      category: "Sertifikasi dan Ujian Negara Amatir Radio (UNAR)",
      question: "Bagaimana cara mendaftar UNAR?",
      answer:
        "Pendaftaran UNAR dilakukan secara daring melalui sistem e-Licensing perizinan resmi pada tautan https://iar-ikrap.postel.go.id. Calon peserta membuat akun e-Licensing, melengkapi data serta dokumen persyaratan, dan memantau jadwal, verifikasi berkas, serta prosedur ujian melalui sistem tersebut maupun pengumuman resmi Balai Monitor setempat.",
      sources: [
        { label: "Portal e-Licensing IAR & IKRAP", url: "https://iar-ikrap.postel.go.id" },
        { label: "Portal Resmi DJID Komdigi", url: "https://infradigital.komdigi.go.id/" }
      ]
    },
    {
      id: "faq-11",
      category: "Sertifikasi dan Ujian Negara Amatir Radio (UNAR)",
      question: "Apakah mengikuti UNAR dikenakan biaya?",
      answer:
        "Informasi mengenai biaya UNAR maupun tarif Penerimaan Negara Bukan Pajak (PNBP) mengacu sepenuhnya pada ketentuan peraturan perundang-undangan PNBP terbaru serta pengumuman resmi penyelenggaraan UNAR yang berlaku pada saat pendaftaran. Masyarakat diimbau memeriksa ketentuan terbaru melalui portal resmi https://iar-ikrap.postel.go.id atau pengumuman resmi Balai Monitor sebelum melakukan pendaftaran.",
      sources: [
        { label: "Portal e-Licensing IAR & IKRAP", url: "https://iar-ikrap.postel.go.id" },
        { label: "JDIH Komdigi", url: "https://jdih.komdigi.go.id/" }
      ]
    },
    {
      id: "faq-12",
      category: "Sertifikasi dan Ujian Negara Amatir Radio (UNAR)",
      question: "Apa yang dimaksud dengan sertifikasi operator radio dan apa perbedaannya dengan Izin Amatir Radio (IAR)?",
      answer:
        "Sertifikasi operator radio adalah pembuktian kompetensi atau kewenangan resmi seseorang dalam mengoperasikan perangkat komunikasi radio pada dinas radio tertentu (misalnya dinas bergerak maritim, penerbangan, atau darat) sesuai standar dan ketentuan peraturan yang berlaku. Hal ini BERBEDA dengan Izin Amatir Radio (IAR): IAR merupakan izin perorangan untuk menyelenggarakan kegiatan amatir radio yang bersifat non-komersial (eksperimen, latih diri, dan komunikasi antar-amatir radio) setelah lulus UNAR, sedangkan sertifikasi operator radio berkaitan dengan kualifikasi kecakapan operator pada layanan komunikasi radio dinas/operasional tertentu.",
      sources: [
        { label: "Portal Resmi DJID Komdigi", url: "https://infradigital.komdigi.go.id/" },
        { label: "JDIH Komdigi", url: "https://jdih.komdigi.go.id/" }
      ]
    },
    {
      id: "faq-13",
      category: "Infrastruktur Digital",
      question: "Apa peran Direktorat Jenderal Infrastruktur Digital (DJID) dan Balai Monitor terkait perangkat dan infrastruktur digital?",
      answer:
        "Direktorat Jenderal Infrastruktur Digital (DJID) Kementerian Komunikasi dan Digital merumuskan dan melaksanakan kebijakan di bidang infrastruktur digital, termasuk penataan spektrum frekuensi radio serta standardisasi dan sertifikasi alat/perangkat telekomunikasi. Sebagai Unit Pelaksana Teknis di daerah, Balai Monitor SFRID Kelas II Padang melaksanakan pengawasan teknis penggunaan spektrum frekuensi radio dan kepatuhan penggunaan perangkat telekomunikasi tersertifikasi di wilayah Provinsi Sumatera Barat.",
      sources: [
        { label: "Portal Resmi DJID Komdigi", url: "https://infradigital.komdigi.go.id/" },
        { label: "JDIH Komdigi", url: "https://jdih.komdigi.go.id/" }
      ]
    }
  ],

  coverageRegions: [
    "Kota Padang",
    "Kota Bukittinggi",
    "Kota Padang Panjang",
    "Kota Pariaman",
    "Kota Payakumbuh",
    "Kota Sawahlunto",
    "Kota Solok",
    "Kabupaten Agam",
    "Kabupaten Dharmasraya",
    "Kabupaten Kepulauan Mentawai",
    "Kabupaten Lima Puluh Kota",
    "Kabupaten Padang Pariaman",
    "Kabupaten Pasaman",
    "Kabupaten Pasaman Barat",
    "Kabupaten Pesisir Selatan",
    "Kabupaten Sijunjung",
    "Kabupaten Solok",
    "Kabupaten Solok Selatan",
    "Kabupaten Tanah Datar"
  ],

  coverageRegionDetails: [
    { name: "Kota Padang", capital: "Padang (Ibu Kota Provinsi)", lat: -0.9471, lng: 100.4172, zoom: 12 },
    { name: "Kota Bukittinggi", capital: "Bukittinggi", lat: -0.3055, lng: 100.3692, zoom: 13 },
    { name: "Kota Padang Panjang", capital: "Padang Panjang", lat: -0.4663, lng: 100.4067, zoom: 13 },
    { name: "Kota Pariaman", capital: "Pariaman", lat: -0.6267, lng: 100.1200, zoom: 13 },
    { name: "Kota Payakumbuh", capital: "Payakumbuh", lat: -0.2194, lng: 100.6319, zoom: 13 },
    { name: "Kota Sawahlunto", capital: "Sawahlunto", lat: -0.6789, lng: 100.7781, zoom: 13 },
    { name: "Kota Solok", capital: "Solok", lat: -0.7994, lng: 100.6542, zoom: 13 },
    { name: "Kabupaten Agam", capital: "Lubuk Basung", lat: -0.3236, lng: 100.0358, zoom: 10 },
    { name: "Kabupaten Dharmasraya", capital: "Pulau Punjung", lat: -0.9858, lng: 101.5033, zoom: 10 },
    { name: "Kabupaten Kepulauan Mentawai", capital: "Tuapejat (Sipora Utara)", lat: -2.0308, lng: 99.5867, zoom: 9 },
    { name: "Kabupaten Lima Puluh Kota", capital: "Sarilamak", lat: -0.1500, lng: 100.6667, zoom: 10 },
    { name: "Kabupaten Padang Pariaman", capital: "Parit Malintang", lat: -0.5736, lng: 100.2731, zoom: 11 },
    { name: "Kabupaten Pasaman", capital: "Lubuk Sikaping", lat: 0.1342, lng: 100.1672, zoom: 10 },
    { name: "Kabupaten Pasaman Barat", capital: "Simpang Ampek", lat: 0.0833, lng: 99.8167, zoom: 10 },
    { name: "Kabupaten Pesisir Selatan", capital: "Painan", lat: -1.3511, lng: 100.5756, zoom: 10 },
    { name: "Kabupaten Sijunjung", capital: "Muaro Sijunjung", lat: -0.6914, lng: 100.9619, zoom: 10 },
    { name: "Kabupaten Solok", capital: "Arosuka", lat: -0.9522, lng: 100.6533, zoom: 10 },
    { name: "Kabupaten Solok Selatan", capital: "Padang Aro", lat: -1.5667, lng: 101.2583, zoom: 10 },
    { name: "Kabupaten Tanah Datar", capital: "Batusangkar", lat: -0.4547, lng: 100.5928, zoom: 11 }
  ],

  /* ========================================================================
     STRUKTUR ORGANISASI & PROFIL PEJABAT / PEGAWAI
     - Untuk mengganti pejabat atau menambah anggota tim, cukup perbarui objek
       di bawah ini.
     - Foto resmi hanya digunakan untuk 5 pimpinan/ketua tim di folder
       `assets/images/pegawai/`. Anggota tim dan staf pelaksana ditampilkan
       sebagai daftar nama tanpa foto.
     ======================================================================== */
  organizationData: {
    head: {
      levelLabel: "Pimpinan Unit Pelaksana Teknis",
      title: "Kepala Balai Monitor SFRID Kelas II Padang",
      name: "Puput Adi Saputro, S.T., M.T.",
      photo: "assets/images/pegawai/kepala-balmon.jpg"
    },
    subhead: {
      levelLabel: "Kesekretariatan",
      title: "Kepala Subbagian Tata Usaha",
      name: "Firman Jaya, A.Md., S.S., M.M.",
      photo: "assets/images/pegawai/kasubbag-tu.jpg",
      membersTitle: "Staf Pelaksana Subbagian Tata Usaha",
      members: [
        { name: "Intan Merina" },
        { name: "Tirta Dhany" },
        { name: "Nasrullah" },
        { name: "Popi Sandora" },
        { name: "Riana Syafriyanti" },
        { name: "Darmil" },
        { name: "Fauzan Fitrah" },
        { name: "Ollivia Shadena" },
        { name: "Sri Handayani" },
        { name: "Yogi Ardya Putra" },
        { name: "Greas Carla" },
        { name: "Elfira" },
        { name: "Ardi Hidayat" }
      ]
    },
    teams: [
      {
        id: "tim-sarpras",
        levelLabel: "Tim Pelaksana",
        teamName: "Tim Sarana dan Prasarana Monitoring Layanan",
        leaderRole: "Ketua Tim Sarana dan Prasarana Monitoring Layanan",
        leaderName: "Erlisnawati",
        photo: "assets/images/pegawai/ketua-tim-sarpras.jpg",
        members: [
          { name: "Syamsuddin" },
          { name: "Gazali Syam" },
          { name: "Wiyono" },
          { name: "Elinurfemi" },
          { name: "Muchlis" },
          { name: "Agung Ikhsan Setiawan" },
          { name: "Cynthia Monica" }
        ]
      },
      {
        id: "tim-kualitas-layanan",
        levelLabel: "Tim Pelaksana",
        teamName: "Tim Bidang Kualitas Layanan Infrastruktur Digital",
        leaderRole: "Ketua Tim Bidang Kualitas Layanan Infrastruktur Digital",
        leaderName: "Hendry Junaidi",
        photo: "assets/images/pegawai/ketua-tim-kualitas-layanan.jpg",
        members: [
          { name: "Gazali Syam" },
          { name: "Wiyono" },
          { name: "M. Ilham" },
          { name: "Satria Budi Permata" },
          { name: "Tria Yuliandita" }
        ]
      },
      {
        id: "tim-monitoring-penertiban",
        levelLabel: "Tim Pelaksana",
        teamName: "Tim Monitoring dan Penertiban",
        leaderRole: "Ketua Tim Monitoring dan Penertiban",
        leaderName: "Kosar Manurung",
        photo: "assets/images/pegawai/ketua-tim-monitoring-penertiban.jpg",
        members: [
          { name: "Syamsuddin" },
          { name: "Gazali Syam" },
          { name: "M. Ilham" },
          { name: "Adrisoni" },
          { name: "Erlisnawati" },
          { name: "Siska Destalia" },
          { name: "Martina H. Hutapea" },
          { name: "Gusrian Antoni" },
          { name: "Satria Budi Permata" },
          { name: "Dicky Novriandi" },
          { name: "Agung Ikhsan Setiawan" },
          { name: "Harry Satria" },
          { name: "Tria Yuliandita" },
          { name: "Tirta Dhany" },
          { name: "Elva Agustina" }
        ]
      }
    ]
  }
};
