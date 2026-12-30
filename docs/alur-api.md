# Alur dari HTML ke backend

Semua permintaan ke server lewat satu berkas: [`assets/js/core/api.js`](../assets/js/core/api.js).

```text
halaman.html  ->  assets/js/pages/halaman.js  ->  assets/js/core/api.js  ->  backend/routes/web.php  ->  Controller  ->  MariaDB
  tombol            membaca isian                   mengirim fetch()          memilih controller      aturan & simpan
```

Balasannya berupa JSON dan kembali lewat jalur yang sama, lalu ditampilkan oleh JavaScript halaman.

## Isi api.js

| Bagian | Isi |
|---|---|
| `api()` | Satu-satunya tempat `fetch()` dipanggil. Memasang token CSRF, mengirim data, dan mengubah galat menjadi pesan |
| `Server` | Daftar semua alamat API. Komentar di ujung baris adalah controller Laravel yang menjawab |

## Contoh 1: masuk (login)

| Langkah | Berkas | Yang dicari (Ctrl+F) |
|---|---|---|
| 1. Pengguna menekan tombol Masuk | `index.html` | `id="go"` |
| 2. JavaScript membaca username dan password | `assets/js/pages/login.js` | `Server.sesi.masuk` |
| 3. Permintaan dikirim ke `/api/sesi` | `assets/js/core/api.js` | `masuk:` |
| 4. Laravel memilih controller | `backend/routes/web.php` | `Route::post('sesi'` |
| 5. Password diperiksa dan sesi dibuat | `backend/app/Http/Controllers/SesiController.php` | `function masuk` |

## Contoh 2: guru memberi nilai

| Langkah | Berkas | Yang dicari (Ctrl+F) |
|---|---|---|
| 1. Guru menekan Simpan nilai | `penilaian.html` | `Simpan nilai` |
| 2. JavaScript membaca nilai dan umpan balik | `assets/js/pages/penilaian.js` | `Server.jawaban.nilai` |
| 3. Permintaan dikirim ke `/api/jawaban/{id}/nilai` | `assets/js/core/api.js` | `jawaban/{id}/nilai` |
| 4. Laravel memilih controller | `backend/routes/web.php` | `jawaban/{id}/nilai` |
| 5. Peran guru dan isian diperiksa | `backend/app/Http/Controllers/AlurTugasController.php` | `function nilai(` |
| 6. Nilai disimpan dan siswa diberi notifikasi | `backend/app/Services/AlurTugas.php` | `function beriNilai(` |

## Mencari kode fitur lain

1. Buka `assets/js/pages/<nama halaman>.js`, lalu cari `Server.`. Data awal halaman dimuat di `muatData` dalam `assets/js/core/data.js`.
2. Buka `assets/js/core/api.js` dan cari nama fungsinya. Alamat dan controller-nya ada di baris yang sama.
3. Buka controller itu di `backend/app/Http/Controllers/`.

## Menunjukkannya langsung di browser

Jalankan ELMA lewat Laravel, tekan **F12**, buka tab **Network**, pilih **Fetch/XHR**, lalu lakukan aksinya. Baris yang muncul
menampilkan alamat `/api/...`, data yang dikirim (**Payload**), dan balasan server (**Response**).
Jangan buka Payload saat login di depan kelas, karena password yang diketik terlihat di sana.
