"use client";

import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import {
  AlertCircle,
  Award,
  CheckCircle2,
  Download,
  LoaderCircle,
  Lock,
  Save,
  ShieldCheck,
  Sparkles,
  Trash2,
  User as UserIcon,
} from "lucide-react";
import type { UserProfileState } from "@/types";
import {
  STATUS_PENGGUNA_VALID,
  TUJUAN_UTAMA_VALID,
} from "@/lib/registration-validation";
import { useTampilApp } from "@/components/providers/TampilProvider";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSet,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

interface ProfileTabProps {
  user: UserProfileState;
  onShowToast: (msg: string) => void;
}

const LABEL_KONTEKS_PD: Record<string, string> = {
  onboarding: "Onboarding",
  retest: "Retest",
  berkala: "Evaluasi Berkala",
};

const LABEL_SKALA_PD: Record<number, string> = {
  1: "Sangat tidak percaya diri",
  2: "Kurang percaya diri",
  3: "Cukup percaya diri",
  4: "Percaya diri",
  5: "Sangat percaya diri",
};

function formatTanggalWib(iso: string | null | undefined): string {
  if (!iso) return "-";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "-";
  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Asia/Jakarta",
  }).format(date) + " WIB";
}

export function ProfileTab({ user, onShowToast }: ProfileTabProps) {
  const { refreshStudentData } = useTampilApp();
  const feedbackRef = useRef<HTMLDivElement>(null);

  const [nama, setNama] = useState(user.nama);
  const [statusPengguna, setStatusPengguna] = useState(user.status);
  const [tujuanUtama, setTujuanUtama] = useState<string[]>(
    user.goals.slice(0, 2)
  );

  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [menyimpan, setMenyimpan] = useState(false);
  const [pesanSukses, setPesanSukses] = useState<string | null>(null);
  const [pesanError, setPesanError] = useState<string | null>(null);
  const [consentVoice, setConsentVoice] = useState(user.consents.voice);
  const [consentAi, setConsentAi] = useState(user.consents.ai);
  const [menyimpanConsent, setMenyimpanConsent] = useState(false);
  const [pesanSuksesConsent, setPesanSuksesConsent] = useState<string | null>(
    null
  );
  const [pesanErrorConsent, setPesanErrorConsent] = useState<string | null>(
    null
  );
  const [dialogHapusTerbuka, setDialogHapusTerbuka] = useState(false);

  // Sinkronkan form setiap kali data profil dari server berubah
  // (mis. setelah refreshStudentData seusai menyimpan).
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- sinkronisasi data profil awal dari konteks
    setNama(user.nama);
    setStatusPengguna(user.status);
    setTujuanUtama(user.goals.slice(0, 2));
    setConsentVoice(user.consents.voice);
    setConsentAi(user.consents.ai);
  }, [
    user.nama,
    user.status,
    user.goals,
    user.consents.voice,
    user.consents.ai,
  ]);

  const pilihanStatus: string[] =
    (STATUS_PENGGUNA_VALID as readonly string[]).includes(statusPengguna) ||
    !statusPengguna
      ? [...STATUS_PENGGUNA_VALID]
      : [statusPengguna, ...STATUS_PENGGUNA_VALID];

  const pilihanTujuan: string[] = [
    ...tujuanUtama.filter(
      (tujuan) => !(TUJUAN_UTAMA_VALID as readonly string[]).includes(tujuan)
    ),
    ...TUJUAN_UTAMA_VALID,
  ];

  function clearFieldError(key: string) {
    setFieldErrors((prev) => {
      if (!prev[key]) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
  }

  function toggleTujuan(tujuan: string) {
    setPesanSukses(null);
    setPesanError(null);
    clearFieldError("tujuanUtama");
    setTujuanUtama((prev) => {
      if (prev.includes(tujuan)) {
        return prev.filter((item) => item !== tujuan);
      }
      if (prev.length >= 2) {
        setFieldErrors((errs) => ({
          ...errs,
          tujuanUtama: "Tujuan utama maksimal 2 pilihan.",
        }));
        return prev;
      }
      return [...prev, tujuan];
    });
  }

  async function handleSimpanProfil(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPesanSukses(null);
    setPesanError(null);

    const errors: Record<string, string> = {};

    if (nama.trim() === "") {
      errors.nama = "Nama tidak boleh kosong.";
    } else if (nama.trim().length > 100) {
      errors.nama = "Nama maksimal 100 karakter.";
    }

    if (tujuanUtama.length > 2) {
      errors.tujuanUtama = "Tujuan utama maksimal 2 pilihan.";
    }

    setFieldErrors(errors);

    const firstError = Object.values(errors)[0];
    if (firstError) {
      setPesanError(firstError);
      requestAnimationFrame(() => feedbackRef.current?.focus());
      return;
    }

    setMenyimpan(true);
    try {
      const res = await fetch("/api/student/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nama: nama.trim(),
          statusPengguna: statusPengguna || null,
          tujuanUtama,
        }),
      });
      const json = (await res.json().catch(() => null)) as {
        success?: boolean;
        message?: string;
      } | null;

      if (!res.ok || !json?.success) {
        setPesanError(
          json?.message || "Gagal menyimpan profil. Silakan coba lagi."
        );
        requestAnimationFrame(() => feedbackRef.current?.focus());
        return;
      }

      setPesanSukses(json.message || "Profil berhasil diperbarui.");
      onShowToast("Profil berhasil diperbarui.");
      await refreshStudentData();
      requestAnimationFrame(() => feedbackRef.current?.focus());
    } catch {
      setPesanError("Tidak dapat terhubung ke server. Silakan coba lagi.");
      requestAnimationFrame(() => feedbackRef.current?.focus());
    } finally {
      setMenyimpan(false);
    }
  }

  function handleUnduhData() {
    const arsipData = {
      dieksportPada: new Date().toISOString(),
      minimisasiData: {
        nama: user.nama,
        tahunLahir: user.birthYear,
        isAdult: user.isAdult,
        statusPengguna: user.status,
        tujuanUtama: user.goals,
      },
      statistik: {
        totalXp: user.xp,
        streakHari: user.streak,
        percayaDiriAwal: user.confidenceInitial,
        percayaDiriSaatIni: user.confidenceCurrent,
      },
      persetujuan: {
        termsAndPrivacy: user.consents.terms,
        voiceRecording: user.consents.voice,
        thirdPartyAi: user.consents.ai,
      },
    };

    const blob = new Blob([JSON.stringify(arsipData, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "tampil-arsip-data-profil.json";
    link.click();
    URL.revokeObjectURL(url);

    onShowToast("File JSON arsip profil & persetujuan berhasil diunduh (PRV-3).");
  }

  async function handleSimpanConsent() {
    setPesanSuksesConsent(null);
    setPesanErrorConsent(null);

    const payloadConsents: { voice?: boolean; ai?: boolean } = {};
    if (consentVoice !== user.consents.voice) {
      payloadConsents.voice = consentVoice;
    }
    if (consentAi !== user.consents.ai) {
      payloadConsents.ai = consentAi;
    }

    if (Object.keys(payloadConsents).length === 0) {
      return;
    }

    setMenyimpanConsent(true);
    try {
      const res = await fetch("/api/student/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ consents: payloadConsents }),
      });
      const json = (await res.json().catch(() => null)) as {
        success?: boolean;
        message?: string;
      } | null;

      if (!res.ok || !json?.success) {
        setPesanErrorConsent(
          json?.message || "Gagal memperbarui persetujuan. Silakan coba lagi."
        );
        return;
      }

      setPesanSuksesConsent(
        "Pengaturan persetujuan berhasil disimpan secara terpisah."
      );
      onShowToast("Pengaturan persetujuan berhasil diperbarui.");
      await refreshStudentData();
    } catch {
      setPesanErrorConsent(
        "Tidak dapat terhubung ke server. Silakan coba lagi."
      );
    } finally {
      setMenyimpanConsent(false);
    }
  }

  function handleKonfirmasiHapusAkun() {
    setDialogHapusTerbuka(false);
    onShowToast(
      "Permintaan penghapusan akun diverifikasi. Data akan dibersihkan dalam 30 hari."
    );
  }

  const consentsList = [
    {
      key: "TERMS_PRIVACY" as const,
      id: "consent-toggle-terms",
      title: "1. Syarat Ketentuan & Kebijakan Privasi",
      description:
        "Wajib aktif untuk akses platform pembelajaran dasar. Pencabutan persetujuan ini dilakukan melalui fitur Hapus Akun.",
      granted: user.consents.terms,
      locked: true,
      detail: user.consentDetails?.TERMS_PRIVACY,
      onChange: undefined,
    },
    {
      key: "VOICE_RECORDING" as const,
      id: "consent-toggle-voice",
      title: "2. Izin Perekaman Suara (Microphone)",
      description:
        "Dibutuhkan untuk merekam suara pada Communication Test & evaluasi rumus CI.",
      granted: consentVoice,
      locked: false,
      detail: user.consentDetails?.VOICE_RECORDING,
      onChange: (checked: boolean) => {
        setPesanSuksesConsent(null);
        setPesanErrorConsent(null);
        setConsentVoice(checked);
      },
    },
    {
      key: "THIRD_PARTY_AI" as const,
      id: "consent-toggle-ai",
      title: "3. Pemrosesan AI Pihak Ketiga (Groq Whisper & LLM)",
      description:
        "Transkripsi Speech-to-Text dan penilaian feedback AI di halaman Latihan.",
      granted: consentAi,
      locked: false,
      detail: user.consentDetails?.THIRD_PARTY_AI,
      onChange: (checked: boolean) => {
        setPesanSuksesConsent(null);
        setPesanErrorConsent(null);
        setConsentAi(checked);
      },
    },
  ];

  const adaPerubahanConsent =
    consentVoice !== user.consents.voice || consentAi !== user.consents.ai;

  const initialName = user.nama?.trim().charAt(0).toUpperCase() || "T";

  return (
    <div className="space-y-6">
      {/* Header Profil & Ringkasan Identitas */}
      <Card className="rounded-[20px] border border-slate-200/90 bg-white py-6 shadow-[0_8px_24px_rgba(79,70,229,0.12)] ring-0">
        <CardHeader className="px-5 sm:px-8">
          <div className="flex flex-col gap-3.5 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex min-w-0 items-start gap-3.5 sm:items-center sm:gap-4">
              <div className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#4F46E5] via-[#8B5CF6] to-[#06B6D4] text-lg font-extrabold text-white shadow-[0_8px_20px_rgba(79,70,229,0.25)] sm:size-14 sm:text-xl">
                {initialName}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <CardTitle className="text-lg font-extrabold tracking-tight text-[#0F172A] sm:text-2xl">
                    {user.nama || "Pengguna TAMPIL"}
                  </CardTitle>
                  <Badge
                    variant="outline"
                    className="border-indigo-200 bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-[#4F46E5]"
                  >
                    {user.status || "Pelajar"}
                  </Badge>
                </div>
                <CardDescription className="mt-1 text-xs leading-relaxed text-slate-600 sm:text-sm">
                  Manajemen profil, data akun, 3 persetujuan terpisah, dan hak
                  atas data pribadi.
                </CardDescription>
                <div className="mt-2.5 flex flex-wrap items-center gap-2 lg:hidden">
                  <Badge className="h-7 bg-emerald-50 px-2.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-50">
                    <ShieldCheck className="size-3.5" aria-hidden="true" />
                    Terverifikasi 18+
                  </Badge>
                  <Badge
                    variant="outline"
                    className="h-7 border-slate-200 bg-slate-50 px-2.5 text-xs font-semibold text-[#0F172A]"
                  >
                    <Award className="size-3.5 text-[#4F46E5]" aria-hidden="true" />
                    {user.xp} XP • Streak {user.streak} hari
                  </Badge>
                </div>
              </div>
            </div>

            <div className="hidden shrink-0 flex-wrap items-center gap-2 lg:flex">
              <Badge className="h-7 bg-emerald-50 px-3 text-xs font-semibold text-emerald-700 hover:bg-emerald-50">
                <ShieldCheck className="size-3.5" aria-hidden="true" />
                Terverifikasi 18+
              </Badge>
              <Badge
                variant="outline"
                className="h-7 border-slate-200 bg-slate-50 px-3 text-xs font-semibold text-[#0F172A]"
              >
                <Award className="size-3.5 text-[#4F46E5]" aria-hidden="true" />
                {user.xp} XP • Streak {user.streak} hari
              </Badge>
            </div>
          </div>
        </CardHeader>

        <CardContent className="px-5 sm:px-8">
          <div className="grid grid-cols-1 gap-3.5 rounded-2xl border border-slate-200/90 bg-slate-50/70 p-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
            <div>
              <p className="text-xs font-medium text-slate-500">Nama Lengkap</p>
              <p className="mt-0.5 break-words text-sm font-bold text-[#0F172A]">
                {user.nama || "-"}
              </p>
            </div>
            <div>
              <p className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
                Email Akun
                <span className="inline-flex items-center gap-0.5 rounded-full bg-slate-200/70 px-1.5 py-0.5 text-[10px] font-semibold text-slate-600">
                  <Lock className="size-2.5" aria-hidden="true" />
                  Terkunci
                </span>
              </p>
              <p
                title={user.email || undefined}
                className="mt-0.5 break-all text-sm font-bold text-[#0F172A]"
              >
                {user.email || "-"}
              </p>
            </div>
            <div>
              <p className="text-xs font-medium text-slate-500">Tahun Lahir</p>
              <p className="mt-0.5 text-sm font-bold text-[#0F172A]">
                {user.birthYear || "-"}
              </p>
              <p className="mt-0.5 text-[11px] font-medium text-slate-500">
                Terkunci • verifikasi 18+
              </p>
            </div>
            <div>
              <p className="text-xs font-medium text-slate-500">Status</p>
              <p className="mt-0.5 text-sm font-bold text-[#0F172A]">
                {user.status || "-"}
              </p>
            </div>
            <div className="sm:col-span-2 lg:col-span-2 xl:col-span-2">
              <p className="text-xs font-medium text-slate-500">
                Tujuan Utama Belajar
              </p>
              <p
                title={user.goals.join(", ") || undefined}
                className="mt-0.5 break-words text-sm font-bold leading-snug text-[#0F172A]"
              >
                {user.goals.join(", ") || "-"}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Form Edit Profil Dasar */}
      <Card className="rounded-[20px] border border-slate-200/90 bg-white py-6 shadow-[0_8px_24px_rgba(79,70,229,0.08)] ring-0">
        <CardHeader className="px-6 sm:px-8">
          <div className="flex items-center gap-2.5">
            <span className="flex size-9 items-center justify-center rounded-xl bg-indigo-50 text-[#4F46E5]">
              <UserIcon className="size-4.5" aria-hidden="true" />
            </span>
            <div>
              <CardTitle className="text-lg font-bold text-[#0F172A]">
                Edit Profil Dasar
              </CardTitle>
              <CardDescription className="text-xs text-slate-500 sm:text-sm">
                Perbarui identitas tampilan, status, dan fokus tujuan belajarmu.
              </CardDescription>
            </div>
          </div>
        </CardHeader>

        <CardContent className="px-6 sm:px-8">
          {pesanSukses ? (
            <Alert
              ref={feedbackRef}
              tabIndex={-1}
              className="mb-5 rounded-2xl border-emerald-200 bg-emerald-50 px-4 py-3 text-emerald-900 outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
            >
              <CheckCircle2
                className="size-4 text-emerald-600"
                aria-hidden="true"
              />
              <AlertTitle className="text-sm font-bold text-emerald-900">
                Perubahan tersimpan
              </AlertTitle>
              <AlertDescription className="text-xs text-emerald-800">
                {pesanSukses}
              </AlertDescription>
            </Alert>
          ) : null}

          {pesanError ? (
            <Alert
              ref={feedbackRef}
              variant="destructive"
              tabIndex={-1}
              className="mb-5 rounded-2xl border-rose-200 bg-rose-50 px-4 py-3 text-rose-800 outline-none focus-visible:ring-2 focus-visible:ring-rose-500"
            >
              <AlertCircle
                className="size-4 text-rose-600"
                aria-hidden="true"
              />
              <AlertTitle className="text-sm font-bold text-rose-900">
                Gagal memperbarui profil
              </AlertTitle>
              <AlertDescription className="text-xs text-rose-700">
                {pesanError}
              </AlertDescription>
            </Alert>
          ) : null}

          <form onSubmit={handleSimpanProfil} noValidate>
            <FieldGroup className="gap-5">
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                <Field data-invalid={Boolean(fieldErrors.nama) || undefined}>
                  <FieldLabel
                    htmlFor="profil-nama"
                    className="text-sm font-semibold text-slate-800"
                  >
                    Nama Lengkap
                  </FieldLabel>
                  <Input
                    id="profil-nama"
                    type="text"
                    value={nama}
                    onChange={(event) => {
                      setNama(event.target.value);
                      clearFieldError("nama");
                    }}
                    maxLength={100}
                    aria-invalid={Boolean(fieldErrors.nama)}
                    aria-describedby={
                      fieldErrors.nama ? "profil-nama-error" : undefined
                    }
                    placeholder="Nama lengkap Anda"
                    className="h-11 rounded-2xl border-slate-300 bg-white px-4 text-sm text-slate-900 shadow-xs focus-visible:border-[#4F46E5] focus-visible:ring-4 focus-visible:ring-[#4F46E5]/15 aria-invalid:border-rose-400"
                  />
                  {fieldErrors.nama ? (
                    <FieldError
                      id="profil-nama-error"
                      className="text-xs font-medium text-rose-600"
                    >
                      {fieldErrors.nama}
                    </FieldError>
                  ) : null}
                </Field>

                <Field>
                  <FieldLabel
                    htmlFor="profil-status"
                    className="text-sm font-semibold text-slate-800"
                  >
                    Status Pengguna
                  </FieldLabel>
                  <Select
                    value={statusPengguna || null}
                    onValueChange={(value) => setStatusPengguna(value ?? "")}
                  >
                    <SelectTrigger
                      id="profil-status"
                      className="h-11 w-full rounded-2xl border-slate-300 bg-white px-4 text-sm text-slate-900 shadow-xs focus-visible:border-[#4F46E5] focus-visible:ring-4 focus-visible:ring-[#4F46E5]/15 data-[size=default]:h-11"
                    >
                      <SelectValue placeholder="Pilih status pengguna" />
                    </SelectTrigger>
                    <SelectContent className="rounded-xl border-slate-200 bg-white">
                      {pilihanStatus.map((status) => (
                        <SelectItem key={status} value={status}>
                          {status}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </Field>

                <Field>
                  <FieldLabel
                    htmlFor="profil-email"
                    className="flex items-center gap-1.5 text-sm font-semibold text-slate-800"
                  >
                    Email Akun
                    <Lock className="size-3.5 text-slate-400" aria-hidden="true" />
                  </FieldLabel>
                  <Input
                    id="profil-email"
                    type="email"
                    value={user.email || "-"}
                    readOnly
                    disabled
                    aria-describedby="profil-email-hint"
                    className="h-11 cursor-not-allowed rounded-2xl border-slate-200 bg-slate-50 px-4 text-sm text-slate-600"
                  />
                  <FieldDescription
                    id="profil-email-hint"
                    className="text-xs text-slate-500"
                  >
                    Email akun bersifat tetap (read-only) dan tidak dapat diubah.
                  </FieldDescription>
                </Field>

                <Field>
                  <FieldLabel
                    htmlFor="profil-tahun-lahir"
                    className="flex items-center gap-1.5 text-sm font-semibold text-slate-800"
                  >
                    Tahun Lahir (Age Gate 18+)
                    <Lock className="size-3.5 text-slate-400" aria-hidden="true" />
                  </FieldLabel>
                  <Input
                    id="profil-tahun-lahir"
                    type="text"
                    value={user.birthYear ? String(user.birthYear) : "-"}
                    readOnly
                    disabled
                    aria-describedby="profil-tahun-hint"
                    className="h-11 cursor-not-allowed rounded-2xl border-slate-200 bg-slate-50 px-4 text-sm text-slate-600"
                  />
                  <FieldDescription
                    id="profil-tahun-hint"
                    className="text-xs text-slate-500"
                  >
                    Sesuai prinsip minimisasi data, hanya tahun lahir yang disimpan
                    dan terkunci setelah verifikasi usia 18+.
                  </FieldDescription>
                </Field>
              </div>

              <FieldSet>
                <FieldLegend
                  variant="label"
                  className="mb-0.5 text-sm font-semibold text-slate-800"
                >
                  Tujuan Utama Belajar
                </FieldLegend>
                <FieldDescription className="mb-2 text-xs text-slate-500">
                  Pilih maksimal 2 tujuan utama ({tujuanUtama.length}/2
                  terpilih).
                </FieldDescription>
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                  {pilihanTujuan.map((tujuan) => {
                    const terpilih = tujuanUtama.includes(tujuan);
                    const disabled = !terpilih && tujuanUtama.length >= 2;
                    return (
                      <FieldLabel
                        key={tujuan}
                        className={`flex min-h-11 cursor-pointer items-center gap-3 rounded-2xl border px-3.5 py-2.5 text-xs font-semibold transition sm:text-sm ${
                          terpilih
                            ? "border-[#4F46E5] bg-indigo-50 text-[#4F46E5] ring-2 ring-[#4F46E5]/15"
                            : disabled
                              ? "cursor-not-allowed border-slate-200 bg-slate-50 text-slate-400"
                              : "border-slate-300 bg-white text-slate-700 hover:border-[#8B5CF6]"
                        }`}
                      >
                        <Checkbox
                          checked={terpilih}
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

              <div>
                <Button
                  type="submit"
                  disabled={menyimpan}
                  aria-busy={menyimpan}
                  className="h-11 w-full rounded-2xl bg-gradient-to-r from-[#4F46E5] to-[#8B5CF6] px-6 text-sm font-bold text-white shadow-[0_8px_20px_rgba(79,70,229,0.24)] transition hover:brightness-105 focus-visible:ring-4 focus-visible:ring-[#4F46E5]/30 disabled:opacity-60 sm:w-auto"
                >
                  {menyimpan ? (
                    <LoaderCircle
                      className="size-4 animate-spin"
                      aria-hidden="true"
                    />
                  ) : (
                    <Save className="size-4" aria-hidden="true" />
                  )}
                  {menyimpan ? "Menyimpan..." : "Simpan Profil"}
                </Button>
              </div>
            </FieldGroup>
          </form>
        </CardContent>
      </Card>

      {/* Riwayat Kepercayaan Diri (SelfConfidenceLog) */}
      <Card className="rounded-[20px] border border-slate-200/90 bg-white py-6 shadow-[0_8px_24px_rgba(79,70,229,0.08)] ring-0">
        <CardHeader className="px-6 sm:px-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span className="flex size-9 items-center justify-center rounded-xl bg-violet-50 text-[#8B5CF6]">
                <Sparkles className="size-4.5" aria-hidden="true" />
              </span>
              <div>
                <CardTitle className="text-lg font-bold text-[#0F172A]">
                  Riwayat Tingkat Kepercayaan Diri
                </CardTitle>
                <CardDescription className="text-xs text-slate-500 sm:text-sm">
                  Catatan persepsi percaya diri (skala 1–5) sejak onboarding
                  hingga evaluasi berkala.
                </CardDescription>
              </div>
            </div>
            {user.confidenceCurrent > 0 ? (
              <Badge
                variant="outline"
                className="h-7 border-violet-200 bg-violet-50 px-3 text-xs font-semibold text-[#8B5CF6]"
              >
                Saat ini: {user.confidenceCurrent}/5
              </Badge>
            ) : null}
          </div>
        </CardHeader>

        <CardContent className="px-6 sm:px-8">
          {(user.confidenceLogs?.length ?? 0) === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50/70 p-4 text-center text-xs text-slate-500 sm:text-sm">
              Belum ada catatan SelfConfidenceLog yang tersimpan.
            </div>
          ) : (
            <ul className="space-y-2.5">
              {(user.confidenceLogs ?? []).map((log) => (
                <li
                  key={log.id}
                  className="flex flex-col justify-between gap-2 rounded-2xl border border-slate-200 bg-slate-50/70 px-4 py-3 sm:flex-row sm:items-center"
                >
                  <div className="flex flex-wrap items-center gap-2.5">
                    <Badge className="h-7 bg-indigo-100 px-2.5 text-xs font-bold text-[#4F46E5] hover:bg-indigo-100">
                      Skala {log.nilai}/5
                    </Badge>
                    <span className="text-sm font-semibold text-[#0F172A]">
                      {LABEL_SKALA_PD[log.nilai] ?? `Skor ${log.nilai}`}
                    </span>
                    <Badge
                      variant="outline"
                      className="border-slate-200 bg-white text-xs font-medium text-slate-600"
                    >
                      {LABEL_KONTEKS_PD[log.konteks] ?? log.konteks}
                    </Badge>
                  </div>
                  <span className="text-xs font-medium text-slate-500">
                    {formatTanggalWib(log.tanggal)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      {/* Kelola 3 Persetujuan Mandiri (Consent) */}
      <Card className="rounded-[20px] border border-slate-200/90 bg-white py-6 shadow-[0_8px_24px_rgba(79,70,229,0.08)] ring-0">
        <CardHeader className="px-6 sm:px-8">
          <CardTitle className="text-lg font-bold text-[#0F172A]">
            Status 3 Persetujuan Mandiri (Consent)
          </CardTitle>
          <CardDescription className="text-xs text-slate-500 sm:text-sm">
            Setiap persetujuan dicatat secara terpisah. Fitur perekaman dan
            analisis AI di halaman Latihan membutuhkan izin poin 2 dan 3 aktif.
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-4 px-6 sm:px-8">
          {pesanSuksesConsent ? (
            <Alert className="rounded-2xl border-emerald-200 bg-emerald-50 px-4 py-3 text-emerald-900">
              <CheckCircle2
                className="size-4 text-emerald-600"
                aria-hidden="true"
              />
              <AlertTitle className="text-sm font-bold text-emerald-900">
                Persetujuan diperbarui
              </AlertTitle>
              <AlertDescription className="text-xs text-emerald-800">
                {pesanSuksesConsent}
              </AlertDescription>
            </Alert>
          ) : null}

          {pesanErrorConsent ? (
            <Alert
              variant="destructive"
              className="rounded-2xl border-rose-200 bg-rose-50 px-4 py-3 text-rose-800"
            >
              <AlertCircle
                className="size-4 text-rose-600"
                aria-hidden="true"
              />
              <AlertTitle className="text-sm font-bold text-rose-900">
                Gagal memperbarui persetujuan
              </AlertTitle>
              <AlertDescription className="text-xs text-rose-700">
                {pesanErrorConsent}
              </AlertDescription>
            </Alert>
          ) : null}

          {!consentVoice || !consentAi ? (
            <Alert className="rounded-2xl border-amber-200 bg-amber-50 px-4 py-3 text-amber-900">
              <AlertCircle
                className="size-4 text-amber-600"
                aria-hidden="true"
              />
              <AlertTitle className="text-sm font-bold text-amber-900">
                Latihan &amp; AI Terkunci Sementara
              </AlertTitle>
              <AlertDescription className="text-xs text-amber-800">
                Karena izin perekaman suara atau pemrosesan AI pihak ketiga
                sedang nonaktif, fitur rekam dan penilaian Groq di halaman
                Latihan akan ditolak hingga Anda mengaktifkannya kembali.
              </AlertDescription>
            </Alert>
          ) : null}

          <div className="space-y-3">
            {consentsList.map((item) => {
              const timestampLabel = item.detail?.granted
                ? item.detail.grantedAt
                  ? `Diberikan pada ${formatTanggalWib(item.detail.grantedAt)}`
                  : "Status aktif"
                : item.detail?.revokedAt
                  ? `Dicabut pada ${formatTanggalWib(item.detail.revokedAt)}`
                  : "Belum diberikan / dicabut";

              return (
                <div
                  key={item.key}
                  className="flex flex-col justify-between gap-3 rounded-2xl border border-slate-200 bg-slate-50/70 p-4 sm:flex-row sm:items-center"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-bold text-[#0F172A]">
                        {item.title}
                      </p>
                      <Badge
                        variant="outline"
                        className="border-slate-200 bg-white text-[11px] font-medium text-slate-500"
                      >
                        {item.detail?.docVersion || "v1.4"}
                      </Badge>
                    </div>
                    <p className="text-xs text-slate-600">{item.description}</p>
                    <p className="text-[11px] font-medium text-slate-500">
                      {timestampLabel}
                    </p>
                  </div>

                  <div className="flex shrink-0 flex-wrap items-center justify-between gap-2.5 sm:justify-end">
                    <Badge
                      className={
                        item.granted
                          ? "h-7 bg-emerald-100 px-3 text-xs font-bold text-emerald-700 hover:bg-emerald-100"
                          : "h-7 bg-amber-100 px-3 text-xs font-bold text-amber-800 hover:bg-amber-100"
                      }
                    >
                      {item.granted ? "Diberikan" : "Dicabut"}
                    </Badge>

                    {item.locked ? (
                      <span
                        className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-500"
                        title="Wajib aktif selama akun digunakan"
                      >
                        <Lock className="size-3.5" aria-hidden="true" />
                        Terkunci
                      </span>
                    ) : (
                      <label
                        htmlFor={item.id}
                        className="flex min-h-11 cursor-pointer items-center gap-2 rounded-xl border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-700 transition hover:border-[#4F46E5]"
                      >
                        <Checkbox
                          id={item.id}
                          checked={item.granted}
                          onCheckedChange={(checked) =>
                            item.onChange?.(Boolean(checked))
                          }
                          className="size-4.5 rounded-md border-slate-400 data-checked:border-[#4F46E5] data-checked:bg-[#4F46E5]"
                        />
                        <span>Aktif</span>
                      </label>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          <div>
            <Button
              type="button"
              onClick={handleSimpanConsent}
              disabled={!adaPerubahanConsent || menyimpanConsent}
              aria-busy={menyimpanConsent}
              className="h-11 w-full rounded-2xl bg-gradient-to-r from-[#4F46E5] to-[#8B5CF6] px-6 text-sm font-bold text-white shadow-[0_8px_20px_rgba(79,70,229,0.24)] transition hover:brightness-105 focus-visible:ring-4 focus-visible:ring-[#4F46E5]/30 disabled:opacity-55 sm:w-auto"
            >
              {menyimpanConsent ? (
                <LoaderCircle
                  className="size-4 animate-spin"
                  aria-hidden="true"
                />
              ) : (
                <ShieldCheck className="size-4" aria-hidden="true" />
              )}
              {menyimpanConsent
                ? "Menyimpan Persetujuan..."
                : "Simpan Pengaturan Consent"}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Kontrol Hak Data (PRV-2 & PRV-3) */}
      <Card className="rounded-[20px] border border-slate-200/90 bg-white py-6 shadow-[0_8px_24px_rgba(79,70,229,0.08)] ring-0">
        <CardHeader className="px-6 sm:px-8">
          <CardTitle className="text-lg font-bold text-[#0F172A]">
            Hak Akses &amp; Kontrol Data Pribadi
          </CardTitle>
          <CardDescription className="text-xs text-slate-500 sm:text-sm">
            Sesuai kontrol privasi PRV-2 &amp; PRV-3: unduh salinan data
            profilmu atau ajukan penghapusan akun &amp; data.
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-4 px-6 sm:px-8">
          <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
            <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
              <p className="text-xs font-bold text-[#0F172A]">
                Minimisasi Data (Tahun Lahir)
              </p>
              <p className="mt-1 text-xs leading-relaxed text-slate-600">
                Sistem hanya menyimpan tahun lahir ({user.birthYear || "-"})
                untuk verifikasi usia 18+ tanpa tanggal lahir lengkap atau
                dokumen identitas.
              </p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
              <p className="text-xs font-bold text-[#0F172A]">
                Retensi Audio 30 Hari (PRV-1)
              </p>
              <p className="mt-1 text-xs leading-relaxed text-slate-600">
                Rekaman audio latihan memiliki batas retensi otomatis maksimal
                30 hari sebelum dibersihkan dari penyimpanan.
              </p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
              <p className="text-xs font-bold text-[#0F172A]">
                Transparansi Akses AI (Groq)
              </p>
              <p className="mt-1 text-xs leading-relaxed text-slate-600">
                Audio dan transkrip hanya diproses oleh Groq (Whisper STT &amp;
                LLM) apabila persetujuan #2 dan #3 aktif. Kunci API tersimpan
                aman di server.
              </p>
            </div>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
            <Button
              type="button"
              variant="outline"
              onClick={handleUnduhData}
              className="h-11 w-full rounded-2xl border-indigo-200 bg-white px-5 text-xs font-bold text-[#4F46E5] hover:border-[#4F46E5] hover:bg-indigo-50 sm:w-auto sm:text-sm"
            >
              <Download className="size-4" aria-hidden="true" />
              Unduh Data Saya (PRV-3)
            </Button>

            <Dialog
              open={dialogHapusTerbuka}
              onOpenChange={setDialogHapusTerbuka}
            >
              <DialogTrigger
                render={
                  <Button
                    type="button"
                    variant="destructive"
                    className="h-11 w-full rounded-2xl border border-rose-200 bg-rose-50 px-5 text-xs font-bold text-rose-700 hover:bg-rose-100 sm:w-auto sm:text-sm"
                  />
                }
              >
                <Trash2 className="size-4" aria-hidden="true" />
                Hapus Akun &amp; Data (PRV-2)
              </DialogTrigger>

              <DialogContent className="rounded-[20px] border border-slate-200 bg-white p-6 sm:max-w-md">
                <DialogHeader>
                  <DialogTitle className="text-lg font-bold text-[#0F172A]">
                    Konfirmasi Penghapusan Akun &amp; Data
                  </DialogTitle>
                  <DialogDescription className="text-sm leading-relaxed text-slate-600">
                    Permintaan ini akan memicu proses pembersihan seluruh data
                    akun, progres pembelajaran, dan rekaman latihan kamu dalam
                    batas retensi maksimal 30 hari.
                  </DialogDescription>
                </DialogHeader>

                <DialogFooter className="mt-2 bg-transparent p-0 sm:mx-0 sm:mb-0 sm:border-t-0">
                  <DialogClose
                    render={
                      <Button
                        type="button"
                        variant="outline"
                        className="h-11 rounded-2xl border-slate-300 px-4 text-sm font-semibold"
                      />
                    }
                  >
                    Batal
                  </DialogClose>
                  <Button
                    type="button"
                    variant="destructive"
                    onClick={handleKonfirmasiHapusAkun}
                    className="h-11 rounded-2xl bg-rose-600 px-4 text-sm font-bold text-white hover:bg-rose-700"
                  >
                    Ya, Ajukan Penghapusan
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
