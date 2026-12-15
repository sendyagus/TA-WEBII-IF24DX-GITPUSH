import Link from "next/link";
import {
  ArrowRight,
  AudioLines,
  BookOpen,
  Check,
  CirclePlay,
  Clock3,
  Gauge,
  Mic2,
  Network,
  Sparkles,
  Target,
  Waves,
} from "lucide-react";

const steps = [
  {
    number: "01",
    title: "Pilih Studi Kasus",
    description:
      "Pilih skenario dari wawancara kerja, presentasi bisnis, hingga elevator pitch.",
    icon: BookOpen,
  },
  {
    number: "02",
    title: "Rekam & Skor CI",
    description:
      "Bicara langsung di browser selama 1–2 menit untuk mengukur Communication Index.",
    icon: Mic2,
  },
  {
    number: "03",
    title: "Feedback AI & Retest",
    description:
      "Dapatkan analisis detail kata per kata, perbaiki latihan, lalu coba lagi.",
    icon: Sparkles,
  },
];

const aspects = [
  {
    title: "Kelancaran & Jeda",
    subtitle: "Fluency",
    weight: "30%",
    description:
      "Mengukur jeda alami antar kalimat, kelancaran alur kalimat, dan minimisasi keraguan.",
    icon: AudioLines,
    tone: "bg-indigo-600",
  },
  {
    title: "Kebersihan Ucapan",
    subtitle: "Filler Words",
    weight: "25%",
    description:
      "Mendeteksi penggunaan kata pengisi seperti ‘hmm’, ‘anu’, dan ‘kayak’, lalu mengurangi pengulangan.",
    icon: Waves,
    tone: "bg-violet-500",
  },
  {
    title: "Tempo Bicara",
    subtitle: "Pace",
    weight: "15%",
    description:
      "Menganalisis kecepatan berbicara ideal, sekitar 120–150 kata per menit, agar mudah dipahami.",
    icon: Gauge,
    tone: "bg-cyan-500",
  },
  {
    title: "Cakupan Isi",
    subtitle: "Content Coverage",
    weight: "20%",
    description:
      "Menilai relevansi poin penting dan kelengkapan argumen sesuai skenario studi kasus.",
    icon: Target,
    tone: "bg-slate-900",
  },
  {
    title: "Struktur & Alur",
    subtitle: "Structure",
    weight: "10%",
    description:
      "Mengukur alur pembuka, isi, dan kesimpulan yang logis serta terarah.",
    icon: Network,
    tone: "bg-indigo-500",
  },
];

const waveformHeights = [
  16, 24, 12, 38, 52, 27, 68, 42, 22, 76, 55, 34, 82, 45, 63, 30, 71, 48,
  24, 61, 38, 78, 45, 28, 67, 42, 19, 53, 36, 70, 26, 58, 40, 20, 64, 32,
];

function Brand({ footer = false }: { footer?: boolean }) {
  return (
    <Link href="/" className="inline-flex items-center gap-2.5" aria-label="TAMPIL beranda">
      <span className="grid size-8 place-items-center rounded-xl bg-gradient-to-br from-indigo-500 to-cyan-400 text-sm font-extrabold text-white shadow-sm">
        T
      </span>
      <span className="text-[15px] font-extrabold tracking-tight text-slate-900">
        TAMPIL
      </span>
      {!footer && (
        <span className="rounded-full border border-slate-200 bg-white px-2 py-0.5 text-[10px] font-medium text-slate-500">
          Beta
        </span>
      )}
    </Link>
  );
}

function ScorePreview() {
  const scores = [
    ["Kelancaran & Jeda (Fluency)", 82],
    ["Kebersihan Ucapan (Filler Words)", 74],
    ["Tempo & Artikulasi (Pace)", 80],
    ["Cakupan Isi (Content Coverage)", 76],
    ["Struktur & Alur (Structure)", 78],
  ] as const;

  return (
    <div className="relative mx-auto w-full max-w-[480px]">
      <div className="absolute -inset-7 rounded-[2rem] bg-indigo-200/40 blur-3xl" />
      <div className="relative rounded-2xl border border-slate-200 bg-white p-4 shadow-[0_18px_55px_rgba(30,41,59,0.12)] sm:p-5">
        <div className="flex items-center justify-between gap-3 border-b border-slate-100 pb-3">
          <div className="min-w-0">
            <p className="truncate text-sm font-bold text-slate-900">
              Latihan Presentasi Bisnis
            </p>
            <p className="mt-0.5 text-[10px] text-slate-400">Hasil latihan contoh</p>
          </div>
          <span className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-indigo-50 px-2.5 py-1.5 text-[10px] font-semibold text-indigo-600">
            <span className="size-1.5 rounded-full bg-indigo-500" />
            01:24 · Selesai
          </span>
        </div>

        <div className="flex items-end gap-2 pt-3">
          <div>
            <p className="text-[11px] font-semibold text-slate-600">Communication Index</p>
            <div className="mt-1 flex items-baseline gap-1.5">
              <span className="text-4xl font-extrabold leading-none tracking-tight text-slate-900">78</span>
              <span className="text-sm font-medium text-slate-400">/ 100</span>
            </div>
          </div>
          <span className="mb-0.5 rounded-full bg-emerald-50 px-2 py-1 text-[10px] font-bold text-emerald-700">
            ↗ Berkembang
          </span>
        </div>

        <div className="mt-4 flex h-14 items-center gap-3 overflow-hidden rounded-xl border border-slate-200 bg-slate-50 px-3">
          <span className="grid size-7 shrink-0 place-items-center rounded-full bg-indigo-600 text-white shadow-sm">
            <CirclePlay className="size-4" aria-hidden />
          </span>
          <div className="flex h-full flex-1 items-center gap-[3px] overflow-hidden" aria-label="Visualisasi gelombang suara contoh">
            {waveformHeights.map((height, index) => (
              <span
                key={index}
                className={`w-[3px] shrink-0 rounded-full ${index < 18 ? "bg-indigo-500" : "bg-slate-300"}`}
                style={{ height: `${height}%` }}
              />
            ))}
          </div>
          <span className="hidden text-[10px] font-medium text-slate-400 sm:block">01:24</span>
        </div>

        <div className="mt-3 rounded-xl border border-amber-100 bg-amber-50/80 px-3.5 py-2.5">
          <p className="text-[10px] font-bold text-slate-800">✦ AI Coach</p>
          <p className="mt-0.5 text-[10px] leading-relaxed text-slate-600">
            Kecepatan bicara sudah ideal (124 kata/menit). Coba kurangi jeda “hmm” di bagian transisi.
          </p>
        </div>

        <div className="mt-4 space-y-2.5">
          {scores.map(([label, score]) => (
            <div key={label} className="grid grid-cols-[minmax(0,1fr)_1fr_28px] items-center gap-2">
              <span className="truncate text-[9px] font-medium text-slate-600 sm:text-[10px]">{label}</span>
              <span className="h-1.5 overflow-hidden rounded-full bg-slate-100">
                <span className="block h-full rounded-full bg-gradient-to-r from-indigo-600 to-violet-500" style={{ width: `${score}%` }} />
              </span>
              <span className="text-right text-[9px] font-bold text-slate-700">{score}%</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export default function HomePage() {
  return (
    <main className="flex-1 bg-white text-slate-900">
      <header className="relative z-50 border-b border-slate-200/80 bg-white/95 backdrop-blur">
        <div className="mx-auto flex h-[62px] max-w-6xl items-center justify-between px-5 sm:px-8">
          <Brand />
          <nav className="hidden items-center gap-8 text-xs font-medium text-slate-600 md:flex" aria-label="Navigasi landing page">
            <a className="transition hover:text-indigo-600" href="#cara-kerja">Cara Kerja</a>
            <a className="transition hover:text-indigo-600" href="#aspek-ci">5 Aspek CI</a>
            <a className="transition hover:text-indigo-600" href="#tentang">Tentang</a>
          </nav>
          <div className="flex items-center gap-3 sm:gap-5">
            <Link href="/login" className="text-xs font-semibold text-slate-700 transition hover:text-indigo-600">Masuk</Link>
            <Link href="/register" className="rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-indigo-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 sm:px-4">
              Mulai Gratis
            </Link>
          </div>
        </div>
      </header>

      <section id="tentang" className="relative overflow-hidden border-b border-indigo-100 bg-gradient-to-br from-slate-50 via-[#F7F8FF] to-indigo-50/80">
        <div className="pointer-events-none absolute -right-24 top-8 size-80 rounded-full bg-cyan-100/30 blur-3xl" />
        <div className="mx-auto grid max-w-6xl items-center gap-12 px-5 py-14 sm:px-8 sm:py-16 lg:grid-cols-[1.02fr_0.98fr] lg:gap-14 lg:py-[4.5rem]">
          <div className="relative z-10 max-w-xl">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-100 bg-white/80 px-3 py-1 text-[10px] font-semibold text-indigo-700 shadow-sm">
              <Sparkles className="size-3" aria-hidden /> AI Communication Coach
            </span>
            <h1 className="mt-5 text-[2.35rem] font-extrabold leading-[1.12] tracking-[-0.045em] text-slate-950 sm:text-5xl sm:leading-[1.1]">
              Berani Bicara, Terukur Tanpa Menghakimi.
            </h1>
            <p className="mt-4 max-w-lg text-sm leading-6 text-slate-600 sm:text-[15px] sm:leading-7">
              Latih kemampuan komunikasi lisan Anda secara mandiri dengan feedback instan berbasis AI. Terukur, objektif, dan disesuaikan untuk karir modern.
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <Link href="/register" className="group inline-flex min-h-11 items-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-4 py-2.5 text-xs font-bold text-white shadow-[0_8px_20px_rgba(79,70,229,0.22)] transition hover:-translate-y-0.5 hover:shadow-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600">
                Mulai Latihan Gratis <ArrowRight className="size-4 transition group-hover:translate-x-0.5" aria-hidden />
              </Link>
              <a href="#cara-kerja" className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-slate-300 bg-white/70 px-4 py-2.5 text-xs font-bold text-slate-700 transition hover:border-indigo-300 hover:bg-white hover:text-indigo-700">
                <CirclePlay className="size-4" aria-hidden /> Lihat Cara Kerja
              </a>
            </div>
            <div className="mt-5 flex flex-wrap items-center gap-x-3 gap-y-2 text-[10px] font-medium text-slate-500 sm:text-[11px]">
              <span className="inline-flex items-center gap-1.5"><Clock3 className="size-3.5" aria-hidden /> 2 Menit Latihan</span>
              <span className="text-slate-300">•</span>
              <span>Gratis Tanpa Kartu Kredit</span>
              <span className="text-slate-300">•</span>
              <span>Berbahasa Indonesia</span>
            </div>
          </div>
          <ScorePreview />
        </div>
      </section>

      <section id="cara-kerja" className="bg-white px-5 py-12 sm:px-8 sm:py-14">
        <div className="mx-auto max-w-6xl">
          <div className="text-center">
            <h2 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-[27px]">3 Langkah Mudah Kuasai Komunikasi</h2>
            <span className="mt-2 inline-flex rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-[9px] font-semibold uppercase tracking-[0.12em] text-slate-500">Proses cepat & sederhana</span>
          </div>
          <div className="mt-7 grid gap-3 sm:grid-cols-3 sm:gap-4">
            {steps.map(({ number, title, description, icon: Icon }) => (
              <article key={number} className="group flex min-h-[126px] items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-[0_5px_18px_rgba(15,23,42,0.035)] transition hover:-translate-y-0.5 hover:border-indigo-200 hover:shadow-md sm:p-5">
                <div className="min-w-0">
                  <p className="text-[10px] font-bold text-indigo-600">{number} <span className="text-slate-300">/</span> Langkah</p>
                  <h3 className="mt-1 text-sm font-bold text-slate-900">{title}</h3>
                  <p className="mt-1.5 text-[11px] leading-[1.55] text-slate-500">{description}</p>
                </div>
                <span className="grid size-12 shrink-0 place-items-center rounded-xl border border-indigo-100 bg-indigo-50 text-indigo-600 transition group-hover:bg-indigo-600 group-hover:text-white">
                  <Icon className="size-5" aria-hidden />
                </span>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section id="aspek-ci" className="border-y border-indigo-100/70 bg-gradient-to-br from-[#F1F5FF] via-[#F5F6FF] to-[#EEF2FF] px-5 py-12 sm:px-8 sm:py-14">
        <div className="mx-auto max-w-6xl">
          <div className="text-center">
            <span className="inline-flex rounded-full border border-indigo-100 bg-white/80 px-3 py-1 text-[9px] font-semibold uppercase tracking-[0.12em] text-slate-500">Metrik penilaian</span>
            <h2 className="mt-2 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-[27px]">5 Aspek Communication Index (CI)</h2>
            <p className="mx-auto mt-2 max-w-2xl text-xs leading-5 text-slate-600 sm:text-sm">Sistem penilaian terstandar yang menganalisis performa bicara Anda secara objektif.</p>
          </div>
          <div className="mt-7 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            {aspects.map(({ title, subtitle, weight, description, icon: Icon, tone }) => (
              <article key={title} className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-[0_5px_18px_rgba(15,23,42,0.04)] transition hover:-translate-y-0.5 hover:shadow-md">
                <span className={`grid size-9 place-items-center rounded-xl ${tone} text-white shadow-sm`}><Icon className="size-[18px]" aria-hidden /></span>
                <h3 className="mt-3 text-[11px] font-extrabold leading-[1.45] text-slate-900">{title}<br /><span className="font-semibold text-slate-700">({subtitle}) — {weight}</span></h3>
                <p className="mt-2 text-[10px] leading-[1.6] text-slate-500">{description}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="bg-white px-5 py-12 sm:px-8 sm:py-14">
        <div className="relative mx-auto max-w-6xl overflow-hidden rounded-[22px] bg-gradient-to-br from-indigo-600 via-[#6551E8] to-violet-500 px-6 py-10 text-center text-white shadow-[0_18px_35px_rgba(79,70,229,0.22)] sm:px-10 sm:py-12">
          <div className="pointer-events-none absolute -left-16 -bottom-36 size-72 rounded-full border border-white/15" />
          <div className="pointer-events-none absolute -left-7 -bottom-28 size-56 rounded-full border border-white/15" />
          <div className="pointer-events-none absolute -right-24 -top-36 size-80 rounded-full border border-white/15" />
          <div className="pointer-events-none absolute -right-10 -top-24 size-56 rounded-full border border-white/15" />
          <div className="relative mx-auto max-w-xl">
            <span className="mx-auto grid size-10 place-items-center rounded-2xl border border-white/20 bg-white/10"><Mic2 className="size-5" aria-hidden /></span>
            <h2 className="mt-3 text-2xl font-extrabold tracking-tight sm:text-[27px]">Siap Berlatih Tanpa Takut Dihakimi?</h2>
            <p className="mx-auto mt-2 max-w-lg text-xs leading-5 text-indigo-100 sm:text-sm">Mulai latih kemampuan bicara Anda sekarang. Dapatkan feedback instan AI dalam hitungan menit.</p>
            <Link href="/register" className="group mt-5 inline-flex min-h-11 items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-xs font-extrabold text-slate-900 shadow-md transition hover:-translate-y-0.5 hover:bg-indigo-50">
              Daftar Gratis Sekarang <ArrowRight className="size-4 transition group-hover:translate-x-0.5" aria-hidden />
            </Link>
            <p className="mt-3 text-[10px] font-medium text-indigo-100">Tidak perlu kartu kredit <span className="mx-1.5 text-white/50">•</span> Mulai dalam 2 menit <span className="mx-1.5 text-white/50">•</span> Gratis selamanya</p>
          </div>
        </div>
      </section>

      <footer className="border-t border-slate-200 bg-slate-50/70 px-5 sm:px-8">
        <div className="mx-auto max-w-6xl py-6">
          <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
            <div>
              <Brand footer />
              <p className="mt-1 text-[10px] text-slate-500">AI Communication Coach untuk Mahasiswa Indonesia</p>
            </div>
            <nav className="flex flex-wrap items-center gap-x-5 gap-y-2 text-[10px] font-medium text-slate-600" aria-label="Navigasi footer">
              <a className="hover:text-indigo-600" href="#cara-kerja">Cara Kerja</a>
              <a className="hover:text-indigo-600" href="#aspek-ci">5 Aspek CI</a>
              <a className="hover:text-indigo-600" href="#tentang">Tentang</a>
              <Link className="hover:text-indigo-600" href="/register">Privasi & Persetujuan</Link>
              <Link className="hover:text-indigo-600" href="/register">Syarat & Ketentuan</Link>
              <Link className="hover:text-indigo-600" href="/login">Masuk</Link>
            </nav>
          </div>
          <div className="mt-5 flex flex-col gap-2 border-t border-slate-200 pt-4 text-[10px] text-slate-500 sm:flex-row sm:items-center sm:justify-between">
            <span>© 2026 TAMPIL. Hak Cipta Dilindungi.</span>
            <span className="inline-flex items-center gap-1.5"><Check className="size-3.5 text-emerald-600" aria-hidden /> Dirancang untuk latihan yang suportif</span>
          </div>
        </div>
      </footer>
    </main>
  );
}
