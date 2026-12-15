# TAMPIL Web — Product Requirement Document (PRD v2.0)

**AI Communication Coach (Web Application)**  
Basis Dokumen: Modifikasi dari `TAMPIL_PRD_v1.4.pdf` (Narakarsa) ke Platform Web Fullstack

---

## Document Control

| Item | Detail |
| :--- | :--- |
| **Product** | TAMPIL Web |
| **Category** | AI Communication Coach (EdTech / Web Learning Platform) |
| **Versi Dokumen** | PRD v2.0 (Adaptasi Web dari Draft Kerja v1.4) |
| **Platform Utama** | Web Application (Desktop & Mobile Browser Responsif) |
| **Tech Stack** | Next.js 16 (App Router), React 19, Tailwind CSS v4, PostgreSQL, Prisma ORM, Groq STT (`whisper-large-v3`) & Groq LLM |
| **Target Utama** | Pelajar & Mahasiswa Indonesia (18–25 tahun); Pengguna Sekunder: Fresh Graduate & Young Professional |
| **Tim Pengembang** | Tim TAMPIL Web (Bika, Sendy, Deifta) |
| **Tanggal Dokumen** | 15 Desember 2026 |
| **Status** | Baseline Implementasi Web (Selaras dengan arsitektur repositori `sendyagus/Tampil-web`) |

---

## 1. Ringkasan Eksekutif & Perubahan Kunci (v1.4 Mobile → v2.0 Web)

**TAMPIL Web** adalah transformasi produk TAMPIL dari aplikasi mobile Android + Admin Web terpisah menjadi satu platform web terpadu berbasis **Next.js App Router**.

| Aspek | PRD v1.4 (Mobile Android) | PRD v2.0 (TAMPIL Web) |
| :--- | :--- | :--- |
| **Platform & Navigasi** | Mobile Android (Bottom Nav: HOME, ROADMAP, TEST, PROFILE) + Admin Web terpisah | Web App Responsif (Landing Page `/`, TopNavbar + StudentSidebar / Mobile Drawer) dengan rute nyata (`/dashboard`, `/materi`, `/latihan`, `/riwayat`, `/profil`, `/admin`) |
| **Autentikasi** | Login Mobile + Login Admin terpisah | Login Satu Pintu (`/login`, `/register`) dengan deteksi role otomatis (`student` / `admin`), HTTP-only session cookie, dan *rate-limiting* (10 gagal / 15 menit → HTTP `429`) |
| **Perekaman Suara** | Native Android Microphone | Web Audio API (`MediaRecorder` + `AnalyserNode` waveform *real-time*), validasi whitelist MIME audio, batas ukuran upload 25 MB (`413`), dan proteksi tab/koneksi putus |
| **Arsitektur Backend & DB** | Abstrak / terpisah antara mobile dan admin | Next.js Route Handlers (`/api/*`) + PostgreSQL + Prisma ORM (19 model, 8 enum) dalam satu *codebase* |
| **Keputusan Inti Dipertahankan** | Rumus CI 5 aspek, Groq STT & LLM, kuota 3 feedback AI/hari, batas 5 sesi/hari, reset 01.00 WIB, 3 Unit × 5 Lesson, 24 Studi Kasus, Retest, XP/Level/Streak/Daily Challenge, Age Gate 18+, 3 Consent terpisah, Design System v1.4 | **Seluruhnya dipertahankan 100%** pada versi Web |

---

## 2. Product Overview, Target User & Positioning

- **Positioning:** *"TAMPIL Web membantu mahasiswa Indonesia berlatih berbicara secara bertahap langsung dari browser: rekam, lihat skor yang bisa dijelaskan, belajar dari kelemahan spesifik, lalu buktikan kemajuan lewat retest."*
- **Problem Statement:** Pengguna muda kesulitan mengetahui kelemahan spesifik dalam komunikasi lisan, membutuhkan ruang latihan mandiri yang terstruktur dan tidak menghakimi, serta membutuhkan umpan balik yang konkret dan dapat dipraktikkan.
- **Target User & Persona:**
  - **Pengguna Primer:** Pelajar & mahasiswa usia 18–25 tahun (batas usia minimum 18 tahun dengan Age Gate).
  - **Pengguna Sekunder:** Fresh graduate dan young professional.
  - **Pengguna Internal:** Admin CMS (pengelola konten pembelajaran).
  - **Persona:** Putri (20 th, mahasiswa sering gugup saat presentasi), Raka (21 th, persiapan sidang tugas akhir), Nadia (22 th, ketua organisasi).

---

## 3. Product Goals & Success Metrics

- **North Star Metric:** Jumlah pengguna yang menyelesaikan minimal 3 sesi latihan dalam 7 hari.
- **Metrik Utama:**
  - *Activation Rate*: ≥ 60% pengguna baru menyelesaikan sesi test pertama dalam 7 hari.
  - *Retest Rate*: ≥ 30% pengguna yang memenuhi syarat menyelesaikan retest dalam 14 hari.
  - *Score Improvement*: Rata-rata selisih CI ≥ +8 poin dari test asal ke retest pertama dalam 30 hari.
  - *D7 Retention*: ≥ 25% | *Learning Engagement*: ≥ 50% | *Feedback Satisfaction*: ≥ 4/5 | *STT Accuracy*: WER ≤ 15% (Bahasa Indonesia).
- **Event Tracking Minimum (tanpa menyimpan isi audio/transkrip di sistem analitik):**
  `register_completed`, `test_started`, `test_submitted`, `result_viewed`, `ai_feedback_opened`, `ai_feedback_rated`, `lesson_completed`, `retest_completed`, `daily_challenge_completed`, `limit_reached`.

---

## 4. Arsitektur Sistem & Peta Rute Web (App Router)

Alur arsitektur: **Browser Client (Next.js App Router + Tailwind CSS v4)** → **Next.js Middleware & Route Handlers (`/api/*`)** → **PostgreSQL (Prisma ORM)** & **Groq API (STT + LLM)**. API Key AI hanya disimpan di server (`.env`).

| Rute | Nama Halaman | Fungsi Utama |
| :--- | :--- | :--- |
| **`/`** | Landing Page Awal Pengguna (`app/page.tsx`) | Halaman publik pengenalan TAMPIL Web, cara kerja latihan 3 langkah, ringkasan 5 aspek Communication Index, serta tombol CTA menuju `/register` dan `/login` (otomatis mengarahkan ke `/dashboard` atau `/admin` jika sesi sudah aktif). |
| **`/login` & `/register`** | Autentikasi & Onboarding | Login satu pintu (auto-detect role `student`/`admin`), registrasi dengan Age Gate 18+, 3 Consent terpisah, dan Onboarding 3 pertanyaan. |
| **`/dashboard`** | Beranda Mahasiswa | Greeting, Next Action CTA, Active Lesson, Streak, Daily Challenge, sisa sesi 5/hari & kuota AI 3/hari beserta jam reset 01.00 WIB. |
| **`/materi`** | Roadmap & Materi | Roadmap 3 Unit (`Daily Communication`, `Peer Communication`, `Public Speaking`) × 5 Lesson + `LessonModal` (Video wajib ≤ 3 menit, Kuis wajib 3–5 soal lulus ≥ 60%, Artikel opsional ≤ 5 menit, Practice opsional). |
| **`/latihan`** | Communication Test (4 Langkah) | Pilih Studi Kasus → Rekam Audio Web Audio API + Waveform → Review Transkrip STT → Hasil Skor CI & Feedback AI. |
| **`/riwayat`** | Progress & Retest | Tren CI, perbandingan Test Awal vs Retest per 5 aspek, catatan Cakupan Isi, dan Riwayat sesi. |
| **`/profil`** | Profil & Kontrol Privasi | Minimisasi data (tahun lahir & `is_adult`), kelola/cabut 3 Consent, ekspor data, hapus riwayat atau akun. |
| **`/admin`** | Admin CMS | Dashboard KPI konten, CRUD Unit, Lesson, Video, Artikel, Quiz, Studi Kasus, Publish/Unpublish, serta monitoring sesi. |
| **`/specs`** | Spesifikasi & Skema | Tampilan dokumentasi arsitektur dan pratinjau skema Prisma. |

---

## 5. Spesifikasi Fitur Inti & Aturan Bisnis

### 5.1 Autentikasi, Age Gate & Consent
- **Age Gate:** Tanggal lahir diisi sebelum data lain dengan teks netral. Usia < 18 tahun ditolak sopan tanpa menyimpan data diri. Yang disimpan hanya tahun lahir dan `is_adult`.
- **3 Consent Terpisah** (tidak tercentang otomatis, mencatat versi dokumen & timestamp, dapat dicabut di `/profil`):
  1. Syarat & Ketentuan + Kebijakan Privasi (wajib untuk membuat akun).
  2. Perekaman Suara (wajib untuk fitur rekam).
  3. Pemrosesan audio & transkrip oleh penyedia AI pihak ketiga — Groq (wajib untuk fitur rekam).
- **Keamanan Web Auth:** Hash password (`bcrypt`/`argon2`), panjang password 8–128 karakter, HTTP-only cookie session, *rate-limit* 10 gagal/15 menit per IP+email (HTTP `429` + `Retry-After`), serta penolakan register jika email sudah terdaftar sebagai `AdminUser` (HTTP `409`).

### 5.2 Learning System & Aturan Unlock (Hibrida)
- **Struktur MVP:** 3 Unit × 5 Lesson = 15 Lesson aktif (masing-masing menargetkan 1 aspek CI). Hanya konten berstatus `PUBLISHED` yang tampil ke mahasiswa.
- **Aturan Unlock:** Semua Unit terbuka; di dalam Unit, Lesson berurutan. Lesson berikutnya terbuka setelah materi wajib selesai dan Kuis lulus (≥ 60%).
- **Penilaian Kuis Server:** Kuis dinilai di server (`/api/student/lesson-complete`), tanpa membocorkan kunci jawaban ke client sebelum submit.

### 5.3 Communication Test, STT & Rumus Communication Index (CI)
- **Parameter Rekaman:** Durasi test 30–120 detik (berhenti otomatis pada 120 detik; < 30 detik ditolak dan tidak memotong kuota). Daily Challenge minimum 20 detik. Re-record maksimal 2 kali sebelum submit.
- **Batas Sesi Harian:** 5 sesi per hari (reset 01.00 WIB, pengecekan *lazy* di server). Daily Challenge di luar batas 5 sesi.
- **Validasi Audio Web:** Whitelist MIME (`webm`, `ogg`, `wav`, `mp3`, `m4a`), batas ukuran 25 MB (HTTP `413`), bahasa dipaksa `id`.
- **Rumus Deterministik Communication Index (CI, 0–100):**
  1. **Kelancaran Jeda (30%):** Rasio durasi jeda panjang (> 1,5 detik) terhadap total durasi bicara (`clamp(100 - 250 × rasio_jeda_panjang, 0, 100)`).
  2. **Kebersihan Ucapan (25%):** Jumlah *filler* per menit (`eee`, `hmm`, `anu`, `ehm`, `apa ya`) (`clamp(100 - 10 × filler_per_menit, 0, 100)`).
  3. **Tempo (15%):** Kata per menit (120–160 WPM = skor 100; turun linear di luar rentang hingga < 80 atau > 200 = skor 0).
  4. **Cakupan Isi (20%):** Persentase poin kunci studi kasus yang terdeteksi (3–5 poin kunci per kasus).
  5. **Struktur (10%):** Pembuka (30 poin), Penghubung urutan/sebab minimal 2 kata (40 poin), Penutup (30 poin), penalti hingga 20 poin jika rata-rata panjang kalimat di luar 8–25 kata.
- **Fallback:** Tingkat 1 (VAD jika timestamp per kata tidak tersedia), Tingkat 2 (Skor Parsial tanpa aspek jeda, ditandai `is_partial = true`, dikecualikan dari tren & retest).
- **Feedback AI (Groq LLM):** Atas permintaan lewat tombol *"Tampilkan Feedback AI"*, kuota 3 kali/hari (reset 01.00 WIB), idempoten per `result_id`, output JSON tervalidasi skema. Transkrip diperlakukan sebagai data (anti *prompt injection*).

### 5.4 Retest, Progress & Gamifikasi
- **Retest:** Terbuka setelah menyelesaikan minimal 1 lesson dengan aspek target yang sama dengan aspek terlemah test asal (atau setelah 24 jam dengan label belum belajar), memakai studi kasus berbeda pada konteks & tingkat kesulitan sama. Perubahan ±3 poin ditampilkan **"Stabil"**.
- **XP:** Daily Challenge (`+10`), Communication Test (`+20` sekali/kasus/hari), Retest (`+15` sekali/hari), Video (`+5`), Artikel (`+5` jika ada), Kuis (`+10` saat pertama kali lulus).

### 5.5 Admin Web CMS (`/admin`)
- Terintegrasi dalam aplikasi Next.js dengan proteksi role `admin` di server dan middleware.
- **Modul MVP:** Dashboard ringkasan jumlah konten & sesi terbaru, CRUD Unit, CRUD Lesson, CRUD Video, CRUD Artikel, CRUD Quiz (3–5 pertanyaan, minimal 2 opsi, tepat 1 jawaban benar), CRUD Studi Kasus (3–5 poin kunci + frasa pemicu), serta mekanisme status `DRAFT` / `PUBLISHED` / `UNPUBLISHED` (konten yang sudah memiliki relasi progres tidak boleh dihapus permanen, diarahkan ke *Unpublish*).

---

## 6. Functional Requirements Ringkas (Web MVP)

| Kelompok ID | Cakupan Requirement | Prioritas |
| :--- | :--- | :--- |
| **AUTH-1 s.d. AUTH-5** | Login satu pintu, proteksi middleware rute web, Age Gate 18+, 3 consent terpisah (tercatat versi & timestamp), dan pemblokiran rekam tanpa consent | Must |
| **LES-1 s.d. LES-6** | Roadmap 3 Unit × 5 Lesson dari database, unlock berurutan (kuis ≥ 60%), kuis dapat diulang, hanya konten `PUBLISHED` tampil | Must |
| **TST-1 s.d. TST-10** | Rekaman Web `MediaRecorder` 30–120 detik, max 2x re-record, batas 5 sesi/hari, CI deterministik + fallback VAD/parsial, studi kasus dari DB | Must / Should |
| **FB-1 s.d. FB-6** | Tampilan sisa kuota AI sebelum klik, idempoten per `result_id`, kuota 3/hari reset 01.00 WIB, tanpa kuota terpotong jika gagal | Must |
| **RT-1 s.d. RT-5** | Syarat buka retest, kasus berbeda setara, label "Stabil" (±3 poin), catatan Cakupan Isi, Daily Challenge terpisah dari tren | Must / Should |
| **PRV-1 s.d. PRV-4** | Retensi audio max 30 hari, hak hapus riwayat/akun, log teknis bebas transkrip/audio, API key hanya di server | Must |
| **ADM-1 s.d. ADM-10** | Proteksi role `admin`, Dashboard KPI, CRUD Unit/Lesson/Video/Artikel/Quiz/Studi Kasus, validasi syarat Publish, penolakan akses user biasa | Must / Should |

---

## 7. Design System & UX Requirements (v1.4 untuk Web)

- **Pendekatan Visual:** *"Modern AI Learning Platform"* — Simple, Supportive, Progressive, Personal.
- **Color Tokens:**
  - Primary (`TAMPIL Indigo`): `#4F46E5`
  - Secondary (`TAMPIL Purple`): `#8B5CF6`
  - Tertiary (`TAMPIL Cyan`): `#06B6D4` *(wajib dipasangkan dengan teks Navy `#0F172A` atau ikon pendamping demi kontras WCAG AA 4.5:1)*
  - Neutral (`TAMPIL Navy`): `#0F172A`
  - Background (`Soft Lavender`): `#EEF2FF`
  - Surface (`White`): `#FFFFFF`
  - Border: `#E2E8F0`
  - Gradients: Primary (`#6366F1` → `#4F46E5`), AI Gradient (`#A855F7` → `#4F46E5`)
- **Tipografi:** `Plus Jakarta Sans` (`400`, `500`, `600`, `700`) — Display Large `32px`, H1 `24px`, H2 `18px`, Body `14–16px`, Label `12px`.
- **Komponen:** Card radius `20px`, shadow `0px 8px 24px rgba(79,70,229,0.12)`, Button radius `16px`, target klik/sentuh minimal `44×44px`, ikon `lucide-react` (`16/24/32px`).
- **UX Responsif Web:** Desktop menampilkan `TopNavbar` + `StudentSidebar` (`240px–260px`); tablet/mobile beralih ke *drawer*/navigasi ringkas tanpa menghilangkan satu aksi utama per layar.

---

## 8. Non-Functional Requirements, Privasi & Keamanan Web

- **Performa Web:** Initial load ≤ 3 detik, transisi rute App Router ≤ 300 ms, STT + kalkulasi CI ≤ 30 detik (p90).
- **Keamanan Web:** TLS 1.2+, `SESSION_SECRET >= 32` karakter, API Key Groq hanya di server, proteksi CSRF/SameSite cookie, validasi payload di seluruh Route Handler, dan sanitasi pesan error (tidak membocorkan *stack trace* Prisma ke browser).
- **Privasi:** Retensi audio maksimal 30 hari, *pseudonymized* `user_id` saat dikirim ke Groq, hak ekspor & hapus data/akun di `/profil`.

---

## 9. Data Model (PostgreSQL + Prisma ORM)

19 model utama pada `prisma/schema.prisma` dalam 4 kelompok:
1. **Pengguna & Akses:** `User`, `AdminUser`, `Consent`, `UserStats`, `UserQuota`, `SelfConfidenceLog`, `Subscription`.
2. **Kurikulum & Konten:** `Unit`, `Lesson`, `LearningMaterial`, `QuizQuestion`, `CaseStudy`, `DailyChallenge`.
3. **Progres & Gamifikasi:** `UserProgress`, `UserDailyChallenge`, `XPLog`, `StreakLog`.
4. **Sesi Tes & AI:** `TestSession`, `SpeechMetrics`, `AnalysisResult`, `FeedbackAccess`, `FeedbackRating`, `AIContextItem`, `AIUsageLog`.

---

## 10. Risiko, Mitigasi & Pembagian Kerja Tim Web

### 10.1 Risiko Teknis Web & Mitigasi
- **Izin mikrofon browser ditolak / variasi format audio antar browser:** Tampilkan panduan izin mikrofon yang jelas + gunakan `pickSupportedAudioMime()` dan validasi whitelist MIME di server.
- **Batas free tier Groq:** Terapkan batas 5 sesi/hari, 3 feedback AI/hari, pembatas ukuran audio 25 MB, dan *error handling* ramah tanpa memotong kuota jika API gagal.
- **Kebocoran rute admin / akses tidak sah:** Pasang `middleware.ts` di root untuk proteksi rute sebelum render + validasi role di setiap Route Handler.
- **Pembengkakan komponen UI:** Pecah komponen besar (`AdminDashboard.tsx`) ke sub-komponen modular dan pisahkan *logic* ke *custom hooks*.

### 10.2 Pembagian Kerja Tim (Per Fitur & Dokumentasi Penilaian Individu)

| Anggota | Domain Fitur Utama | Fitur & Rute (4 Tampilan/Anggota) | Tugas Teknis Lanjutan | Branch Git |
| :--- | :--- | :--- | :--- | :--- |
| **1. Bika** | Landing Page, Autentikasi, Privasi & Profil | 1. Landing Page Awal (`/`)<br>2. Login Satu Pintu (`/login`)<br>3. Registrasi, Age Gate 18+, 3 Consent & Onboarding (`/register`)<br>4. Profil, Kelola Consent & Hak Data (`/profil`) | Bangun `/` (`app/page.tsx`) sesuai Design System v1.4, buat `middleware.ts` proteksi rute, audit keamanan `app/api/auth/*`, `app/api/admin/auth/*`, `lib/auth.ts`, `lib/login-rate-limit.ts`, dan `lib/consent.ts`. | `feat/bika-auth-middleware` |
| **2. Sendy** | Admin CMS, Manajemen Konten & Database | 1. Dashboard Admin CMS & Monitoring Sesi (`/admin`)<br>2. CRUD Kurikulum: Unit, Lesson, Video, Artikel, Quiz (`/admin`)<br>3. CRUD Bank Studi Kasus & Publish/Unpublish (`/admin`)<br>4. Dokumentasi Arsitektur & Skema Prisma (`/specs`) | Pecah `AdminDashboard.tsx` menjadi sub-komponen modular (`AdminStats`, `CurriculumManager`, `CaseStudyManager`, `SessionTable`), kelola `app/api/admin/content/*`, `prisma/schema.prisma`, `prisma/seed.ts`, dan buat skenario QA CRUD admin. | `feat/sendy-admin-cms` |
| **3. Deifta** | Alur Belajar, Latihan AI & Progres Mahasiswa | 1. Dashboard Mahasiswa, Kuota & Daily Challenge (`/dashboard`)<br>2. Roadmap 3 Unit × 5 Lesson, Video, Artikel & Kuis (`/materi`)<br>3. Latihan Komunikasi AI: Rekam Audio, STT Groq, Skor CI & Feedback AI (`/latihan`)<br>4. Riwayat Latihan & Perbandingan Retest (`/riwayat`) | Poles UX *loading/error state* dan responsivitas pada `app/(student)/*`, `components/student/*`, `components/practice/*`, serta uji *end-to-end* Web Audio API (`MediaRecorder`) → `/api/stt` → `/api/test/submit` (`lib/ai-scoring.ts`, `lib/quota.ts`). | `feat/deifta-student-ai` |

> **Catatan Penilaian:** Masing-masing anggota mendokumentasikan 4 fitur/tampilan bagiannya (dilengkapi tangkapan layar dari data asli hasil `prisma db seed` dan riwayat commit Git pribadi pada *branch* masing-masing) sebagai dasar penilaian individu.
