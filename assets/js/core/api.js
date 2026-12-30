/* ====================================================================================================
   PENGHUBUNG FRONTEND (HTML + JavaScript) DENGAN BACKEND (Laravel)

   Semua permintaan ke server lewat berkas ini. Urutannya:

     tugas.html                          tombol dan formulir
     assets/js/pages/tugas.js            membaca isian, lalu memanggil Server.tugas.buat(...)
     assets/js/core/api.js               Server.tugas.buat -> api('POST', 'tugas') -> fetch('/api/tugas')
     backend/routes/web.php              Route::post('tugas', ...) memilih controller
     backend/app/Http/Controllers/...    memeriksa hak akses, menyimpan ke MariaDB, membalas JSON

   Bagian 1: api()   satu-satunya tempat fetch() dipanggil
   Bagian 2: Server  daftar semua alamat API beserta controller yang menjawabnya
   ==================================================================================================== */

/* ===== Bagian 1: pengirim permintaan ===== */

// Halaman yang disajikan Laravel membawa <meta name="elma-api">: data berasal dari server, bukan localStorage.
const PAKAI_API = !!document.querySelector('meta[name="elma-api"]');
let tokenCsrf = '';

// alamatApi('tugas/{id}/nilai', { id: 't1' }) -> '/api/tugas/t1/nilai'
const alamatApi = (alamat, id = {}) =>
    '/api/' + alamat.replace(/\{(\w+)\}/g, (_, nama) => encodeURIComponent(id[nama]));

// Hasilnya selalu { ok, status, data, galat, kolom }. Galat 422 membawa kolom yang perlu disorot (sorotKolom).
// data: isi permintaan (objek menjadi JSON, FormData untuk unggah berkas), atau saringan ?a=b bila metodenya GET.
const api = async (metode, alamat, data, id, ulang = true) => {
    let url = alamatApi(alamat, id);
    const opsi = { method: metode, credentials: 'same-origin', headers: { Accept: 'application/json' } };
    if (metode === 'GET') {
        if (data) url += '?' + new URLSearchParams(data);
    } else opsi.headers['X-CSRF-TOKEN'] = tokenCsrf;
    if (data instanceof FormData) {
        // PHP hanya membaca berkas multipart pada POST, jadi metode PUT dititipkan lewat _method untuk Laravel
        if (metode === 'PUT') {
            opsi.method = 'POST';
            data.set('_method', 'PUT');
        }
        opsi.body = data;
    } else if (data && metode !== 'GET') {
        opsi.headers['Content-Type'] = 'application/json';
        opsi.body = JSON.stringify(data);
    }
    let r;
    try {
        r = await fetch(url, opsi);
    } catch {
        return { ok: false, status: 0, galat: 'Server ELMA tidak dapat dihubungi. Periksa koneksi, lalu coba lagi.' };
    }
    // token CSRF kedaluwarsa (419): ambil token baru sekali, lalu ulangi
    if (r.status === 419 && ulang && (await api('GET', 'sesi')).ok) return api(metode, alamat, data, id, false);
    const balasan = r.status === 204 ? null : await r.json().catch(() => null);
    if (alamat === 'sesi' && balasan?.csrf) tokenCsrf = balasan.csrf;
    if (r.status === 401 && alamat !== 'sesi') {
        sessionStorage.removeItem('me');
        sessionStorage.setItem('msg', 'Sesi Anda sudah berakhir. Silakan masuk lagi.');
        location.replace('index.html');
    }
    const galat = r.ok
        ? ''
        : r.status === 429
          ? 'Terlalu banyak percobaan. Tunggu sebentar, lalu coba lagi.'
          : balasan?.galat ||
            (r.status === 403
                ? 'Akun Anda tidak punya akses untuk tindakan ini.'
                : r.status === 404
                  ? 'Data tidak ditemukan. Mungkin sudah dihapus; muat ulang halaman.'
                  : 'Permintaan belum berhasil. Coba lagi.');
    return { ok: r.ok, status: r.status, data: balasan, galat, kolom: balasan?.kolom };
};

/* ===== Bagian 2: daftar alamat API =====
   Tulisan alamatnya sama persis dengan backend/routes/web.php, jadi bisa dicari langsung di sana (Ctrl+F).
   Komentar di ujung baris = controller Laravel yang menjawab. Kecocokannya diperiksa tests/api.spec.js. */
const Server = {
    // Masuk, keluar, dan siapa yang sedang masuk
    sesi: {
        cek: () => api('GET', 'sesi'), // SesiController::lihat
        masuk: data => api('POST', 'sesi', data), // SesiController::masuk
        keluar: () => api('DELETE', 'sesi'), // SesiController::keluar
        lupaPassword: data => api('POST', 'lupa-password', data) // SesiController::lupaPassword
    },
    profil: {
        gantiPassword: data => api('PUT', 'profil/password', data), // ProfilController::gantiPassword
        gantiFoto: formulir => api('PUT', 'profil/foto', formulir), // ProfilController::gantiFoto
        hapusFoto: () => api('DELETE', 'profil/foto') // ProfilController::hapusFoto
    },
    beranda: {
        ringkasan: () => api('GET', 'beranda') // BerandaController::ringkasan
    },
    notifikasi: {
        daftar: () => api('GET', 'notifikasi'), // NotifikasiController::daftar
        baca: id => api('PUT', 'notifikasi/{id}/dibaca', null, { id }), // NotifikasiController::baca
        bacaSemua: () => api('PUT', 'notifikasi/dibaca') // NotifikasiController::bacaSemua
    },

    // Data induk sekolah (admin)
    pengguna: {
        daftar: () => api('GET', 'pengguna'), // PenggunaController::daftar
        buat: data => api('POST', 'pengguna', data), // PenggunaController::buat
        ubah: (id, data) => api('PUT', 'pengguna/{id}', data, { id }), // PenggunaController::ubah
        hapus: id => api('DELETE', 'pengguna/{id}', null, { id }), // PenggunaController::hapus
        impor: data => api('POST', 'pengguna/impor', data) // PenggunaController::impor
    },
    rombel: {
        daftar: () => api('GET', 'rombel'), // PenggunaController::rombel
        buat: data => api('POST', 'rombel', data), // RombelController::buat
        ubah: (id, data) => api('PUT', 'rombel/{id}', data, { id }), // RombelController::ubah
        hapus: id => api('DELETE', 'rombel/{id}', null, { id }), // RombelController::hapus
        tambahMapel: (id, data) => api('POST', 'rombel/{id}/mapel', data, { id }) // RombelController::tambahMapel
    },
    pengaturan: {
        gantiSemester: data => api('PUT', 'pengaturan', data) // RombelController::gantiSemester
    },
    mapel: {
        daftar: saring => api('GET', 'mapel', saring), // AlurTugasController::mapel
        jawaban: (id, saring) => api('GET', 'mapel/{id}/jawaban', saring, { id }), // AlurTugasController::jawabanMapel
        buat: formulir => api('POST', 'mapel', formulir), // MapelController::buat
        ubah: (id, formulir) => api('PUT', 'mapel/{id}', formulir, { id }), // MapelController::ubah
        hapus: daftarId => api('DELETE', 'mapel', { id: daftarId }), // MapelController::hapus
        daftarkan: (id, siswa) => api('POST', 'mapel/{id}/anggota/{siswa}', null, { id, siswa }), // MapelController::daftarkan
        keluarkan: (id, siswa) => api('DELETE', 'mapel/{id}/anggota/{siswa}', null, { id, siswa }), // MapelController::keluarkan
        pindah: (id, siswa, data) => api('POST', 'mapel/{id}/anggota/{siswa}/pindah', data, { id, siswa }) // MapelController::pindah
    },
    jadwal: {
        daftar: () => api('GET', 'jadwal'), // JadwalController::daftar
        buat: data => api('POST', 'jadwal', data), // JadwalController::buat
        ubah: (id, data) => api('PUT', 'jadwal/{id}', data, { id }), // JadwalController::ubah
        hapus: id => api('DELETE', 'jadwal/{id}', null, { id }) // JadwalController::hapus
    },
    cadangan: {
        lihat: saring => api('GET', 'cadangan', saring), // CadanganController::lihat
        ganti: data => api('PUT', 'cadangan', data), // CadanganController::ganti
        kosongkan: () => api('DELETE', 'cadangan') // CadanganController::kosongkan
    },

    // Kegiatan belajar
    materi: {
        daftar: () => api('GET', 'materi'), // MateriController::daftar
        buat: formulir => api('POST', 'materi', formulir), // MateriController::buat
        ubah: (id, formulir) => api('PUT', 'materi/{id}', formulir, { id }), // MateriController::ubah
        hapus: id => api('DELETE', 'materi/{id}', null, { id }), // MateriController::hapus
        dilihat: id => api('PUT', 'materi/{id}/dilihat', null, { id }), // MateriController::dilihat
        selesai: (id, data) => api('PUT', 'materi/{id}/selesai', data, { id }) // MateriController::selesai
    },
    tugas: {
        daftar: () => api('GET', 'tugas'), // AlurTugasController::tugas
        buat: formulir => api('POST', 'tugas', formulir), // AlurTugasController::buat
        ubah: (id, formulir) => api('PUT', 'tugas/{id}', formulir, { id }), // AlurTugasController::ubah
        hapus: id => api('DELETE', 'tugas/{id}', null, { id }), // AlurTugasController::hapus
        jawaban: id => api('GET', 'tugas/{id}/jawaban', null, { id }), // AlurTugasController::jawaban
        kumpulkan: (id, formulir) => api('PUT', 'tugas/{id}/jawaban', formulir, { id }), // AlurTugasController::kumpul
        nilaiSemua: (id, data) => api('PUT', 'tugas/{id}/nilai', data, { id }), // AlurTugasController::nilaiBanyak
        riwayat: () => api('GET', 'riwayat') // AlurTugasController::riwayat
    },
    jawaban: {
        nilai: (id, data) => api('PUT', 'jawaban/{id}/nilai', data, { id }), // AlurTugasController::nilai
        komentari: (id, data) => api('POST', 'jawaban/{id}/komentar', data, { id }) // AlurTugasController::tambahKomentar
    },
    kuis: {
        daftar: () => api('GET', 'kuis'), // KuisController::daftar
        buat: data => api('POST', 'kuis', data), // KuisController::buat
        ubah: (id, data) => api('PUT', 'kuis/{id}', data, { id }), // KuisController::ubah
        hapus: (id, data) => api('DELETE', 'kuis/{id}', data, { id }), // KuisController::hapus
        mulai: id => api('POST', 'kuis/{id}/mulai', null, { id }), // KuisController::mulai
        jawab: (id, data) => api('PUT', 'kuis/{id}/jawaban', data, { id }), // KuisController::jawab
        kumpulkan: (id, data) => api('POST', 'kuis/{id}/kumpul', data, { id }), // KuisController::kumpul
        hasil: id => api('GET', 'kuis/{id}/hasil', null, { id }) // KuisController::hasil
    },
    presensi: {
        daftar: () => api('GET', 'presensi'), // PresensiController::daftar
        simpan: data => api('PUT', 'presensi', data), // PresensiController::simpan
        hapus: (id, data) => api('DELETE', 'presensi/{id}', data, { id }) // PresensiController::hapus
    },
    forum: {
        daftar: () => api('GET', 'forum'), // ForumController::daftar
        kirim: data => api('POST', 'forum', data), // ForumController::kirim
        hapus: id => api('DELETE', 'forum/{id}', null, { id }), // ForumController::hapus
        balas: (id, data) => api('POST', 'forum/{id}/balasan', data, { id }), // ForumController::balas
        hapusBalasan: (id, balasan) => api('DELETE', 'forum/{id}/balasan/{balasan}', null, { id, balasan }), // ForumController::hapusBalasan
        hapusPengumuman: id => api('DELETE', 'pengumuman/{id}', null, { id }) // ForumController::hapusPengumuman
    },

    // Hasil belajar
    laporan: {
        lihat: saring => api('GET', 'laporan', saring) // LaporanController::lihat
    },
    rapor: {
        pilihan: saring => api('GET', 'rapor/pilihan', saring), // RaporController::pilihan
        lihat: saring => api('GET', 'rapor', saring), // RaporController::lihat
        simpanCatatan: data => api('PUT', 'rapor/catatan', data) // RaporController::catatan
    },

    // Alamat berkas untuk href/src: browser yang mengambilnya, jadi tidak lewat fetch()
    berkas: {
        foto: id => alamatApi('foto/{id}', { id }), // ProfilController::foto
        materi: id => alamatApi('materi/{id}/berkas', { id }), // MateriController::berkas
        lampiranTugas: id => alamatApi('tugas/{id}/lampiran', { id }), // AlurTugasController::lampiran
        jawaban: id => alamatApi('jawaban/{id}/berkas', { id }), // AlurTugasController::berkasJawaban
        semuaJawaban: id => alamatApi('tugas/{id}/berkas.zip', { id }) // AlurTugasController::berkasZip
    }
};
