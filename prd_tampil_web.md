# Product Requirements Document (PRD) — TAMPIL Web

## 1. Identitas & Ringkasan Produk

- **Judul Proyek:** TAMPIL: Pengembangan Website AI Communication Coach untuk Meningkatkan Kemampuan Komunikasi Lisan Berbasis Kecerdasan Buatan
- **Deskripsi Sistem:** TAMPIL adalah platform pembelajaran berbasis website yang dirancang untuk membantu pelajar dan mahasiswa meningkatkan kemampuan komunikasi lisan secara bertahap dan terukur melalui siklus belajar terstruktur: *Pelajari Materi -> Latihan Studi Kasus -> Perekaman & Analisis STT -> Penilaian & AI Coaching Groq LLM -> Retest & Pantau Progres*.
- **Target Pengguna:** Pelajar (SMA/SMK) dan mahasiswa.
- **Repositori Resmi:** `https://github.com/sendyagus/Tampil-web.git`
  - **Status:** Public (didaftarkan pada Google Sheet mata kuliah).
  - **Pemilik Host Repo:** Sendy (mengelola *collaborator* Bika dan Deifta).
  - **Ketua Kelompok:** Bika (mengelola struktur proyek, *code review*, dan integrasi PR ke `main`).

## 2. Struktur Tim & Pembagian Tugas (Jobdesk Terbaru)

| Personel | Peran & Branch Kerja | Cakupan Fitur PRD | Cakupan Dokumentasi Individu (`DOKUMENTASI/`) |
| :--- | :--- | :--- | :--- |
| **Bika** | Ketua Kelompok (`main` / `feat/bika-*`) | **F0** Landing Page, **F1** Auth & Profil, **F2** Materi Bertahap, integrasi navigasi utama | **Tahap 1:** Landing Page & Login/Register; **Tahap 2:** Profil & Pengaturan Akun; **Tahap 3:** Daftar & Detail Materi Bertahap |
| **Sendy** | Anggota 1 & Repo Host (`sendy` / `feat/sendy-*`) | Setup *collaborator* & visibilitas repo, **F3** Studi Kasus, **F4** Web Audio Recorder, **F5** STT & Metrik Bicara | **Tahap 1:** Katalog & Detail Studi Kasus; **Tahap 2:** Ruang Latihan & Web Audio Recorder; **Tahap 3:** Hasil Transkrip & Ekstraksi Metrik Bicara |
| **Deifta** | Anggota 2 (`deifta` / `feat/deifta-*`) | **F6** Penilaian 4 Metrik, **F7** AI Coaching Groq LLM, **F8** Dashboard Progres & Retest | **Tahap 1:** Hasil Penilaian & AI Coaching Groq LLM; **Tahap 2:** Dashboard Pemantauan Progres; **Tahap 3:** Riwayat Sesi & Perbandingan Skor Retest |

## 3. Kebutuhan Fungsional (`F0` – `F8`)

| Kode | Fitur | Spesifikasi Fungsional & Kriteria Penerimaan | PIC |
| :--- | :--- | :--- | :--- |
| **F0** | **Landing Page Publik** | Halaman beranda sebelum login yang menampilkan identitas TAMPIL, *hero section*, ringkasan 4 keunggulan utama, alur kerja 4 langkah, tombol *CTA* Daftar/Masuk, dan footer responsif. | Bika |
| **F1** | **Autentikasi & Profil Pengguna** | Registrasi, login, logout, *auth middleware*, serta halaman profil pelajar/mahasiswa (nama, institusi/jenjang, target kemampuan) menggunakan komponen `shadcn/ui`. | Bika |
| **F2** | **Materi Pembelajaran Bertahap** | Daftar modul komunikasi lisan tersusun per level kesulitan (misal: artikulasi & tempo, struktur STAR/PREP, presentasi studi kasus) dengan status progres (*Belum Mulai / Sedang Dipelajari / Selesai*). | Bika |
| **F3** | **Latihan Berbasis Studi Kasus** | Katalog skenario berbicara nyata (presentasi kelas, wawancara magang, diskusi kelompok, *pitching*) lengkap dengan instruksi kasus, poin kunci jawaban, dan estimasi durasi. | Sendy |
| **F4** | **Web Audio Recorder** | Perekam suara langsung di browser (`MediaRecorder API`) dengan tombol Rekam, Jeda/Lanjut, Berhenti, indikator izin mikrofon, timer *real-time*, dan pemutar ulang audio sebelum analisis. | Sendy |
| **F5** | **STT & Ekstraksi Metrik Bicara** | Mengonversi rekaman audio menjadi transkrip teks (Groq Whisper) serta mengekstrak **durasi bicara** (detik), **kecepatan bicara (WPM)**, dan **jumlah + sorotan *filler words***. | Sendy |
| **F6** | **Penilaian Terukur (4 Metrik)** | Menghasilkan skor numerik 0–100 untuk **Kelancaran**, **Struktur**, **Relevansi**, dan **Kejelasan**, serta skor keseluruhan (*overall*) dari transkrip dan metrik F5. | Deifta |
| **F7** | **AI Coaching & Rekomendasi (Groq LLM)** | Menghasilkan umpan balik naratif terstruktur (ringkasan, kelebihan, poin perbaikan konkret, contoh kalimat lebih baik) dan rekomendasi modul materi (F2) menggunakan **Groq LLM**. | Deifta |
| **F8** | **Dashboard Progres & Retest** | Menampilkan grafik tren perkembangan skor antar sesi, rata-rata metrik WPM dan *filler words*, riwayat latihan, serta tombol **Retest** pada studi kasus yang sama untuk membandingkan skor *Before* vs *After*. | Deifta |

## 4. Arsitektur Teknis & Kebutuhan Non-Fungsional

### 4.1 Stack & Integrasi Teknis
- **Frontend:** Next.js / React + Tailwind CSS + **shadcn/ui** untuk konsistensi antarmuka di seluruh halaman.
- **Perekaman Audio:** `MediaRecorder API` (`audio/webm` / `audio/wav`) di sisi browser.
- **Speech-to-Text (STT):** Groq Whisper (`whisper-large-v3-turbo`, `language: "id"`, `response_format: "verbose_json"`).
- **Ekstraksi Metrik Dasar:**
  - `duration_seconds`: durasi rekaman audio.
  - `wpm`: `Math.round((word_count / duration_seconds) * 60)`.
  - `filler_words`: deteksi kata pengisi (`eh`, `emm`, `anu`, `apa ya`, `kayak`, `gitu`, `jadi`, `terus`, `um`, `uh`).
- **AI Coaching & Skoring:** Groq Chat Completions (`llama-3.3-70b-versatile`) dengan `response_format: { type: "json_object" }` yang mengembalikan `scores` (4 metrik + `overall`), `coaching`, dan `rekomendasi_latihan`.
- **Database & Retest:** Tabel `practice_sessions` menyimpan `user_id`, `case_study_id`, `parent_session_id` (`null` untuk tes awal; `id` sesi sebelumnya untuk **Retest**), metrik bicara, skor 4 metrik, dan `ai_feedback_json`.

### 4.2 Kebutuhan Non-Fungsional
- **Responsivitas:** Seluruh halaman tampil rapi pada desktop maupun mobile browser.
- **Keamanan:** `GROQ_API_KEY` dan kredensial database disimpan di `.env` sisi server dan dilarang masuk ke commit GitHub.
- **Kinerja Analisis:** Proses STT hingga munculnya evaluasi Groq LLM ditargetkan selesai dalam <= 15 detik untuk audio 1–3 menit disertai indikator *loading* yang jelas.

## 5. Ketentuan Repositori & Dokumentasi (Acuan Modul)

### 5.1 Aturan GitHub (`Modul Github.pdf`)
1. **Struktur Folder Wajib:** Root repositori `Tampil-web` hanya memuat dua folder tingkat atas:
   - `PROGRAM/` berisi seluruh kode sumber aplikasi web.
   - `DOKUMENTASI/` berisi laporan dokumentasi individu (Tahap 1, 2, dan 3) masing-masing anggota.
2. **Konvensi Branch & Pull Request:**
   - Sendy (pemilik repo) memastikan status **Public** dan menambahkan Bika serta Deifta sebagai **Collaborator**.
   - Setiap anggota menarik pembaruan dari `main` (`git pull origin main`), bekerja di branch masing-masing, lalu mengajukan **Pull Request** untuk digabungkan ke `main`.
   - Jika terjadi *merge conflict* di VS Code, selesaikan dengan **Accept Current Change** atau **Accept Incoming Change**, uji ulang aplikasi, lalu lakukan commit kembali.
3. **Standar Pesan Commit:** Wajib menggunakan prefix tipe commit: `feat:`, `fix:`, `docs:`, `style:`, `refactor:`, `perf:`, `test:`, `build:`, `ci:`, `chore:`, atau `revert:`.

### 5.2 Standar Dokumentasi Individu (`CONTOH DOKUMENTASI TAHAP 1–3.pdf`)
Setiap laporan individu pada folder `DOKUMENTASI/` wajib mengikuti struktur berikut per tampilan halaman:
1. **Identitas:** Nama Mahasiswa dan NPM di bagian atas dokumen, diikuti judul `DOKUMENTASI TAHAP [1 / 2 / 3]`.
2. **Judul Tampilan & Screenshot:** Nomor urut dan nama tampilan dalam huruf kapital, diikuti tangkapan layar (*screenshot*) halaman penuh.
3. **Deskripsi Umum:** Satu paragraf formal yang menjelaskan fungsi halaman, alur kerja pengguna, dan konsep desain antarmuka.
4. **Tujuan Halaman (Tahap 1):** Daftar poin ringkas tujuan fungsional/keamanan halaman.
5. **Struktur dan Fitur Tampilan:** Daftar komponen UI secara berurutan (Navigasi, Header/Identitas, Judul, Kartu/Form/Grafik/Tabel, Tombol Aksi, Notifikasi, Layout Responsif), masing-masing disertai 1–2 kalimat penjelasan fungsi yang spesifik.
