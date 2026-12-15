"use client";

import { useRef, useState } from "react";
import type { FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Calendar,
  Check,
  Eye,
  EyeOff,
  LoaderCircle,
  Lock,
  Mail,
  Mic,
  ShieldCheck,
  User,
  UserPlus,
} from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSeparator,
  FieldSet,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";

const STATUS_OPTIONS = ["Mahasiswa", "Fresh Graduate", "Pekerja Muda"] as const;

const TUJUAN_OPTIONS = [
  "Percakapan sehari-hari",
  "Diskusi & kerja kelompok",
  "Presentasi",
  "Public speaking & organisasi",
] as const;

const PERCAYA_DIRI_LABELS: Record<number, string> = {
  1: "Sangat tidak percaya diri",
  2: "Kurang percaya diri",
  3: "Cukup percaya diri",
  4: "Percaya diri",
  5: "Sangat percaya diri",
};

const STEP_META = [
  {
    title: "Data Akun & Usia",
    description: "Verifikasi usia minimal 18 tahun dan kredensial masuk.",
  },
  {
    title: "Profil & Tujuan",
    description: "Sesuaikan fokus latihan komunikasi dengan kebutuhanmu.",
  },
  {
    title: "3 Persetujuan",
    description: "Persetujuan terpisah untuk privasi, suara, dan AI.",
  },
] as const;

export default function RegisterPage() {
  const router = useRouter();
  const errorAlertRef = useRef<HTMLDivElement>(null);

  const [step, setStep] = useState(0);

  // Langkah 1 — data akun & age gate 18+
  const [nama, setNama] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [tahunLahir, setTahunLahir] = useState("");

  // Langkah 2 — profil & tujuan
  const [statusPengguna, setStatusPengguna] = useState<string>("");
  const [tujuanUtama, setTujuanUtama] = useState<string[]>([]);
  const [percayaDiri, setPercayaDiri] = useState<number | null>(null);

  // Langkah 3 — tiga persetujuan terpisah (tidak tercentang otomatis)
  const [consentTerms, setConsentTerms] = useState(false);
  const [consentVoice, setConsentVoice] = useState(false);
  const [consentAi, setConsentAi] = useState(false);

  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  function clearFieldError(key: string) {
    setFieldErrors((prev) => {
      if (!prev[key]) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
  }

  function toggleTujuan(tujuan: string) {
    clearFieldError("tujuanUtama");
    setTujuanUtama((current) => {
      if (current.includes(tujuan)) {
        return current.filter((item) => item !== tujuan);
      }
      if (current.length >= 2) {
        return current;
      }
      return [...current, tujuan];
    });
  }

  function validateStep(currentStep: number): boolean {
    const errors: Record<string, string> = {};
    let summary: string | null = null;

    if (currentStep === 0) {
      const yearNow = new Date().getFullYear();
      const tahun = Number(tahunLahir);
      if (!tahunLahir || !Number.isInteger(tahun)) {
        errors.tahunLahir =
          "Tahun lahir wajib diisi dengan bilangan bulat, misalnya 2004.";
      } else if (tahun < yearNow - 100 || tahun > yearNow) {
        errors.tahunLahir = "Masukkan tahun lahir yang wajar.";
      } else if (yearNow - tahun < 18) {
        errors.tahunLahir =
          "TAMPIL hanya untuk pengguna berusia 18 tahun ke atas, sehingga pendaftaran tidak dapat dilanjutkan dan data kamu tidak disimpan.";
      }

      if (!nama.trim()) {
        errors.nama = "Nama lengkap wajib diisi.";
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
        errors.email = "Format alamat email belum valid.";
      }
      if (password.length < 8 || password.length > 128) {
        errors.password = "Kata sandi harus terdiri dari 8 sampai 128 karakter.";
      }
    }

    if (currentStep === 1) {
      if (!statusPengguna) {
        errors.statusPengguna = "Pilih status pengguna terlebih dahulu.";
      }
      if (tujuanUtama.length < 1) {
        errors.tujuanUtama = "Pilih minimal 1 tujuan utama (maksimal 2).";
      }
      if (percayaDiri === null) {
        errors.percayaDiri =
          "Pilih tingkat percaya dirimu saat ini (skala 1–5).";
      }
    }

    if (currentStep === 2) {
      if (!consentTerms || !consentVoice || !consentAi) {
        errors.consents =
          "Ketiga persetujuan wajib dicentang secara terpisah untuk dapat mendaftar.";
      }
    }

    const firstMessage = Object.values(errors)[0] ?? null;
    if (firstMessage) {
      summary =
        Object.keys(errors).length > 1
          ? "Beberapa kolom perlu diperiksa sebelum melanjutkan."
          : firstMessage;
    }

    setFieldErrors(errors);
    setFormError(summary);

    if (summary) {
      requestAnimationFrame(() => errorAlertRef.current?.focus());
      return false;
    }
    return true;
  }

  function handleNext() {
    if (!validateStep(step)) return;
    setStep((value) => Math.min(value + 1, STEP_META.length - 1));
  }

  function handleBack() {
    setFormError(null);
    setFieldErrors({});
    setStep((value) => Math.max(value - 1, 0));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (step < STEP_META.length - 1) {
      handleNext();
      return;
    }
    if (!validateStep(step)) return;

    setFormError(null);
    setSubmitting(true);
    try {
      const response = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nama: nama.trim(),
          email: email.trim(),
          password,
          tahunLahir: Number(tahunLahir),
          statusPengguna,
          tujuanUtama,
          percayaDiri,
          consents: {
            terms: consentTerms,
            voice: consentVoice,
            ai: consentAi,
          },
        }),
      });
      const payload = (await response.json().catch(() => null)) as {
        success?: boolean;
        message?: string;
      } | null;

      if (!response.ok || !payload?.success) {
        setFormError(
          payload?.message ??
            "Pendaftaran gagal. Silakan periksa kembali datamu."
        );
        requestAnimationFrame(() => errorAlertRef.current?.focus());
        return;
      }

      router.push("/dashboard");
      router.refresh();
    } catch {
      setFormError("Tidak dapat terhubung ke server. Silakan coba lagi.");
      requestAnimationFrame(() => errorAlertRef.current?.focus());
    } finally {
      setSubmitting(false);
    }
  }

  const progressValue = Math.round(((step + 1) / STEP_META.length) * 100);

  return (
    <main className="relative flex flex-1 flex-col justify-center overflow-hidden bg-gradient-to-br from-[#F8FAFF] via-[#EEF2FF] to-[#E0E7FF]/70 px-4 py-8 sm:px-6 sm:py-12">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-24 -top-24 size-80 rounded-full bg-[#4F46E5]/10 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-28 -right-20 size-96 rounded-full bg-[#06B6D4]/15 blur-3xl"
      />

      <div className="relative z-10 mx-auto w-full max-w-5xl">
        {/* Bar navigasi atas ringkas */}
        <div className="mb-6 flex items-center justify-between gap-4 sm:mb-8">
          <Link
            href="/"
            className="inline-flex min-h-11 items-center gap-2 rounded-xl px-2 text-sm font-semibold text-slate-600 transition hover:text-[#4F46E5] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4F46E5]"
          >
            <ArrowLeft className="size-4" aria-hidden="true" />
            Kembali ke Beranda
          </Link>

          <Badge
            variant="outline"
            className="h-7 border-indigo-200/80 bg-white/80 px-3 text-xs font-semibold text-[#4F46E5] shadow-xs backdrop-blur-sm"
          >
            Langkah {step + 1} dari {STEP_META.length}
          </Badge>
        </div>

        <div className="grid items-start gap-8 lg:grid-cols-[0.88fr_1.12fr] lg:gap-10">
          {/* Kolom kiri: Informasi alur registrasi & minimisasi data */}
          <section className="space-y-6 lg:sticky lg:top-8">
            <div className="flex items-center gap-3.5">
              <div className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#4F46E5] via-[#8B5CF6] to-[#06B6D4] text-white shadow-[0_8px_24px_rgba(79,70,229,0.28)]">
                <Mic className="size-6" aria-hidden="true" />
              </div>
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-[#4F46E5]">
                  Pendaftaran Akun
                </p>
                <p className="text-sm font-medium text-slate-600">
                  TAMPIL — AI Communication Coach
                </p>
              </div>
            </div>

            <div className="space-y-3">
              <h1 className="text-3xl font-extrabold tracking-tight text-[#0F172A] sm:text-4xl sm:leading-[1.15]">
                Mulai Latihan Berbicara Secara Terstruktur
              </h1>
              <p className="text-sm leading-relaxed text-slate-600 sm:text-base">
                Pendaftaran dirancang ringkas dalam 3 tahap. TAMPIL hanya
                diperuntukkan bagi pengguna berusia 18 tahun ke atas dengan
                prinsip minimisasi data.
              </p>
            </div>

            {/* Daftar tahapan registrasi */}
            <ol
              className="hidden space-y-3 lg:block"
              aria-label="Ringkasan tahapan pendaftaran"
            >
              {STEP_META.map((item, index) => {
                const isActive = index === step;
                const isDone = index < step;
                return (
                  <li
                    key={item.title}
                    className={`flex items-start gap-3.5 rounded-[20px] border p-4 transition ${
                      isActive
                        ? "border-[#4F46E5]/40 bg-white shadow-[0_8px_24px_rgba(79,70,229,0.12)]"
                        : isDone
                          ? "border-cyan-200/80 bg-white/85"
                          : "border-slate-200/70 bg-white/60 opacity-75"
                    }`}
                  >
                    <span
                      className={`mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-xl text-xs font-extrabold ${
                        isDone
                          ? "bg-[#06B6D4] text-[#0F172A]"
                          : isActive
                            ? "bg-[#4F46E5] text-white"
                            : "bg-slate-100 text-slate-500"
                      }`}
                    >
                      {isDone ? (
                        <Check className="size-4" aria-hidden="true" />
                      ) : (
                        index + 1
                      )}
                    </span>
                    <div>
                      <p className="text-sm font-bold text-[#0F172A]">
                        {item.title}
                      </p>
                      <p className="mt-0.5 text-xs leading-relaxed text-slate-600">
                        {item.description}
                      </p>
                    </div>
                  </li>
                );
              })}
            </ol>

            <div className="hidden items-start gap-3 rounded-2xl border border-indigo-100 bg-white/75 p-4 text-xs leading-relaxed text-slate-600 lg:flex">
              <ShieldCheck
                className="mt-0.5 size-4 shrink-0 text-[#4F46E5]"
                aria-hidden="true"
              />
              <span>
                Seluruh persetujuan dicatat bersama versi dokumen dan dapat
                ditinjau atau dicabut kapan saja melalui menu{" "}
                <strong className="text-[#0F172A]">Profil</strong>.
              </span>
            </div>
          </section>

          {/* Kolom kanan: Kartu Form 3 Langkah berbasis shadcn/ui */}
          <Card className="rounded-[20px] border border-slate-200/90 bg-white py-6 shadow-[0_8px_24px_rgba(79,70,229,0.12)] ring-0 sm:py-7">
            <CardHeader className="space-y-4 px-6 sm:px-8">
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
                  <span>Progres Pendaftaran</span>
                  <span className="tabular-nums text-[#4F46E5]">
                    {progressValue}%
                  </span>
                </div>
                <Progress
                  value={progressValue}
                  aria-label="Progres langkah pendaftaran"
                  className="[&_[data-slot=progress-indicator]]:bg-gradient-to-r [&_[data-slot=progress-indicator]]:from-[#4F46E5] [&_[data-slot=progress-indicator]]:to-[#06B6D4] [&_[data-slot=progress-track]]:h-2"
                />
              </div>

              {/* Stepper ringkas untuk mobile/tablet */}
              <ol
                className="flex items-center gap-2 lg:hidden"
                aria-label="Langkah pendaftaran"
              >
                {STEP_META.map((item, index) => {
                  const isActive = index === step;
                  const isDone = index < step;
                  return (
                    <li key={item.title} className="flex flex-1 items-center gap-2">
                      <span
                        className={`flex size-7 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                          isDone
                            ? "bg-[#06B6D4] text-[#0F172A]"
                            : isActive
                              ? "bg-[#4F46E5] text-white"
                              : "bg-slate-100 text-slate-400"
                        }`}
                      >
                        {isDone ? (
                          <Check className="size-3.5" aria-hidden="true" />
                        ) : (
                          index + 1
                        )}
                      </span>
                      <span
                        className={`truncate text-xs font-semibold ${
                          isActive ? "text-[#4F46E5]" : "text-slate-400"
                        }`}
                      >
                        {item.title}
                      </span>
                    </li>
                  );
                })}
              </ol>

              <div>
                <CardTitle className="text-xl font-bold tracking-tight text-[#0F172A]">
                  Langkah {step + 1}: {STEP_META[step].title}
                </CardTitle>
                <CardDescription className="mt-1 text-sm text-slate-500">
                  {STEP_META[step].description}
                </CardDescription>
              </div>
            </CardHeader>

            <CardContent className="px-6 sm:px-8">
              {formError ? (
                <Alert
                  ref={errorAlertRef}
                  variant="destructive"
                  tabIndex={-1}
                  className="mb-5 rounded-2xl border-rose-200 bg-rose-50 px-4 py-3 text-rose-800 outline-none focus-visible:ring-2 focus-visible:ring-rose-500"
                >
                  <AlertCircle
                    className="size-4 text-rose-600"
                    aria-hidden="true"
                  />
                  <AlertTitle className="text-sm font-bold text-rose-900">
                    Pendaftaran belum dapat dilanjutkan
                  </AlertTitle>
                  <AlertDescription className="text-xs leading-relaxed text-rose-700">
                    {formError}
                  </AlertDescription>
                </Alert>
              ) : null}

              <form onSubmit={handleSubmit} noValidate>
                <FieldGroup className="gap-5">
                  {step === 0 ? (
                    <>
                      {/* Tahun lahir / Age Gate 18+ diletakkan terlebih dahulu sesuai aturan minimisasi & Age Gate */}
                      <Field data-invalid={Boolean(fieldErrors.tahunLahir) || undefined}>
                        <FieldLabel
                          htmlFor="register-tahun-lahir"
                          className="text-sm font-semibold text-slate-800"
                        >
                          Tahun lahir
                        </FieldLabel>
                        <div className="relative">
                          <Calendar
                            className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-slate-400"
                            aria-hidden="true"
                          />
                          <Input
                            id="register-tahun-lahir"
                            name="tahunLahir"
                            type="number"
                            inputMode="numeric"
                            min={1900}
                            aria-invalid={Boolean(fieldErrors.tahunLahir)}
                            aria-describedby={
                              fieldErrors.tahunLahir
                                ? "register-tahun-lahir-error"
                                : "register-tahun-lahir-desc"
                            }
                            value={tahunLahir}
                            onChange={(event) => {
                              setTahunLahir(event.target.value);
                              clearFieldError("tahunLahir");
                            }}
                            placeholder="Contoh: 2004"
                            className="h-12 rounded-2xl border-slate-300 bg-white pl-10 pr-4 text-sm text-slate-900 shadow-xs placeholder:text-slate-400 focus-visible:border-[#4F46E5] focus-visible:ring-4 focus-visible:ring-[#4F46E5]/15 aria-invalid:border-rose-400 aria-invalid:ring-rose-200"
                          />
                        </div>
                        {fieldErrors.tahunLahir ? (
                          <FieldError
                            id="register-tahun-lahir-error"
                            className="text-xs font-medium text-rose-600"
                          >
                            {fieldErrors.tahunLahir}
                          </FieldError>
                        ) : (
                          <FieldDescription
                            id="register-tahun-lahir-desc"
                            className="text-xs text-slate-500"
                          >
                            Hanya tahun lahir yang disimpan untuk verifikasi usia
                            minimal 18 tahun.
                          </FieldDescription>
                        )}
                      </Field>

                      <Field data-invalid={Boolean(fieldErrors.nama) || undefined}>
                        <FieldLabel
                          htmlFor="register-nama"
                          className="text-sm font-semibold text-slate-800"
                        >
                          Nama lengkap
                        </FieldLabel>
                        <div className="relative">
                          <User
                            className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-slate-400"
                            aria-hidden="true"
                          />
                          <Input
                            id="register-nama"
                            name="nama"
                            type="text"
                            autoComplete="name"
                            aria-invalid={Boolean(fieldErrors.nama)}
                            aria-describedby={
                              fieldErrors.nama ? "register-nama-error" : undefined
                            }
                            value={nama}
                            onChange={(event) => {
                              setNama(event.target.value);
                              clearFieldError("nama");
                            }}
                            placeholder="Nama lengkapmu"
                            className="h-12 rounded-2xl border-slate-300 bg-white pl-10 pr-4 text-sm text-slate-900 shadow-xs placeholder:text-slate-400 focus-visible:border-[#4F46E5] focus-visible:ring-4 focus-visible:ring-[#4F46E5]/15 aria-invalid:border-rose-400 aria-invalid:ring-rose-200"
                          />
                        </div>
                        {fieldErrors.nama ? (
                          <FieldError
                            id="register-nama-error"
                            className="text-xs font-medium text-rose-600"
                          >
                            {fieldErrors.nama}
                          </FieldError>
                        ) : null}
                      </Field>

                      <Field data-invalid={Boolean(fieldErrors.email) || undefined}>
                        <FieldLabel
                          htmlFor="register-email"
                          className="text-sm font-semibold text-slate-800"
                        >
                          Email
                        </FieldLabel>
                        <div className="relative">
                          <Mail
                            className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-slate-400"
                            aria-hidden="true"
                          />
                          <Input
                            id="register-email"
                            name="email"
                            type="email"
                            inputMode="email"
                            autoComplete="email"
                            aria-invalid={Boolean(fieldErrors.email)}
                            aria-describedby={
                              fieldErrors.email
                                ? "register-email-error"
                                : undefined
                            }
                            value={email}
                            onChange={(event) => {
                              setEmail(event.target.value);
                              clearFieldError("email");
                            }}
                            placeholder="nama@email.com"
                            className="h-12 rounded-2xl border-slate-300 bg-white pl-10 pr-4 text-sm text-slate-900 shadow-xs placeholder:text-slate-400 focus-visible:border-[#4F46E5] focus-visible:ring-4 focus-visible:ring-[#4F46E5]/15 aria-invalid:border-rose-400 aria-invalid:ring-rose-200"
                          />
                        </div>
                        {fieldErrors.email ? (
                          <FieldError
                            id="register-email-error"
                            className="text-xs font-medium text-rose-600"
                          >
                            {fieldErrors.email}
                          </FieldError>
                        ) : null}
                      </Field>

                      <Field data-invalid={Boolean(fieldErrors.password) || undefined}>
                        <FieldLabel
                          htmlFor="register-password"
                          className="text-sm font-semibold text-slate-800"
                        >
                          Kata sandi
                        </FieldLabel>
                        <div className="relative">
                          <Lock
                            className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-slate-400"
                            aria-hidden="true"
                          />
                          <Input
                            id="register-password"
                            name="password"
                            type={showPassword ? "text" : "password"}
                            autoComplete="new-password"
                            aria-invalid={Boolean(fieldErrors.password)}
                            aria-describedby={
                              fieldErrors.password
                                ? "register-password-error"
                                : "register-password-desc"
                            }
                            value={password}
                            onChange={(event) => {
                              setPassword(event.target.value);
                              clearFieldError("password");
                            }}
                            placeholder="Minimal 8 karakter"
                            className="h-12 rounded-2xl border-slate-300 bg-white pl-10 pr-12 text-sm text-slate-900 shadow-xs placeholder:text-slate-400 focus-visible:border-[#4F46E5] focus-visible:ring-4 focus-visible:ring-[#4F46E5]/15 aria-invalid:border-rose-400 aria-invalid:ring-rose-200"
                          />
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            onClick={() => setShowPassword((value) => !value)}
                            aria-pressed={showPassword}
                            aria-label={
                              showPassword
                                ? "Sembunyikan kata sandi"
                                : "Tampilkan kata sandi"
                            }
                            className="absolute right-1 top-1/2 size-11 -translate-y-1/2 rounded-xl text-slate-500 hover:bg-indigo-50 hover:text-[#4F46E5]"
                          >
                            {showPassword ? (
                              <EyeOff className="size-4.5" aria-hidden="true" />
                            ) : (
                              <Eye className="size-4.5" aria-hidden="true" />
                            )}
                          </Button>
                        </div>
                        {fieldErrors.password ? (
                          <FieldError
                            id="register-password-error"
                            className="text-xs font-medium text-rose-600"
                          >
                            {fieldErrors.password}
                          </FieldError>
                        ) : (
                          <FieldDescription
                            id="register-password-desc"
                            className="text-xs text-slate-500"
                          >
                            Gunakan 8–128 karakter. Mendukung tempel &amp;
                            password manager.
                          </FieldDescription>
                        )}
                      </Field>
                    </>
                  ) : null}

                  {step === 1 ? (
                    <>
                      <FieldSet>
                        <FieldLegend
                          variant="label"
                          className="text-sm font-semibold text-slate-800"
                        >
                          Status pengguna
                        </FieldLegend>
                        <div className="grid gap-2.5 sm:grid-cols-3">
                          {STATUS_OPTIONS.map((status) => {
                            const selected = statusPengguna === status;
                            return (
                              <Button
                                key={status}
                                type="button"
                                variant="outline"
                                onClick={() => {
                                  setStatusPengguna(status);
                                  clearFieldError("statusPengguna");
                                }}
                                aria-pressed={selected}
                                className={`min-h-11 rounded-2xl px-3 py-2.5 text-sm font-semibold transition ${
                                  selected
                                    ? "border-[#4F46E5] bg-indigo-50 text-[#4F46E5] ring-3 ring-[#4F46E5]/15 hover:bg-indigo-50"
                                    : "border-slate-300 bg-white text-slate-700 hover:border-[#8B5CF6] hover:bg-slate-50"
                                }`}
                              >
                                {status}
                              </Button>
                            );
                          })}
                        </div>
                        {fieldErrors.statusPengguna ? (
                          <FieldError className="text-xs font-medium text-rose-600">
                            {fieldErrors.statusPengguna}
                          </FieldError>
                        ) : null}
                      </FieldSet>

                      <FieldSet>
                        <FieldLegend
                          variant="label"
                          className="mb-0.5 text-sm font-semibold text-slate-800"
                        >
                          Tujuan utama belajar
                        </FieldLegend>
                        <FieldDescription className="mb-2 text-xs text-slate-500">
                          Pilih 1 sampai 2 tujuan ({tujuanUtama.length}/2
                          terpilih).
                        </FieldDescription>
                        <div className="grid gap-2.5 sm:grid-cols-2">
                          {TUJUAN_OPTIONS.map((tujuan) => {
                            const selected = tujuanUtama.includes(tujuan);
                            const disabled =
                              !selected && tujuanUtama.length >= 2;
                            return (
                              <FieldLabel
                                key={tujuan}
                                className={`flex min-h-12 cursor-pointer items-center gap-3 rounded-2xl border px-4 py-3 text-sm font-semibold transition ${
                                  selected
                                    ? "border-[#4F46E5] bg-indigo-50 text-[#4F46E5] ring-2 ring-[#4F46E5]/15"
                                    : disabled
                                      ? "cursor-not-allowed border-slate-200 bg-slate-50 text-slate-400"
                                      : "border-slate-300 bg-white text-slate-700 hover:border-[#8B5CF6]"
                                }`}
                              >
                                <Checkbox
                                  checked={selected}
                                  disabled={disabled}
                                  onCheckedChange={() => toggleTujuan(tujuan)}
                                  className="size-4.5 rounded-md border-slate-400 data-checked:border-[#4F46E5] data-checked:bg-[#4F46E5]"
                                />
                                <span className="leading-snug">{tujuan}</span>
                              </FieldLabel>
                            );
                          })}
                        </div>
                        {fieldErrors.tujuanUtama ? (
                          <FieldError className="text-xs font-medium text-rose-600">
                            {fieldErrors.tujuanUtama}
                          </FieldError>
                        ) : null}
                      </FieldSet>

                      <FieldSet>
                        <FieldLegend
                          variant="label"
                          className="mb-0.5 text-sm font-semibold text-slate-800"
                        >
                          Seberapa percaya diri kamu saat berbicara?
                        </FieldLegend>
                        <FieldDescription className="mb-2 text-xs text-slate-500">
                          Skala 1 (sangat tidak percaya diri) sampai 5 (sangat
                          percaya diri).
                        </FieldDescription>
                        <div className="flex gap-2.5">
                          {[1, 2, 3, 4, 5].map((nilai) => {
                            const selected = percayaDiri === nilai;
                            return (
                              <Button
                                key={nilai}
                                type="button"
                                variant="outline"
                                onClick={() => {
                                  setPercayaDiri(nilai);
                                  clearFieldError("percayaDiri");
                                }}
                                aria-pressed={selected}
                                aria-label={`${nilai} — ${PERCAYA_DIRI_LABELS[nilai]}`}
                                className={`h-12 flex-1 rounded-2xl text-base font-extrabold transition ${
                                  selected
                                    ? "border-transparent bg-gradient-to-br from-[#4F46E5] to-[#8B5CF6] text-white shadow-[0_8px_20px_rgba(79,70,229,0.25)] hover:text-white hover:brightness-105"
                                    : "border-slate-300 bg-white text-slate-700 hover:border-[#06B6D4] hover:bg-cyan-50/40 hover:text-[#0F172A]"
                                }`}
                              >
                                {nilai}
                              </Button>
                            );
                          })}
                        </div>
                        {percayaDiri !== null ? (
                          <p className="mt-2 text-center text-sm font-semibold text-[#4F46E5]">
                            {percayaDiri} — {PERCAYA_DIRI_LABELS[percayaDiri]}
                          </p>
                        ) : null}
                        {fieldErrors.percayaDiri ? (
                          <FieldError className="text-xs font-medium text-rose-600">
                            {fieldErrors.percayaDiri}
                          </FieldError>
                        ) : null}
                      </FieldSet>
                    </>
                  ) : null}

                  {step === 2 ? (
                    <>
                      <p className="text-sm leading-relaxed text-slate-600">
                        Ketiga persetujuan berikut bersifat{" "}
                        <strong className="text-[#0F172A]">terpisah</strong>{" "}
                        (tidak dicentang otomatis) dan wajib disetujui agar
                        kamu dapat menggunakan fitur latihan TAMPIL.
                      </p>

                      <div className="space-y-3">
                        <Field
                          orientation="horizontal"
                          data-invalid={Boolean(fieldErrors.consents && !consentTerms) || undefined}
                          className={`rounded-2xl border p-4 transition ${
                            consentTerms
                              ? "border-[#4F46E5] bg-indigo-50/70"
                              : "border-slate-300 bg-white hover:border-[#8B5CF6]"
                          }`}
                        >
                          <Checkbox
                            id="consent-terms"
                            checked={consentTerms}
                            aria-invalid={Boolean(fieldErrors.consents && !consentTerms)}
                            onCheckedChange={(checked) => {
                              setConsentTerms(Boolean(checked));
                              clearFieldError("consents");
                            }}
                            className="mt-0.5 size-5 rounded-md border-slate-400 data-checked:border-[#4F46E5] data-checked:bg-[#4F46E5]"
                          />
                          <FieldContent>
                            <FieldLabel
                              htmlFor="consent-terms"
                              className="cursor-pointer text-sm font-bold text-[#0F172A]"
                            >
                              1. Syarat Layanan &amp; Kebijakan Privasi
                            </FieldLabel>
                            <FieldDescription className="text-xs leading-relaxed text-slate-600">
                              Saya menyetujui syarat layanan dan kebijakan
                              privasi TAMPIL, termasuk penyimpanan data akun
                              minimal dan progres latihan saya.
                            </FieldDescription>
                          </FieldContent>
                        </Field>

                        <Field
                          orientation="horizontal"
                          data-invalid={Boolean(fieldErrors.consents && !consentVoice) || undefined}
                          className={`rounded-2xl border p-4 transition ${
                            consentVoice
                              ? "border-[#4F46E5] bg-indigo-50/70"
                              : "border-slate-300 bg-white hover:border-[#8B5CF6]"
                          }`}
                        >
                          <Checkbox
                            id="consent-voice"
                            checked={consentVoice}
                            aria-invalid={Boolean(fieldErrors.consents && !consentVoice)}
                            onCheckedChange={(checked) => {
                              setConsentVoice(Boolean(checked));
                              clearFieldError("consents");
                            }}
                            className="mt-0.5 size-5 rounded-md border-slate-400 data-checked:border-[#4F46E5] data-checked:bg-[#4F46E5]"
                          />
                          <FieldContent>
                            <FieldLabel
                              htmlFor="consent-voice"
                              className="cursor-pointer text-sm font-bold text-[#0F172A]"
                            >
                              2. Persetujuan Perekaman Suara
                            </FieldLabel>
                            <FieldDescription className="text-xs leading-relaxed text-slate-600">
                              Saya menyetujui perekaman suara saya selama sesi
                              latihan melalui mikrofon browser untuk dianalisis
                              (tempo, jeda, kata pengisi, dan struktur bicara).
                            </FieldDescription>
                          </FieldContent>
                        </Field>

                        <Field
                          orientation="horizontal"
                          data-invalid={Boolean(fieldErrors.consents && !consentAi) || undefined}
                          className={`rounded-2xl border p-4 transition ${
                            consentAi
                              ? "border-[#4F46E5] bg-indigo-50/70"
                              : "border-slate-300 bg-white hover:border-[#8B5CF6]"
                          }`}
                        >
                          <Checkbox
                            id="consent-ai"
                            checked={consentAi}
                            aria-invalid={Boolean(fieldErrors.consents && !consentAi)}
                            onCheckedChange={(checked) => {
                              setConsentAi(Boolean(checked));
                              clearFieldError("consents");
                            }}
                            className="mt-0.5 size-5 rounded-md border-slate-400 data-checked:border-[#4F46E5] data-checked:bg-[#4F46E5]"
                          />
                          <FieldContent>
                            <FieldLabel
                              htmlFor="consent-ai"
                              className="cursor-pointer text-sm font-bold text-[#0F172A]"
                            >
                              3. Pemrosesan AI Pihak Ketiga (Groq)
                            </FieldLabel>
                            <FieldDescription className="text-xs leading-relaxed text-slate-600">
                              Saya menyetujui rekaman audio dan transkrip
                              latihan saya diproses oleh layanan AI pihak
                              ketiga (Groq) untuk transkripsi otomatis dan
                              umpan balik komunikasi.
                            </FieldDescription>
                          </FieldContent>
                        </Field>
                      </div>
                      {fieldErrors.consents ? (
                        <FieldError className="text-xs font-medium text-rose-600">
                          {fieldErrors.consents}
                        </FieldError>
                      ) : null}
                    </>
                  ) : null}

                  <div className="mt-1 flex gap-3">
                    {step > 0 ? (
                      <Button
                        type="button"
                        variant="outline"
                        onClick={handleBack}
                        disabled={submitting}
                        className="h-12 rounded-2xl border-slate-300 px-5 text-sm font-bold text-slate-700 hover:border-[#4F46E5] hover:bg-indigo-50/50 hover:text-[#4F46E5]"
                      >
                        <ArrowLeft className="size-4.5" aria-hidden="true" />
                        Kembali
                      </Button>
                    ) : null}

                    {step < STEP_META.length - 1 ? (
                      <Button
                        type="submit"
                        className="h-12 flex-1 rounded-2xl bg-gradient-to-r from-[#4F46E5] to-[#8B5CF6] text-sm font-bold text-white shadow-[0_8px_20px_rgba(79,70,229,0.28)] transition hover:brightness-105 focus-visible:ring-4 focus-visible:ring-[#4F46E5]/30"
                      >
                        Lanjut ke Langkah {step + 2}
                        <ArrowRight className="size-4.5" aria-hidden="true" />
                      </Button>
                    ) : (
                      <Button
                        type="submit"
                        disabled={submitting}
                        aria-busy={submitting}
                        className="h-12 flex-1 rounded-2xl bg-gradient-to-r from-[#4F46E5] to-[#8B5CF6] text-sm font-bold text-white shadow-[0_8px_20px_rgba(79,70,229,0.28)] transition hover:brightness-105 focus-visible:ring-4 focus-visible:ring-[#4F46E5]/30 disabled:opacity-60"
                      >
                        {submitting ? (
                          <LoaderCircle
                            className="size-4.5 animate-spin"
                            aria-hidden="true"
                          />
                        ) : (
                          <UserPlus className="size-4.5" aria-hidden="true" />
                        )}
                        {submitting ? "Mendaftarkan..." : "Daftar & Mulai"}
                      </Button>
                    )}
                  </div>
                </FieldGroup>
              </form>
            </CardContent>

            <CardFooter className="mt-1 flex-col gap-3 border-t border-slate-100 bg-white px-6 py-5 sm:px-8">
              <FieldSeparator className="w-full text-xs">
                Sudah punya akun?
              </FieldSeparator>
              <Link
                href="/login"
                className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-2xl border border-indigo-200 bg-white px-4 py-2.5 text-sm font-bold text-[#4F46E5] shadow-xs transition hover:border-[#4F46E5] hover:bg-indigo-50/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4F46E5]"
              >
                Masuk ke Akunmu
                <ArrowRight className="size-4" aria-hidden="true" />
              </Link>
            </CardFooter>
          </Card>
        </div>
      </div>
    </main>
  );
}
