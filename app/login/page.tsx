"use client";

import { useRef, useState } from "react";
import type { FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Eye,
  EyeOff,
  LoaderCircle,
  Lock,
  LogIn,
  Mail,
  Mic,
  ShieldCheck,
  Sparkles,
  UserCheck,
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
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldSeparator,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";

const TRUST_POINTS = [
  {
    icon: UserCheck,
    title: "Deteksi Peran Otomatis",
    description:
      "Satu halaman login untuk mahasiswa dan admin CMS sesuai akun terdaftar.",
  },
  {
    icon: Sparkles,
    title: "Evaluasi Communication Index",
    description:
      "Lanjutkan progres latihan berbicara, riwayat skor CI, dan tantangan harianmu.",
  },
  {
    icon: ShieldCheck,
    title: "Sesi & Privasi Terproteksi",
    description:
      "Dilengkapi cookie sesi terenkripsi dan pembatasan percobaan login.",
  },
] as const;

export default function LoginPage() {
  const router = useRouter();
  const errorAlertRef = useRef<HTMLDivElement>(null);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const [emailError, setEmailError] = useState<string | null>(null);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  function validateFields(): boolean {
    const trimmedEmail = email.trim();
    let nextEmailError: string | null = null;
    let nextPasswordError: string | null = null;

    if (!trimmedEmail) {
      nextEmailError = "Alamat email wajib diisi.";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      nextEmailError = "Format email belum valid, contoh: nama@email.com.";
    }

    if (!password) {
      nextPasswordError = "Kata sandi wajib diisi.";
    } else if (password.length < 8 || password.length > 128) {
      nextPasswordError = "Kata sandi harus terdiri dari 8 sampai 128 karakter.";
    }

    setEmailError(nextEmailError);
    setPasswordError(nextPasswordError);

    if (nextEmailError || nextPasswordError) {
      setFormError("Periksa kembali data login yang ditandai di bawah ini.");
      requestAnimationFrame(() => errorAlertRef.current?.focus());
      return false;
    }

    return true;
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);

    if (!validateFields()) {
      return;
    }

    setSubmitting(true);
    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim(), password }),
      });

      const payload = (await response.json().catch(() => null)) as {
        success?: boolean;
        message?: string;
        data?: { role?: string; redirectTo?: string } | null;
      } | null;

      if (!response.ok || !payload?.success) {
        setFormError(
          payload?.message ??
            "Gagal masuk. Periksa kembali email dan kata sandimu."
        );
        requestAnimationFrame(() => errorAlertRef.current?.focus());
        return;
      }

      // Role terdeteksi otomatis oleh server: admin ke /admin, student ke /dashboard.
      const redirectTo =
        payload.data?.redirectTo === "/admin" ? "/admin" : "/dashboard";
      router.push(redirectTo);
      router.refresh();
    } catch {
      setFormError("Tidak dapat terhubung ke server. Silakan coba lagi.");
      requestAnimationFrame(() => errorAlertRef.current?.focus());
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="relative flex flex-1 flex-col justify-center overflow-hidden bg-gradient-to-br from-[#F8FAFF] via-[#EEF2FF] to-[#E0E7FF]/70 px-4 py-8 sm:px-6 sm:py-12">
      {/* Latar dekoratif lembut selaras Design System v1.4 */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-24 -top-24 size-80 rounded-full bg-[#4F46E5]/10 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-28 -right-20 size-96 rounded-full bg-[#8B5CF6]/15 blur-3xl"
      />

      <div className="relative z-10 mx-auto w-full max-w-5xl">
        {/* Bar atas ringkas untuk kembali ke Landing Page */}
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
            Login Satu Pintu
          </Badge>
        </div>

        <div className="grid items-center gap-8 lg:grid-cols-[1.05fr_0.95fr] lg:gap-12">
          {/* Kolom kiri: Pengenalan & jaminan keamanan (tampil ringkas di mobile) */}
          <section className="space-y-6">
            <div className="flex items-center gap-3.5">
              <div className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#4F46E5] via-[#8B5CF6] to-[#06B6D4] text-white shadow-[0_8px_24px_rgba(79,70,229,0.28)]">
                <Mic className="size-6" aria-hidden="true" />
              </div>
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-[#4F46E5]">
                  TAMPIL Web
                </p>
                <p className="text-sm font-medium text-slate-600">
                  AI Communication Coach
                </p>
              </div>
            </div>

            <div className="space-y-3">
              <h1 className="text-3xl font-extrabold tracking-tight text-[#0F172A] sm:text-4xl sm:leading-[1.15]">
                Masuk dan Lanjutkan Latihan Berbicaramu
              </h1>
              <p className="max-w-lg text-sm leading-relaxed text-slate-600 sm:text-base">
                Gunakan satu akun untuk mengakses ruang latihan mahasiswa maupun
                panel admin secara otomatis tanpa memilih portal terpisah.
              </p>
            </div>

            <div className="hidden gap-3 sm:grid">
              {TRUST_POINTS.map(({ icon: Icon, title, description }) => (
                <div
                  key={title}
                  className="flex items-start gap-3.5 rounded-[20px] border border-slate-200/80 bg-white/80 p-4 shadow-[0_4px_16px_rgba(15,23,42,0.04)] backdrop-blur-sm"
                >
                  <span className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-[#4F46E5]">
                    <Icon className="size-4.5" aria-hidden="true" />
                  </span>
                  <div>
                    <h2 className="text-sm font-bold text-[#0F172A]">
                      {title}
                    </h2>
                    <p className="mt-0.5 text-xs leading-relaxed text-slate-600">
                      {description}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Kolom kanan: Kartu Form Login berbasis shadcn/ui */}
          <Card className="rounded-[20px] border border-slate-200/90 bg-white py-6 shadow-[0_8px_24px_rgba(79,70,229,0.12)] ring-0 sm:py-7">
            <CardHeader className="px-6 sm:px-8">
              <CardTitle className="text-xl font-bold tracking-tight text-[#0F172A]">
                Masuk ke Akunmu
              </CardTitle>
              <CardDescription className="text-sm text-slate-500">
                Masukkan email dan kata sandi yang terdaftar di TAMPIL.
              </CardDescription>
            </CardHeader>

            <CardContent className="px-6 sm:px-8">
              {formError ? (
                <Alert
                  ref={errorAlertRef}
                  variant="destructive"
                  tabIndex={-1}
                  className="mb-5 rounded-2xl border-rose-200 bg-rose-50 px-4 py-3 text-rose-800 outline-none focus-visible:ring-2 focus-visible:ring-rose-500"
                >
                  <AlertCircle className="size-4 text-rose-600" aria-hidden="true" />
                  <AlertTitle className="text-sm font-bold text-rose-900">
                    Tidak dapat masuk
                  </AlertTitle>
                  <AlertDescription className="text-xs leading-relaxed text-rose-700">
                    {formError}
                    {emailError || passwordError ? (
                      <ul className="mt-1.5 list-disc space-y-0.5 pl-4">
                        {emailError ? (
                          <li>
                            <a href="#login-email" className="font-semibold underline">
                              {emailError}
                            </a>
                          </li>
                        ) : null}
                        {passwordError ? (
                          <li>
                            <a href="#login-password" className="font-semibold underline">
                              {passwordError}
                            </a>
                          </li>
                        ) : null}
                      </ul>
                    ) : null}
                  </AlertDescription>
                </Alert>
              ) : null}

              <form onSubmit={handleSubmit} noValidate>
                <FieldGroup className="gap-5">
                  <Field data-invalid={Boolean(emailError) || undefined}>
                    <FieldLabel
                      htmlFor="login-email"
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
                        id="login-email"
                        name="email"
                        type="email"
                        autoComplete="email"
                        inputMode="email"
                        required
                        aria-invalid={Boolean(emailError)}
                        aria-describedby={emailError ? "login-email-error" : undefined}
                        value={email}
                        onChange={(event) => {
                          setEmail(event.target.value);
                          if (emailError) setEmailError(null);
                        }}
                        placeholder="nama@email.com"
                        className="h-12 rounded-2xl border-slate-300 bg-white pl-10 pr-4 text-sm text-slate-900 shadow-xs placeholder:text-slate-400 focus-visible:border-[#4F46E5] focus-visible:ring-4 focus-visible:ring-[#4F46E5]/15 aria-invalid:border-rose-400 aria-invalid:ring-rose-200"
                      />
                    </div>
                    {emailError ? (
                      <FieldError id="login-email-error" className="text-xs font-medium text-rose-600">
                        {emailError}
                      </FieldError>
                    ) : null}
                  </Field>

                  <Field data-invalid={Boolean(passwordError) || undefined}>
                    <FieldLabel
                      htmlFor="login-password"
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
                        id="login-password"
                        name="password"
                        type={showPassword ? "text" : "password"}
                        autoComplete="current-password"
                        required
                        aria-invalid={Boolean(passwordError)}
                        aria-describedby={
                          passwordError
                            ? "login-password-error"
                            : "login-password-hint"
                        }
                        value={password}
                        onChange={(event) => {
                          setPassword(event.target.value);
                          if (passwordError) setPasswordError(null);
                        }}
                        placeholder="Masukkan kata sandimu"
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
                    {passwordError ? (
                      <FieldError
                        id="login-password-error"
                        className="text-xs font-medium text-rose-600"
                      >
                        {passwordError}
                      </FieldError>
                    ) : (
                      <FieldDescription
                        id="login-password-hint"
                        className="text-xs text-slate-500"
                      >
                        Minimal 8 karakter. Mendukung tempel &amp; password manager.
                      </FieldDescription>
                    )}
                  </Field>

                  <Button
                    type="submit"
                    disabled={submitting}
                    aria-busy={submitting}
                    className="mt-1 h-12 w-full rounded-2xl bg-gradient-to-r from-[#4F46E5] to-[#8B5CF6] text-sm font-bold text-white shadow-[0_8px_20px_rgba(79,70,229,0.28)] transition hover:brightness-105 focus-visible:ring-4 focus-visible:ring-[#4F46E5]/30 disabled:opacity-60"
                  >
                    {submitting ? (
                      <LoaderCircle
                        className="size-4.5 animate-spin"
                        aria-hidden="true"
                      />
                    ) : (
                      <LogIn className="size-4.5" aria-hidden="true" />
                    )}
                    {submitting ? "Sedang masuk..." : "Masuk ke TAMPIL"}
                  </Button>
                </FieldGroup>
              </form>
            </CardContent>

            <CardFooter className="mt-1 flex-col gap-3 border-t border-slate-100 bg-white px-6 py-5 sm:px-8">
              <FieldSeparator className="w-full text-xs">
                Baru di TAMPIL?
              </FieldSeparator>
              <Link
                href="/register"
                className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-2xl border border-indigo-200 bg-white px-4 py-2.5 text-sm font-bold text-[#4F46E5] shadow-xs transition hover:border-[#4F46E5] hover:bg-indigo-50/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4F46E5]"
              >
                Buat Akun Gratis
                <ArrowRight className="size-4" aria-hidden="true" />
              </Link>
            </CardFooter>
          </Card>
        </div>
      </div>
    </main>
  );
}
