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
    serviceVerificationDate: "10 Desember 2026",
    centerContact: {
      agency: "Direktorat Jenderal Infrastruktur Digital (DJID) — Kementerian Komdigi",
      callCenter: "159",
      callCenterExtension: "Ext. 2",
      callCenterHours: "Senin – Jumat: 07.00 – 17.00 WIB",
      whatsappNumber: "628111100159",
      whatsappDisplay: "0811-1100-159 (WAYAN)",
      email: "callcenter_djid@komdigi.go.id",
      portalUrl: "https://pelayanansdppi.postel.go.id/",
      disturbancePortalUrl: "https://laporgangguansfr.postel.go.id/",
      spidAddress: "Sentra Pelayanan Infrastruktur Digital (SPID), Gedung Menara Danareksa Lt. UG, Jl. Medan Merdeka Selatan No. 14, Jakarta 10110"
    },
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

  maklumatPelayanan: {
    id: "maklumat-pelayanan",
    badge: "Komitmen Pelayanan Publik",
    title: "Maklumat Pelayanan",
    subtitle: "Balai Monitor Spektrum Frekuensi Radio dan Infrastruktur Digital Kelas II Padang",
    pdfUrl: "assets/documents/maklumat-pelayanan.pdf",
    downloadName: "Maklumat-Pelayanan-Balmon-SFRID-Kelas-II-Padang.pdf"
  },

  services: [
    {
      id: "perizinan-sfr",
      icon: "radio",
      categoryBadge: "Kewenangan Pusat (DJID) & Asistensi UPT",
      title: "Perizinan Spektrum Frekuensi Radio",
      shortDesc: "Informasi resmi perbedaan ISR, IPFR, dan Izin Kelas beserta jalur OSS pelaku usaha, jalur nonpelaku usaha/instansi pemerintah, persyaratan, waktu penyelesaian 1 hari kerja, dan tarif BHP.",
      description:
        "Perizinan penggunaan spektrum frekuensi radio mencakup Izin Stasiun Radio (ISR), Izin Pita Frekuensi Radio (IPFR), dan Izin Kelas sesuai ketentuan Direktorat Jenderal Infrastruktur Digital (DJID) Kementerian Komunikasi dan Digital RI.",
      authorityNote:
        "Pembagian Kewenangan: Penerbitan dan penatausahaan izin (ISR dan IPFR) merupakan kewenangan DJID pusat melalui sistem perizinan daring terintegrasi. Balai Monitor SFRID Kelas II Padang sebagai Unit Pelaksana Teknis (UPT) menyelenggarakan layanan informasi regulasi, konsultasi teknis, pendampingan pengisian data permohonan, serta pemantauan dan pengawasan kepatuhan penggunaan spektrum di wilayah Provinsi Sumatera Barat.",
      subTypes: [
        {
          name: "Izin Stasiun Radio (ISR)",
          summary: "Izin penggunaan spektrum frekuensi radio dalam bentuk kanal frekuensi radio tertentu untuk mengoperasikan stasiun radio (dinas tetap, bergerak darat, maritim, penerbangan, penyiaran, maupun satelit)."
        },
        {
          name: "Izin Pita Frekuensi Radio (IPFR)",
          summary: "Izin penggunaan spektrum frekuensi radio dalam bentuk pita frekuensi radio untuk mengoperasikan seluruh stasiun radio pada wilayah tertentu melalui mekanisme seleksi atau formula/evaluasi."
        },
        {
          name: "Izin Kelas (Class License)",
          summary: "Izin penggunaan spektrum yang melekat pada alat/perangkat telekomunikasi tersertifikasi dan memenuhi standar teknis (seperti RLAN, SRD, LPWAN, dan PMR sesuai PM Kominfo No. 2/2023 jo. PM Komdigi No. 2/2025 & Kepmen Komdigi No. 12/2025), tanpa perlu mengajukan ISR per stasiun."
        }
      ],
      applicantTracks: [
        {
          title: "Pelaku Usaha / Badan Hukum (Jalur OSS)",
          desc: "Pelaku usaha yang diwajibkan berdasarkan ketentuan perizinan berusaha berbasis risiko (PP No. 28 Tahun 2025) wajib memiliki NIB melalui sistem OSS (oss.go.id) sebelum/terintegrasi dengan pengajuan izin pada sistem ISR/IPFR DJID."
        },
        {
          title: "Pemohon Nonpelaku Usaha / Instansi Pemerintah",
          desc: "Instansi pemerintah dan pemohon nonpelaku usaha mengajukan permohonan tanpa melalui OSS, langsung melalui fasilitas pelayanan DJID (isr.postel.go.id untuk ISR, serta e-telekomunikasi.komdigi.go.id untuk izin penyelenggaraan telekomunikasi khusus instansi pemerintah apabila dipersyaratkan)."
        }
      ],
      requirementGroups: [
        {
          title: "Persyaratan Permohonan ISR & IPFR",
          items: [
            "Akun e-Licensing pada sistem perizinan frekuensi resmi (https://isr.postel.go.id/), serta Nomor Induk Berusaha (NIB) melalui OSS (https://oss.go.id/id) khusus bagi pelaku usaha.",
            "Dokumen identitas & legalitas sesuai jalur: pelaku usaha melampirkan NIB, NPWP terkonfirmasi KSWP, akta badan hukum/pengesahan Kemenkumham, KTP penanggung jawab, dan surat kuasa (bila dikuasakan); instansi pemerintah melampirkan SK instansi, NPWP instansi, KTP penanggung jawab, dan surat perintah tugas/kuasa; pemohon perorangan sesuai ketentuan sub-layanan.",
            "Formulir permohonan dan isian data teknis penggunaan spektrum frekuensi radio (alamat dan titik koordinat stasiun radio, spesifikasi perangkat, tinggi/gain antena, lebar pita, daya pancar, atau konfigurasi jaringan sesuai jenis layanan) yang dinyatakan benar dan valid.",
            "Menggunakan alat dan/atau perangkat telekomunikasi yang telah tersertifikasi sesuai peruntukan serta memenuhi kelas emisi ITU.",
            "Tidak memiliki piutang Penerimaan Negara Bukan Pajak (PNBP) kepada Kementerian Komdigi dan memiliki Konfirmasi Status Wajib Pajak (KSWP).",
            "Melunasi Biaya Hak Penggunaan (BHP) Spektrum Frekuensi Radio sesuai Surat Pemberitahuan Pembayaran (SPP) apabila dikenakan."
          ]
        },
        {
          title: "Ketentuan Penggunaan Izin Kelas",
          items: [
            "Alat dan/atau perangkat telekomunikasi wajib telah memperoleh sertifikat perangkat telekomunikasi yang sah dari DJID.",
            "Pengoperasian wajib mematuhi batas pita frekuensi, daya pancar maksimum, dan ketentuan teknis pada PM Kominfo No. 2 Tahun 2023 jo. PM Komdigi No. 2 Tahun 2025 serta Kepmen Komdigi No. 12 Tahun 2025 (tidak memerlukan penerbitan ISR individual)."
          ]
        }
      ],
      requirements: [
        "Akun e-Licensing ISR (dan NIB melalui OSS bagi pelaku usaha wajib OSS).",
        "Identitas dan legalitas pemohon sesuai jalur (pelaku usaha vs instansi pemerintah/nonpelaku usaha).",
        "Data teknis stasiun radio, perangkat bersertifikat, dan pernyataan kebenaran dokumen.",
        "Bebas piutang PNBP, konfirmasi status wajib pajak (KSWP), dan pelunasan BHP bila dikenakan."
      ],
      procedures: [
        "Pembuatan atau aktivasi akun pada sistem OSS (khusus pelaku usaha sesuai ketentuan perizinan berusaha) dan akun fasilitas pelayanan DJID (isr.postel.go.id).",
        "Pengajuan permohonan sesuai jenis perizinan (ISR menurut dinas/sub-service atau IPFR; sedangkan pengguna Izin Kelas cukup memastikan perangkat tersertifikasi sesuai standar teknis).",
        "Pemenuhan dan pengunggahan persyaratan administratif serta parameter teknis stasiun radio secara daring (dapat didampingi melalui layanan konsultasi Balmon Padang).",
        "Evaluasi administrasi dan verifikasi kesesuaian parameter teknis alokasi spektrum oleh sistem dan tim evaluator DJID pusat.",
        "Pembayaran BHP Spektrum Frekuensi Radio apabila dikenakan melalui bank persepsi Host-to-Host / SIMPONI pada billing-isr.komdigi.go.id atau ipfr.komdigi.go.id (masa berlaku SPP ISR 30 hari kalender).",
        "Penerbitan dokumen perizinan elektronik (ISR atau IPFR) bertanda tangan elektronik (TTE) dan kode QR verifikasi.",
        "Pengelolaan izin selama masa berlaku, mencakup perpanjangan, pelaporan perubahan data administrasi (paling lambat 7 hari kerja sejak perubahan), permohonan perubahan parameter teknis, dan penghentian ISR sebelum jatuh tempo apabila tidak lagi digunakan."
      ],
      completionTime:
        "Berdasarkan SK Dir. LID No. 24 Tahun 2025: Penyelesaian permohonan ISR (baru, perubahan parameter teknis, maupun penghentian) ditetapkan 1 (satu) hari kerja sejak permohonan diterima secara lengkap (atau 1 hari kerja setelah pelunasan kekurangan bayar pada modifikasi yang menambah BHP). Penerbitan IPFR ditetapkan 1 (satu) hari kerja sejak diterimanya pelunasan BHP IPFR. (Catatan: 30 hari kalender adalah batas masa laku SPP pelunasan BHP, bukan waktu penyelesaian layanan).",
      fee:
        "Tarif BHP Spektrum Frekuensi Radio ditetapkan berdasarkan data parameter teknis dan zona lokasi sesuai PP No. 43 Tahun 2023, PM Kominfo No. 9 Tahun 2023, Kepmen Kominfo No. 526 Tahun 2023, serta PM Kominfo No. 1 Tahun 2024 jo. No. 7 Tahun 2024 (ketentuan tarif sampai dengan Rp0,00/0% bagi kriteria tertentu). Simulasi tersedia pada portal DJID. Layanan konsultasi & asistensi teknis di Balmon Padang tidak dikenakan biaya (Gratis).",
      serviceProduct:
        "Dokumen elektronik Izin Stasiun Radio (ISR) atau Izin Pita Frekuensi Radio (IPFR) bertanda tangan elektronik dan kode QR, serta pemanfaatan spektrum berbasis Izin Kelas pada perangkat bersertifikasi.",
      legalBasis: [
        "UU No. 36 Tahun 1999 tentang Telekomunikasi jo. UU No. 6 Tahun 2023 [Berlaku]",
        "PP No. 52 Tahun 2000 & PP No. 53 Tahun 2000 [Berlaku]",
        "PP No. 46 Tahun 2021 tentang Pos, Telekomunikasi, dan Penyiaran [Berlaku]",
        "PP No. 43 Tahun 2023 tentang Jenis dan Tarif Atas Jenis PNBP pada Kemkominfo [Berlaku]",
        "PP No. 28 Tahun 2025 tentang Penyelenggaraan Perizinan Berusaha Berbasis Risiko (mencabut PP No. 5 Tahun 2021) [Berlaku]",
        "PP No. 44 Tahun 2025 tentang Tata Cara Penetapan Tarif & Pengelolaan PNBP (menggantikan PP No. 58 Tahun 2020) [Berlaku]",
        "PM Kominfo No. 7 Tahun 2021 tentang Penggunaan Spektrum Frekuensi Radio [Berlaku]",
        "PM Kominfo No. 12 Tahun 2022 (TASFRI) & PM Kominfo No. 9 Tahun 2023 [Berlaku]",
        "PM Kominfo No. 2 Tahun 2023 jo. PM Komdigi No. 2 Tahun 2025 & Kepmen Komdigi No. 12 Tahun 2025 (Izin Kelas) [Berlaku]",
        "Kepmen Kominfo No. 526 Tahun 2023 & PM Kominfo No. 1 Tahun 2024 jo. No. 7 Tahun 2024 [Berlaku]",
        "PM Komdigi No. 1 Tahun 2025, PM Komdigi No. 3 Tahun 2025, & PM Komdigi No. 14 Tahun 2025 [Berlaku]",
        "SK Dir. LID No. 24 Tahun 2025 tentang Standar Pelayanan Perizinan SFR (07 Agustus 2025) [Berlaku]"
      ],
      officialLinks: [
        { label: "Buka Portal Resmi", url: "https://pelayanansdppi.postel.go.id/", kind: "portal" },
        { label: "Sistem Pengajuan ISR", url: "https://isr.postel.go.id/", kind: "system" },
        { label: "Perizinan Berusaha (OSS)", url: "https://oss.go.id/id", kind: "system" },
        { label: "Lihat Persyaratan Lengkap (IPFR)", url: "https://pelayanansdppi.postel.go.id/perizinan/bisnispemerintah/perizinan-pita-frekuensi-radio", kind: "detail" },
        { label: "Lihat Prosedur Lengkap (ISR)", url: "https://pelayanansdppi.postel.go.id/perizinan/bisnispemerintah/perizinan-stasiun-radio-dinas-bergerak-darat-land-mobile-private-standard-mobile-to-mobile", kind: "detail" },
        { label: "Simulasi BHP Frekuensi", url: "https://pelayanansdppi.postel.go.id/bhpsimulation", kind: "system" },
        {
          label: "Unduh Standar Pelayanan",
          url: "https://pelayanansdppi.postel.go.id/assets/pdf2/24%20-%2007082024%20-%20NON%20PARAF%20-%20SK%20STANDAR%20PELAYANAN%20SFR%202025.pdf",
          kind: "standard"
        },
        { label: "Ajukan Konsultasi", url: "kontak.html", kind: "consult" }
      ],
      contactNote: "Asistensi & Informasi Perizinan UPT Balmon Padang — upt_padang@postel.go.id"
    },
    {
      id: "konsultasi-informasi",
      icon: "message-square",
      categoryBadge: "Pelayanan Publik UPT Balmon Padang",
      title: "Konsultasi dan Informasi",
      shortDesc: "Konsultasi penggunaan spektrum frekuensi radio, informasi perizinan ISR/IPFR, regulasi teknis, pengawasan spektrum, dan pendampingan sistem pelayanan pusat oleh Balmon Padang.",
      description:
        "Layanan konsultasi dan pemberian informasi publik oleh Balai Monitor SFRID Kelas II Padang meliputi konsultasi penggunaan spektrum frekuensi radio, informasi perizinan ISR dan IPFR, informasi regulasi dan ketentuan teknis perangkat, informasi pengawasan dan pemantauan spektrum, pendampingan penggunaan sistem pelayanan pusat, serta informasi pelayanan publik sesuai kewenangan UPT.",
      authorityNote:
        "Pembagian Kewenangan: Pelayanan konsultasi tatap muka dan daring di wilayah Provinsi Sumatera Barat dilaksanakan langsung oleh UPT Balmon SFRID Kelas II Padang sesuai ruang lingkup UPT, serta berkoordinasi dengan unit pusat DJID apabila substansi memerlukan penetapan kebijakan atau kewenangan pusat.",
      requirements: [
        "Identitas singkat pemohon (nama lengkap serta kontak balasan aktif berupa email atau nomor telepon/WhatsApp).",
        "Uraian singkat pertanyaan, topik konsultasi, atau kendala penggunaan sistem pelayanan pusat yang ingin dikonsultasikan.",
        "Tidak memerlukan surat resmi untuk konsultasi umum; surat permohonan resmi hanya diperlukan untuk permintaan data atau informasi kelembagaan tertulis sesuai ketentuan keterbukaan informasi publik."
      ],
      procedures: [
        "Masyarakat menyampaikan pertanyaan atau permohonan konsultasi melalui kanal resmi Balmon Padang (loket pelayanan kantor, halaman Kontak website, email resmi upt_padang@postel.go.id, atau WhatsApp resmi Balmon Padang).",
        "Petugas pelayanan mencatat identitas pemohon dan mengidentifikasi kebutuhan informasi atau kendala layanan.",
        "Petugas memberikan informasi dan penjelasan sesuai regulasi yang berlaku, mendampingi akses sistem pelayanan pusat, atau meneruskan kepada tim teknis/unit berwenang.",
        "Pemohon menerima jawaban, panduan teknis, atau arahan tindak lanjut yang dibutuhkan."
      ],
      completionTime:
        "Dilayani pada jam pelayanan operasional Balmon Padang (Senin – Kamis: 08.00 – 16.00 WIB; Jumat: 08.00 – 16.30 WIB). Pertanyaan lanjutan yang memerlukan penelaahan teknis ditindaklanjuti sesuai ketentuan pelayanan publik yang berlaku.",
      fee: "Tidak dikenakan biaya (Gratis).",
      serviceProduct:
        "Jawaban konsultasi, informasi regulasi dan ketentuan teknis spektrum frekuensi radio, informasi pengawasan spektrum, serta pendampingan akses portal pelayanan pusat DJID.",
      legalBasis: [
        "UU No. 25 Tahun 2009 tentang Pelayanan Publik [Berlaku]",
        "UU No. 14 Tahun 2008 tentang Keterbukaan Informasi Publik [Berlaku]",
        "PP No. 96 Tahun 2012 tentang Pelaksanaan UU Pelayanan Publik [Berlaku]",
        "PM Komdigi No. 1 Tahun 2025 tentang Organisasi dan Tata Kerja Kementerian Komunikasi dan Digital [Berlaku]",
        "PM Komdigi No. 11 Tahun 2026 tentang OTK UPT Bidang Monitor Spektrum Frekuensi Radio dan Infrastruktur Digital [Berlaku]"
      ],
      officialLinks: [
        { label: "Ajukan Konsultasi", url: "kontak.html", kind: "consult" },
        { label: "WhatsApp Resmi Balmon Padang", url: "https://wa.me/628116600111", kind: "consult-wa", isOfficialWa: true },
        { label: "Buka Portal Resmi", url: "https://pelayanansdppi.postel.go.id/", kind: "portal" }
      ],
      contactNote: "Loket Pelayanan Publik Balmon Padang — upt_padang@postel.go.id • WA: 628116600111"
    },
    {
      id: "penanganan-gangguan",
      icon: "activity",
      categoryBadge: "Pengaduan Pusat & Penanganan Teknis UPT",
      title: "Penanganan Gangguan Spektrum Frekuensi Radio",
      shortDesc: "Penerimaan laporan gangguan sinyal, klarifikasi awal, analisis spektrum, pemantauan/direction finding, serta tindak lanjut penyelesaian interferensi di wilayah Sumatera Barat.",
      description:
        "Layanan pengaduan dan penanganan gangguan (interferensi) spektrum frekuensi radio yang mengganggu komunikasi penerbangan, maritim, kebencanaan, penyiaran, maupun layanan telekomunikasi berizin.",
      authorityNote:
        "Pembagian Kewenangan: Pelaporan gangguan secara nasional terintegrasi pada portal pusat DJID (laporgangguansfr.postel.go.id) dan Contact Center 159 (ext. 2), serta dapat disampaikan langsung melalui kanal resmi Balmon Padang. Pelaksanaan pemantauan spektrum, pelacakan sumber sinyal (direction finding), pemeriksaan lapangan, dan tindak lanjut penertiban di wilayah Provinsi Sumatera Barat dilaksanakan oleh UPT Balmon SFRID Kelas II Padang.",
      requirements: [
        "Identitas dan kontak pelapor yang dapat dihubungi (nama serta nomor telepon/WhatsApp atau alamat email).",
        "Lokasi terjadinya gangguan (alamat, wilayah kabupaten/kota, atau titik koordinat bila diketahui).",
        "Jenis layanan komunikasi yang terganggu (misalnya penerbangan, maritim, penyiaran, seluler, atau radio komunikasi dinas lainnya).",
        "Frekuensi atau kanal yang diketahui, apabila tersedia (masyarakat umum tidak diwajibkan melampirkan seluruh data teknis apabila tidak mengetahuinya).",
        "Waktu dan kronologi kejadian gangguan (tanggal, jam, dan sifat gangguan yang dirasakan).",
        "Identitas atau nomor Izin Stasiun Radio (ISR) apabila pelapor merupakan pemegang izin dan relevan dengan laporan.",
        "Bukti pendukung apabila tersedia (foto, video, tangkapan layar, atau rekaman suara gangguan)."
      ],
      procedures: [
        "Pelapor menyampaikan pengaduan melalui portal resmi laporgangguansfr.postel.go.id, Contact Center DJID 159 (ext. 2), atau kanal resmi Balmon Padang (halaman Kontak, email upt_padang@postel.go.id, maupun WhatsApp resmi Balmon Padang).",
        "Petugas melakukan penerimaan laporan, pencatatan, dan klarifikasi awal bersama pelapor.",
        "Tim teknis melakukan analisis spektrum serta pemeriksaan data perizinan dan parameter frekuensi terkait.",
        "Tim teknis melaksanakan pemantauan spektrum, pelacakan arah sinyal (direction finding), atau pemeriksaan lapangan sesuai kebutuhan.",
        "Dilakukan tindak lanjut penanganan dan/atau penertiban sumber interferensi sesuai kewenangan UPT dan peraturan perundang-undangan.",
        "Hasil penanganan gangguan disampaikan kepada pelapor."
      ],
      completionTime:
        "Berdasarkan Pasal 18 Perdirjen SDPPI No. 6 Tahun 2020: Pengaduan gangguan terhadap sistem komunikasi radio yang membahayakan keselamatan jiwa manusia, pertahanan keamanan negara, atau marabahaya diprioritaskan paling lambat 1 x 24 jam. Gangguan kategori umum ditangani sesuai prosedur teknis dan ketersediaan sumber daya penanganan gangguan di UPT (tidak ada janji waktu tetap di luar ketentuan regulasi resmi).",
      fee: "Tidak dikenakan biaya (Gratis).",
      serviceProduct:
        "Laporan hasil pemantauan/pemeriksaan spektrum dan tindak lanjut penyelesaian gangguan spektrum frekuensi radio.",
      legalBasis: [
        "UU No. 36 Tahun 1999 tentang Telekomunikasi jo. UU No. 6 Tahun 2023 [Berlaku]",
        "PP No. 53 Tahun 2000 & PP No. 46 Tahun 2021 [Berlaku]",
        "Perdirjen SDPPI No. 6 Tahun 2020 tentang Monitoring dan Penanganan Gangguan Spektrum Frekuensi Radio [Berlaku]",
        "Perdirjen SDPPI No. 3 Tahun 2024 tentang Tata Cara Pembinaan, Pengawasan, dan Pengenaan Sanksi [Berlaku]",
        "PM Komdigi No. 11 Tahun 2026 tentang OTK UPT Bidang Monitor Spektrum Frekuensi Radio dan Infrastruktur Digital [Berlaku]"
      ],
      officialLinks: [
        { label: "Buka Portal Resmi", url: "https://laporgangguansfr.postel.go.id/", kind: "portal" },
        {
          label: "Lihat Prosedur Lengkap",
          url: "https://infradigital.komdigi.go.id/artikel-monitoring-spektrum-frekuensi-radio-prosedur-penanganan-gangguan-11-610",
          kind: "detail"
        },
        { label: "SP4N-LAPOR! Nasional", url: "https://www.lapor.go.id/", kind: "portal" },
        { label: "Ajukan Konsultasi", url: "kontak.html", kind: "consult" }
      ],
      contactNote: "Tim Monitoring & Penertiban Balmon Padang — upt_padang@postel.go.id • Call Center DJID: 159 (ext. 2)"
    },
    {
      id: "sertifikasi-operator",
      icon: "award",
      categoryBadge: "Standar Pelayanan SOR (SK No. 25 Tahun 2025)",
      title: "Sertifikasi Operator Radio (SOR)",
      shortDesc: "Pengelompokan resmi SK No. 25 Tahun 2025: Sertifikat REOR (SOT, SOU, SRE II, SRE I) via reor.postel.go.id dan Sertifikat SJJD/SRC & SJJJ/LRC via serena.postel.go.id.",
      description:
        "Pelayanan sertifikasi kecakapan operator radio mengacu pada SK Dir. LID Nomor 25 Tahun 2025 tentang Standar Pelayanan Sertifikasi Operator Radio. Pada bagian ini disajikan layanan REOR (SOT, SOU, SRE II, SRE I) serta SJJD/SRC dan SJJJ/LRC secara terpisah sesuai sistem resminya; sedangkan layanan IAR, IKRAP, dan IKRAN yang juga termasuk dalam SK 25/2025 disajikan pada bagian tersendiri agar persyaratan dan alurnya jelas.",
      authorityNote:
        "Pembagian Kewenangan: Penerbitan sertifikat REOR, SJJD/SRC, dan SJJJ/LRC merupakan kewenangan DJID pusat. UPT Balmon SFRID Kelas II Padang menyelenggarakan Bimbingan Teknis sertifikasi SJJD/SJJJ di wilayah Sumatera Barat serta memberikan layanan informasi dan pendampingan pendaftaran daring. Catatan khusus REOR: Pengambilan fisik perpanjangan/penggantian sertifikat REOR di UPT dilayani pada 8 UPT yang ditunjuk (Medan, Tangerang, Semarang, Surabaya, Makassar, Batam, Samarinda, Manado) melalui antrean daring antrian.postel.go.id.",
      subTypes: [
        {
          name: "REOR — Sertifikat Operator Terbatas (SOT)",
          summary: "Kewenangan mengoperasikan perangkat GMDSS di wilayah Indonesia atau s.d. 25 nautical mile dari Stasiun Pantai (Sea Area A1). Sistem pengajuan: reor.postel.go.id."
        },
        {
          name: "REOR — Sertifikat Operator Umum (SOU)",
          summary: "Kewenangan mengoperasikan perangkat GMDSS di wilayah Indonesia dan Internasional (Sea Area A1, A2, A3, dan A4). Sistem pengajuan: reor.postel.go.id."
        },
        {
          name: "REOR — Sertifikat Radio Elektronika II (SRE II)",
          summary: "Kewenangan mengoperasikan dan memelihara perangkat radio maritim di wilayah Indonesia dan Internasional (Sea Area A1, A2, A3, dan A4). Sistem pengajuan: reor.postel.go.id."
        },
        {
          name: "REOR — Sertifikat Radio Elektronika I (SRE I)",
          summary: "Kewenangan mengoperasikan, memelihara, dan melakukan perbaikan perangkat radio maritim di wilayah Indonesia dan Internasional (Sea Area A1–A4). Sistem pengajuan: reor.postel.go.id."
        },
        {
          name: "Sertifikat Jarak Jangkau Dekat (SJJD / SRC)",
          summary: "Sertifikat kecakapan operator radio GMDSS non-konvensi SOLAS untuk mengoperasikan perangkat radio maritim VHF-DSC di Sea Area A1 perairan Indonesia (maks. 38 km dari Stasiun Pantai). Sistem pengajuan: serena.postel.go.id."
        },
        {
          name: "Sertifikat Jarak Jangkau Jauh (SJJJ / LRC)",
          summary: "Sertifikat kecakapan operator radio GMDSS non-konvensi SOLAS untuk mengoperasikan perangkat radio maritim MF-DSC, HF-DSC, dan VHF-DSC di Sea Area A1, A2, dan A3 perairan Indonesia. Sistem pengajuan: serena.postel.go.id."
        }
      ],
      requirementGroups: [
        {
          title: "REOR (SOT, SOU, SRE II, SRE I) — Permohonan Baru (reor.postel.go.id)",
          items: [
            "Mengajukan pendaftaran daring melalui sistem e-Licensing REOR (https://reor.postel.go.id/).",
            "Pindai (scan) Sertifikat GMDSS atau Surat Tanda Tamat Pendidikan dan Latihan (STTPL) dari Lembaga Diklat (Lemdik) REOR.",
            "Pindai KTP yang masih berlaku dan pas foto formal terbaru (NPWP bersifat opsional).",
            "Mengikuti pembelajaran di Lemdik REOR, mengikuti Ujian Negara REOR melalui CAT (https://cat.postel.go.id/), dinyatakan lulus, serta mengikuti pelantikan/pengukuhan."
          ]
        },
        {
          title: "REOR — Perpanjangan / Penggantian (reor.postel.go.id)",
          items: [
            "Diajukan paling cepat 12 bulan dan paling lambat 1 hari sebelum masa berlaku 5 tahun sertifikat berakhir.",
            "Pindai sertifikat REOR lama, KTP yang masih berlaku, dan pas foto terbaru (NPWP bersifat opsional).",
            "Surat Keterangan Kehilangan dari Kepolisian (khusus permohonan penggantian karena hilang).",
            "Pemesanan antrean pengambilan sertifikat di UPT yang ditunjuk melalui https://antrian.postel.go.id/."
          ]
        },
        {
          title: "SJJD/SRC & SJJJ/LRC (Non-SOLAS) — (serena.postel.go.id)",
          items: [
            "Pendaftaran daring melalui sistem SERENA (https://serena.postel.go.id/) atau dibantu petugas UPT paling lama 1 hari sebelum pelaksanaan Bimbingan Teknis.",
            "Pindai KTP yang masih berlaku dan pas foto diri berwarna terbaru ukuran 4x6 dengan latar belakang PUTIH (NPWP opsional).",
            "Mengikuti Bimbingan Teknis yang diselenggarakan UPT DJID (termasuk Balmon Padang), mengikuti pra-tes dan pasca-tes/evaluasi, serta dinyatakan lulus.",
            "Untuk penggantian sertifikat hilang/rusak: melampirkan surat permohonan, KTP, dan fotokopi sertifikat."
          ]
        }
      ],
      requirements: [
        "REOR Baru (reor.postel.go.id): Scan Sertifikat GMDSS/STTPL Lemdik REOR, KTP, pas foto terbaru, lulus UN REOR (CAT), dan pelantikan.",
        "REOR Perpanjangan/Penggantian: Scan sertifikat lama, KTP, pas foto terbaru, serta surat kehilangan Kepolisian bila hilang.",
        "SJJD/SRC & SJJJ/LRC (serena.postel.go.id): KTP, pas foto 4x6 berlatar putih, mengikuti Bimtek UPT DJID, pra-tes & pasca-tes hingga lulus."
      ],
      procedures: [
        "Pilih portal sesuai jenis sertifikasi: reor.postel.go.id untuk REOR (SOT, SOU, SRE II, SRE I) atau serena.postel.go.id untuk SJJD/SRC dan SJJJ/LRC.",
        "Buat akun dan unggah kelengkapan berkas persyaratan sesuai kategori permohonan (baru, perpanjangan, atau penggantian).",
        "Untuk REOR baru: ikuti diklat di Lemdik REOR, latihan materi pada seenow.postel.go.id, ikuti Ujian Negara CAT pada cat.postel.go.id, dan ikuti pelantikan.",
        "Untuk SJJD/SJJJ: setelah verifikasi berkas oleh panitia UPT, unduh kartu peserta, hadiri Bimbingan Teknis, dan ikuti evaluasi/pre-test & post-test.",
        "Untuk perpanjangan/penggantian REOR: jadwalkan pengambilan sertifikat pada UPT yang ditunjuk melalui antrian.postel.go.id.",
        "Sertifikat diterbitkan secara resmi dengan tanda tangan digital dan kode QR verifikasi (serta security printing untuk sertifikat REOR)."
      ],
      completionTime:
        "Sesuai SK Dir. LID No. 25 Tahun 2025: (1) REOR Baru: maksimal 3 hari kerja setelah pengumuman kelulusan ujian/pelantikan; (2) REOR Perpanjangan/Pergantian: 1 hari kerja setelah permohonan dinyatakan lengkap dan benar (laman informasi portal juga mencantumkan maksimal 5 hari kerja); (3) SJJD & SJJJ Baru: maksimal 5 hari kerja setelah pengumuman kelulusan bimbingan teknis.",
      fee: "Tidak dikenakan biaya (Gratis) sesuai SK Dir. LID No. 25 Tahun 2025.",
      serviceProduct:
        "Sertifikat REOR (SOT, SOU, SRE II, SRE I) berlaku 5 tahun dengan TTE, kode QR, & security printing; Sertifikat SJJD (SRC) dan SJJJ (LRC) berlaku seumur hidup dengan TTE & kode QR.",
      legalBasis: [
        "UU No. 36 Tahun 1999 tentang Telekomunikasi jo. UU No. 6 Tahun 2023 [Berlaku]",
        "PP No. 46 Tahun 2021 & PP No. 43 Tahun 2023 [Berlaku]",
        "PM Kominfo No. 2/PER/M.KOMINFO/03/2011 tentang Sertifikasi Radio Elektronika dan Operator Radio (REOR) [Berlaku]",
        "Perdirjen SDPPI No. 61 Tahun 2008 & No. 105 Tahun 2011 [Berlaku]",
        "Perdirjen SDPPI No. 5 Tahun 2020 tentang Juknis Sertifikasi Operator Radio GMDSS Non-Konvensi SOLAS [Berlaku]",
        "SK Dir. LID No. 25 Tahun 2025 tentang Standar Pelayanan Sertifikasi Operator Radio (07 Agustus 2025) [Berlaku]"
      ],
      officialLinks: [
        { label: "Sistem REOR (SOT/SOU/SRE)", url: "https://reor.postel.go.id/", kind: "system" },
        { label: "Sistem SERENA (SJJD/SJJJ)", url: "https://serena.postel.go.id/", kind: "system" },
        { label: "Sistem Ujian CAT", url: "https://cat.postel.go.id/", kind: "system" },
        { label: "Try Out & Materi (SeeNow)", url: "https://seenow.postel.go.id/", kind: "system" },
        {
          label: "Lihat Persyaratan Lengkap (REOR)",
          url: "https://pelayanansdppi.postel.go.id/sertifikasi/individu-1/sertifikasi-operator-radio-elektronika-dan-operator-radio-reor",
          kind: "detail"
        },
        {
          label: "Lihat Prosedur Lengkap (SJJD/SJJJ)",
          url: "https://pelayanansdppi.postel.go.id/sertifikasi/individu-1/sertifikasi-nelayan-sjjdsjjj-non-solas",
          kind: "detail"
        },
        {
          label: "Unduh Standar Pelayanan",
          url: "https://pelayanansdppi.postel.go.id/assets/pdf2/25%20-%2007082024%20-%20NON%20PARAF%20-%20SK%20STANDAR%20PELAYANAN%20SOR%202025.pdf",
          kind: "standard"
        },
        { label: "Ajukan Konsultasi", url: "kontak.html", kind: "consult" }
      ],
      contactNote: "Informasi & Bimtek Sertifikasi Operator Balmon Padang — upt_padang@postel.go.id"
    },
    {
      id: "unar",
      icon: "book-open",
      categoryBadge: "PM Kominfo 17/2018 & SK No. 25 Tahun 2025",
      title: "Ujian Negara Amatir Radio (UNAR), IAR dan IKRAP",
      shortDesc: "Penyelenggaraan UNAR tingkat Siaga, Penggalang, dan Penegak, penerbitan Izin Amatir Radio (IAR), serta pemisahan prosedur IKRAP (tanpa UNAR) pada portal iar-ikrap.postel.go.id.",
      description:
        "Pelayanan Ujian Negara Amatir Radio (UNAR) dan penerbitan Izin Amatir Radio (IAR) tingkat Siaga, Penggalang, dan Penegak, serta Izin Komunikasi Radio Antar Penduduk (IKRAP) berdasarkan PM Kominfo Nomor 17 Tahun 2018 dan SK Dir. LID Nomor 25 Tahun 2025.",
      authorityNote:
        "Pembagian Kewenangan: Sistem pendaftaran akun dan penerbitan dokumen elektronik IAR/IKRAP dikelola terpusat oleh DJID pada portal iar-ikrap.postel.go.id. UPT Balmon SFRID Kelas II Padang bertugas menyelenggarakan dan mengawasi pelaksanaan UNAR berbasis komputer (CAT), memverifikasi dokumen peserta, serta memberikan layanan informasi bagi peserta di wilayah Sumatera Barat.",
      subTypes: [
        {
          name: "IAR Tingkat Siaga",
          summary: "Tingkat kecakapan dasar amatir radio (awalan tanda panggilan/callsign YD atau YG) untuk kegiatan komunikasi amatir radio sesuai alokasi dan batas daya Tingkat Siaga."
        },
        {
          name: "IAR Tingkat Penggalang",
          summary: "Tingkat kecakapan menengah amatir radio (awalan callsign YC atau YF) yang diperoleh setelah lulus UNAR kenaikan tingkat dari Siaga."
        },
        {
          name: "IAR Tingkat Penegak",
          summary: "Tingkat kecakapan tertinggi/Extra amatir radio (awalan callsign YB atau YE) yang diperoleh setelah lulus UNAR kenaikan tingkat dari Penggalang."
        },
        {
          name: "Pengecualian UNAR Reguler (PM Kominfo 17/2018)",
          summary: "Tidak semua permohonan menempuh UNAR reguler yang sama: terdapat pengecualian terbatas antara lain bagi warga negara asing melalui perjanjian timbal balik (reciprocal license) serta penerbitan IAR Khusus kepada ORARI untuk kegiatan tertentu (seperti dukungan darurat bencana, eksperimen, JOTA, atau special call)."
        },
        {
          name: "IKRAP (Izin Komunikasi Radio Antar Penduduk)",
          summary: "Izin bagi masyarakat umum untuk komunikasi radio antar warga (non-komersial/koordinasi lokal). Berbeda dengan IAR, permohonan IKRAP diproses tanpa melalui UNAR."
        }
      ],
      requirementGroups: [
        {
          title: "Persyaratan UNAR & IAR (iar-ikrap.postel.go.id)",
          items: [
            "Memiliki akun aktif pada sistem e-Licensing resmi (https://iar-ikrap.postel.go.id/).",
            "Pindai (scan) KTP yang masih berlaku; bagi peserta berusia di bawah 17 tahun wajib melampirkan surat keterangan/tidak keberatan dari orang tua, wali, atau kepala sekolah.",
            "Pas foto berwarna terbaru dengan latar belakang MERAH.",
            "Dokumen pendukung kenaikan tingkat, IAR Khusus, atau lisensi timbal balik (WNA) sesuai ketentuan PM Kominfo No. 17 Tahun 2018 apabila relevan.",
            "Mengikuti dan dinyatakan lulus Ujian Negara Amatir Radio (UNAR) berbasis CAT (kecuali kategori pengecualian sesuai peraturan)."
          ]
        },
        {
          title: "Persyaratan IKRAP — Tanpa UNAR (iar-ikrap.postel.go.id)",
          items: [
            "Warga Negara Indonesia (WNI) dibuktikan dengan pindai KTP yang masih berlaku.",
            "Pas foto berwarna terbaru dengan latar belakang BIRU.",
            "Memiliki akun aktif pada portal https://iar-ikrap.postel.go.id/ dengan email dan nomor telepon aktif (tidak memerlukan UNAR).",
            "Pemegang IKRAP wajib mendaftarkan keanggotaan pada organisasi KRAP resmi yang diakui (RAPI) paling lambat 30 hari sejak IKRAP diterbitkan sesuai ketentuan PM Kominfo No. 17 Tahun 2018."
          ]
        }
      ],
      procedureGroups: [
        {
          title: "Prosedur UNAR & Penerbitan IAR",
          items: [
            "Pendaftaran dan aktivasi akun secara daring melalui portal https://iar-ikrap.postel.go.id/.",
            "Pengajuan permohonan UNAR dengan memilih tingkat kecakapan (Siaga, Penggalang, atau Penegak) dan jadwal/UPT penyelenggara (Balmon Padang).",
            "Pemenuhan serta verifikasi dokumen persyaratan peserta secara daring oleh panitia.",
            "Persiapan materi dan latihan soal (try out) melalui aplikasi pembelajaran daring https://seenow.postel.go.id/.",
            "Pelaksanaan ujian UNAR berbasis komputer pada aplikasi CAT (https://cat.postel.go.id/) sesuai tata tertib pengawas.",
            "Pengumuman hasil kelulusan UNAR secara resmi melalui sistem.",
            "Penerbitan IAR elektronik bertanda tangan digital & kode QR, serta pengelolaan izin (perpanjangan, perubahan data, atau kenaikan tingkat)."
          ]
        },
        {
          title: "Prosedur Permohonan IKRAP (Tanpa UNAR)",
          items: [
            "Pendaftaran dan aktivasi akun pada portal https://iar-ikrap.postel.go.id/.",
            "Pengajuan permohonan IKRAP secara daring dengan mengunggah pindai KTP dan pas foto berlatar belakang BIRU (tanpa ujian UNAR).",
            "Verifikasi kelengkapan pendaftaran oleh sistem/petugas dan penerbitan IKRAP elektronik bertanda tangan digital & kode QR.",
            "Pendaftaran keanggotaan organisasi KRAP resmi dalam 30 hari serta pengelolaan perpanjangan masa berlaku izin (5 tahun)."
          ]
        }
      ],
      requirements: [
        "IAR / UNAR: Akun iar-ikrap.postel.go.id, scan KTP (atau surat wali/sekolah bila <17 tahun), pas foto latar MERAH, dan lulus UNAR (kecuali kategori pengecualian PM 17/2018).",
        "IKRAP (Tanpa UNAR): WNI, scan KTP, pas foto latar BIRU, akun iar-ikrap.postel.go.id, dan wajib mendaftar keanggotaan organisasi KRAP maksimal 30 hari setelah izin terbit."
      ],
      procedures: [
        "Pendaftaran akun dan pengajuan permohonan pada https://iar-ikrap.postel.go.id/ (memilih jalur UNAR/IAR atau IKRAP).",
        "Pemenuhan dan verifikasi dokumen persyaratan peserta sesuai jenis izin yang diajukan.",
        "Untuk pemohon IAR: pembelajaran mandiri di https://seenow.postel.go.id/ dan pelaksanaan UNAR via https://cat.postel.go.id/ bersama UPT Balmon Padang.",
        "Pengumuman hasil UNAR dan penerbitan dokumen elektronik IAR/IKRAP bertanda tangan digital dan kode QR, diikuti pengelolaan izin (perpanjangan/perubahan)."
      ],
      completionTime:
        "Sesuai SK Dir. LID No. 25 Tahun 2025: IAR diterbitkan 1 (satu) hari kerja setelah pengumuman kelulusan ujian (pada portal informasi juga tercantum dapat diunduh pada hari yang sama setelah lulus); IKRAP diterbitkan 1 (satu) hari kerja setelah pendaftaran dinyatakan lengkap.",
      fee:
        "Tidak dikenakan biaya (Gratis) sesuai SK Dir. LID No. 25 Tahun 2025. (Apabila terdapat ketentuan PNBP tertentu berdasarkan peraturan tarif yang berlaku, pembayaran hanya dilakukan melalui kanal resmi bank persepsi sesuai tagihan/SPP sistem).",
      serviceProduct:
        "Izin Amatir Radio (IAR) atau Izin Komunikasi Radio Antar Penduduk (IKRAP) elektronik bertanda tangan digital dan kode QR.",
      legalBasis: [
        "UU No. 36 Tahun 1999 tentang Telekomunikasi jo. UU No. 6 Tahun 2023 [Berlaku]",
        "PP No. 53 Tahun 2000 & PP No. 46 Tahun 2021 [Berlaku]",
        "PM Kominfo No. 17 Tahun 2018 tentang Kegiatan Amatir Radio dan Komunikasi Radio Antar Penduduk [Berlaku — Putusan MA No. 41 P/HUM/2022]",
        "SK Dir. LID No. 25 Tahun 2025 tentang Standar Pelayanan Sertifikasi Operator Radio (07 Agustus 2025) [Berlaku]"
      ],
      officialLinks: [
        { label: "Buka Portal IAR & IKRAP", url: "https://iar-ikrap.postel.go.id/", kind: "system" },
        { label: "Sistem Ujian CAT", url: "https://cat.postel.go.id/", kind: "system" },
        { label: "Pembelajaran & Try Out (SeeNow)", url: "https://seenow.postel.go.id/", kind: "system" },
        {
          label: "Lihat Persyaratan Lengkap",
          url: "https://pelayanansdppi.postel.go.id/sertifikasi/individu-1/izin-amatir-radio-iar-dan-izin-komunikasi-radio-antar-penduduk-ikrap",
          kind: "detail"
        },
        {
          label: "Unduh Standar Pelayanan",
          url: "https://pelayanansdppi.postel.go.id/assets/pdf2/25%20-%2007082024%20-%20NON%20PARAF%20-%20SK%20STANDAR%20PELAYANAN%20SOR%202025.pdf",
          kind: "standard"
        },
        { label: "Ajukan Konsultasi", url: "kontak.html", kind: "consult" }
      ],
      contactNote: "Panitia UNAR Balmon SFRID Kelas II Padang — upt_padang@postel.go.id • iar-ikrap.postel.go.id"
    },
    {
      id: "komunikasi-radio-perikanan",
      icon: "shieldCheck",
      categoryBadge: "PM Kominfo 8/2023 & Kepmen 291/2024",
      title: "Komunikasi Radio Perikanan (IKRAN)",
      shortDesc: "Izin Komunikasi Radio Perikanan (IKRAN) untuk frekuensi HF Non-GMDSS sektor perikanan melalui Bimbingan Teknis UPT dan portal SERENA (berbeda dari IKRAP).",
      description:
        "Izin Komunikasi Radio Perikanan (IKRAN) adalah izin khusus bagi nelayan, nakhoda, pemilik kapal, serta pelaku usaha/operator sektor perikanan untuk mendirikan, memiliki, dan mengoperasikan stasiun radio komunikasi umum pada frekuensi High Frequency (HF) Non-GMDSS guna mendukung keselamatan pelayaran di laut serta mencegah interferensi terhadap frekuensi penerbangan maupun dinas vital lainnya. IKRAN berbeda dari IKRAP (KRAP masyarakat umum).",
      authorityNote:
        "Pembagian Kewenangan: UPT Balai Monitor SFRID Kelas II Padang melaksanakan verifikasi pendaftaran peserta, Bimbingan Teknis (Bimtek), serta evaluasi pra-tes dan pasca-tes di wilayah Sumatera Barat melalui portal SERENA (serena.postel.go.id). Penerbitan IKRAN elektronik dan callsign otomatis dilakukan oleh DJID pusat setelah laporan kelulusan diunggah oleh UPT.",
      requirements: [
        "Pendaftaran permohonan secara daring melalui sistem SERENA (https://serena.postel.go.id/), dapat dibantu petugas UPT Balmon Padang.",
        "Pindai (scan) Kartu Tanda Penduduk (KTP) yang masih berlaku.",
        "Pas foto berwarna terbaru dengan latar belakang PUTIH.",
        "Pindai Kartu Pelaku Usaha Kelautan dan Perikanan (KUSUKA) atau Surat Pernyataan HNSI / surat keterangan instansi atau pelabuhan perikanan setempat sesuai ketentuan.",
        "Mengikuti Bimbingan Teknis (Bimtek) yang diselenggarakan UPT DJID (Balmon Padang), mengikuti pra-tes dan pasca-tes (post-test), serta dinyatakan lulus."
      ],
      procedures: [
        "Nelayan atau pelaku sektor perikanan mendaftarkan permohonan pada portal SERENA (https://serena.postel.go.id/) atau menghubungi/mendatangi UPT Balmon Padang untuk pendampingan pendaftaran.",
        "Petugas UPT melakukan verifikasi dokumen (KTP, pas foto berlatar putih, dan KUSUKA/Surat Pernyataan HNSI) serta menetapkan jadwal Bimbingan Teknis.",
        "Peserta mengikuti Bimbingan Teknis tata cara komunikasi radio sektor perikanan serta mengikuti pra-tes dan pasca-tes.",
        "Setelah peserta dinyatakan lulus, UPT Balmon Padang mengunggah laporan penyelenggaraan dan hasil kelulusan ke sistem SERENA.",
        "Sistem DJID menerbitkan IKRAN elektronik beserta callsign stasiun radio nelayan yang dilengkapi tanda tangan digital dan kode QR."
      ],
      completionTime:
        "Sesuai SK Dir. LID No. 25 Tahun 2025: IKRAN Baru maksimal 4 (empat) hari kerja setelah permohonan dinyatakan lengkap (laman informasi pelayanan DJID juga mencantumkan maksimal 3 hari kerja setelah lulus dan UPT mengunggah laporan penyelenggaraan); IKRAN Perpanjangan 1 (satu) hari kerja setelah pendaftaran dinyatakan lengkap dan benar.",
      fee: "Tidak dikenakan biaya (Gratis) sesuai SK Dir. LID No. 25 Tahun 2025.",
      serviceProduct:
        "Izin Komunikasi Radio Perikanan (IKRAN) elektronik dan Callsign untuk pengoperasian frekuensi HF Non-GMDSS sektor perikanan bertanda tangan digital dan kode QR.",
      legalBasis: [
        "UU No. 36 Tahun 1999 tentang Telekomunikasi jo. UU No. 6 Tahun 2023 [Berlaku]",
        "PM Kominfo No. 8 Tahun 2023 tentang Komunikasi Radio Umum untuk Mendukung Kegiatan Sektor Perikanan [Berlaku]",
        "Kepmen Kominfo No. 291 Tahun 2024 tentang Pedoman Komunikasi Radio Umum untuk Mendukung Kegiatan Sektor Perikanan [Berlaku]",
        "Kepdirjen SDPPI No. 128 Tahun 2022 (rujukan historis uji coba komunikasi nelayan pada portal DJID)",
        "SK Dir. LID No. 25 Tahun 2025 tentang Standar Pelayanan Sertifikasi Operator Radio (07 Agustus 2025) [Berlaku]"
      ],
      officialLinks: [
        { label: "Buka Sistem SERENA", url: "https://serena.postel.go.id/", kind: "system" },
        {
          label: "Lihat Persyaratan Lengkap",
          url: "https://pelayanansdppi.postel.go.id/sertifikasi/individu-1/izin-komunikasi-radio-antar-nelayan",
          kind: "detail"
        },
        {
          label: "Unduh Standar Pelayanan",
          url: "https://pelayanansdppi.postel.go.id/assets/pdf2/25%20-%2007082024%20-%20NON%20PARAF%20-%20SK%20STANDAR%20PELAYANAN%20SOR%202025.pdf",
          kind: "standard"
        },
        { label: "Ajukan Konsultasi", url: "kontak.html", kind: "consult" }
      ],
      contactNote: "Layanan Bimtek & Pendampingan IKRAN Balmon Padang — upt_padang@postel.go.id • serena.postel.go.id"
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
      photo: "assets/images/pegawai/kepala-balmon-1.jpg",
      photos: [
        "assets/images/pegawai/kepala-balmon-1.jpg",
        "assets/images/pegawai/kepala-balmon-2.jpg"
      ]
    },
    subhead: {
      levelLabel: "Kesekretariatan",
      title: "Kepala Subbagian Tata Usaha",
      name: "Firman Jaya, A.Md., S.S., M.M.",
      photo: "assets/images/pegawai/firman-jaya.jpg",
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
        photo: "assets/images/pegawai/erlisnawati.jpg",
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
        photo: "assets/images/pegawai/hendry-junaidi.jpg",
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
        photo: "assets/images/pegawai/kosar-manurung.jpg",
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
