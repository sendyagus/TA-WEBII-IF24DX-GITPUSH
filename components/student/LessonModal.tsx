"use client";

import { useState } from "react";
import {
  ArrowRight,
  CheckCircle2,
  ExternalLink,
  RotateCcw,
  X,
  XCircle,
} from "lucide-react";
import type { LearningMaterial, Lesson, LessonSubTab } from "@/types";
import { useTampilApp } from "@/components/providers/TampilProvider";
import { xpRewardLesson } from "@/lib/communication-helpers";

interface LessonModalProps {
  lesson: Lesson | null;
  /** Nomor urut unit lesson ini, untuk label header. */
  unitUrutan?: number;
  subTab: LessonSubTab;
  onClose: () => void;
  onChangeSubTab: (tab: LessonSubTab) => void;
}

interface HasilKuis {
  scoreKuis: number;
  lulus: boolean;
  jumlahBenar: number | null;
  totalSoal: number;
  xpDiberikan: number;
}

interface ResponsLessonComplete {
  success?: boolean;
  message?: string;
  xpDiberikan?: number;
  totalXp?: number;
  data?: {
    scoreKuis?: number | null;
    lulus?: boolean | null;
    jumlahBenar?: number | null;
    totalSoal?: number;
    xpDiberikan?: number;
    totalXp?: number;
    sudahSelesaiSebelumnya?: boolean;
  } | null;
}

/** ID video YouTube dari URL watch/shorts/live/embed/youtu.be, bila ada. */
function youtubeVideoId(contentUrl: string): string | null {
  let url: URL;
  try {
    url = new URL(contentUrl);
  } catch {
    return null;
  }
  const host = url.hostname.replace(/^(www\.|m\.)/, "");
  let id: string | null = null;
  if (host === "youtu.be") {
    id = url.pathname.split("/").filter(Boolean)[0] ?? null;
  } else if (host === "youtube.com" || host === "youtube-nocookie.com") {
    if (url.pathname === "/watch") {
      id = url.searchParams.get("v");
    } else {
      const segmen = url.pathname.split("/").filter(Boolean);
      if (["embed", "shorts", "live", "v"].includes(segmen[0])) {
        id = segmen[1] ?? null;
      }
    }
  }
  return id && /^[A-Za-z0-9_-]{6,}$/.test(id) ? id : null;
}

function isFileVideo(contentUrl: string): boolean {
  const path = contentUrl.split(/[?#]/)[0].toLowerCase();
  return [".mp4", ".webm", ".ogg", ".ogv", ".mov", ".m4v"].some((ext) =>
    path.endsWith(ext)
  );
}

/** Hanya URL http(s) atau path relatif yang boleh dirender sebagai tautan/media. */
function urlAman(contentUrl: string): boolean {
  return /^https?:\/\//i.test(contentUrl) || contentUrl.startsWith("/");
}

function MateriVideo({ materi }: { materi: LearningMaterial }) {
  const contentUrl = materi.contentUrl?.trim() ?? "";
  const youtubeId = contentUrl ? youtubeVideoId(contentUrl) : null;

  return (
    <div className="space-y-2">
      <h4 className="font-bold text-sm text-slate-900">{materi.judul}</h4>
      {materi.deskripsi && (
        <p className="text-xs text-slate-600">{materi.deskripsi}</p>
      )}
      {!contentUrl || !urlAman(contentUrl) ? (
        <p className="p-4 rounded-2xl bg-slate-50 border border-slate-200 text-sm text-slate-600">
          Video untuk materi ini belum tersedia.
        </p>
      ) : youtubeId ? (
        <iframe
          src={`https://www.youtube-nocookie.com/embed/${youtubeId}`}
          title={materi.judul}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          allowFullScreen
          className="aspect-video w-full rounded-2xl bg-slate-900"
        />
      ) : isFileVideo(contentUrl) ? (
        <video
          controls
          preload="metadata"
          src={contentUrl}
          className="aspect-video w-full rounded-2xl bg-slate-900"
        />
      ) : (
        <a
          href={contentUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-indigo-700 hover:underline"
        >
          <ExternalLink className="w-4 h-4" />
          <span>Buka video materi</span>
        </a>
      )}
    </div>
  );
}

export function LessonModal({
  lesson,
  unitUrutan,
  subTab,
  onClose,
  onChangeSubTab,
}: LessonModalProps) {
  const { refreshStudentData, showToast } = useTampilApp();
  const [mengirim, setMengirim] = useState(false);
  const [sudahSelesai, setSudahSelesai] = useState(lesson?.completed ?? false);
  const [pesanSelesai, setPesanSelesai] = useState<string | null>(
    lesson?.completed
      ? `Lesson ini sudah selesai${
          typeof lesson.quizScore === "number"
            ? ` dengan skor kuis ${lesson.quizScore}%`
            : ""
        }.`
      : null
  );
  const [pesanError, setPesanError] = useState<string | null>(null);
  const [jawaban, setJawaban] = useState<Record<string, number>>({});
  const [hasilKuis, setHasilKuis] = useState<HasilKuis | null>(null);

  if (!lesson) return null;

  const materials = lesson.materials ?? [];
  const materiVideo = materials.filter((m) => m.tipe === "VIDEO");
  const materiArtikel = materials.filter((m) => m.tipe === "ARTIKEL");
  const soalKuis = materials
    .filter((m) => m.tipe === "KUIS")
    .flatMap((m) => m.quizQuestions ?? []);
  const punyaKuis = soalKuis.length > 0;
  const semuaTerjawab = soalKuis.every((soal) => soal.id in jawaban);
  const xpLesson = xpRewardLesson(lesson);

  async function kirimKeServer(
    quizAnswers?: { questionId: string; jawaban: number }[]
  ) {
    if (!lesson || mengirim) return;
    setMengirim(true);
    setPesanError(null);
    try {
      const res = await fetch("/api/student/lesson-complete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          lessonId: lesson.id,
          ...(quizAnswers ? { quizAnswers } : {}),
        }),
      });
      const json = (await res
        .json()
        .catch(() => null)) as ResponsLessonComplete | null;

      if (!res.ok || !json?.success) {
        setPesanError(
          json?.message || "Gagal menyimpan hasil. Silakan coba lagi."
        );
        return;
      }

      const xpDiberikan = json.data?.xpDiberikan ?? json.xpDiberikan ?? 0;
      const totalXp = json.data?.totalXp ?? json.totalXp;

      if (quizAnswers && typeof json.data?.scoreKuis === "number") {
        setHasilKuis({
          scoreKuis: json.data.scoreKuis,
          lulus: json.data.lulus === true,
          jumlahBenar: json.data.jumlahBenar ?? null,
          totalSoal: json.data.totalSoal ?? soalKuis.length,
          xpDiberikan,
        });
      }

      if (json.data?.lulus === false) {
        showToast(
          `Skor kuis ${json.data.scoreKuis}%. Belum lulus, silakan coba lagi.`
        );
        await refreshStudentData();
        return;
      }

      setSudahSelesai(true);
      setPesanSelesai(
        xpDiberikan > 0
          ? `Lesson selesai! Anda mendapatkan +${xpDiberikan} XP${
              typeof totalXp === "number" ? ` (total ${totalXp} XP)` : ""
            }.`
          : "Lesson ini sudah pernah diselesaikan, XP tidak ditambah lagi."
      );
      showToast(
        xpDiberikan > 0
          ? `Lesson selesai! +${xpDiberikan} XP`
          : "Lesson sudah selesai sebelumnya."
      );
      await refreshStudentData();
    } catch {
      setPesanError("Tidak dapat terhubung ke server. Silakan coba lagi.");
    } finally {
      setMengirim(false);
    }
  }

  function handleKirimKuis() {
    if (!semuaTerjawab) return;
    void kirimKeServer(
      soalKuis.map((soal) => ({
        questionId: soal.id,
        jawaban: jawaban[soal.id],
      }))
    );
  }

  function handleCobaLagi() {
    setJawaban({});
    setHasilKuis(null);
    setPesanError(null);
  }

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
      <div className="card-tampil max-w-4xl w-full p-5 sm:p-8 space-y-5 sm:space-y-6 my-6 sm:my-8 max-h-[92vh] overflow-y-auto">
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-4">
          <div className="min-w-0">
            <span className="text-xs font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-indigo-50 text-indigo-700">
              {typeof unitUrutan === "number"
                ? `Unit ${unitUrutan} • Lesson ${lesson.urutan}`
                : `Lesson ${lesson.urutan}`}
            </span>
            <h2 className="text-lg sm:text-xl font-bold text-slate-900 mt-2">
              {lesson.judul}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Target Aspek CI: {lesson.targetAspek}
              {!sudahSelesai && ` • Selesai: +${xpLesson} XP`}
            </p>
          </div>
          <button
            type="button"
            aria-label="Tutup materi"
            onClick={onClose}
            className="p-2 rounded-xl hover:bg-slate-100 text-slate-500 shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Sub-tabs: Video, Artikel, Kuis */}
        <div className="grid grid-cols-3 gap-1.5 sm:gap-2 bg-slate-100 p-1.5 rounded-2xl text-xs font-bold">
          <button
            type="button"
            onClick={() => onChangeSubTab("video")}
            className={`py-2 px-2 sm:px-3 rounded-xl transition ${
              subTab === "video"
                ? "bg-white text-indigo-600 shadow-sm"
                : "text-slate-600"
            }`}
          >
            1. Video
          </button>
          <button
            type="button"
            onClick={() => onChangeSubTab("article")}
            className={`py-2 px-2 sm:px-3 rounded-xl transition ${
              subTab === "article"
                ? "bg-white text-indigo-600 shadow-sm"
                : "text-slate-600"
            }`}
          >
            2. Artikel
          </button>
          <button
            type="button"
            onClick={() => onChangeSubTab("quiz")}
            className={`py-2 px-2 sm:px-3 rounded-xl transition ${
              subTab === "quiz"
                ? "bg-white text-indigo-600 shadow-sm"
                : "text-slate-600"
            }`}
          >
            3. Kuis{punyaKuis ? " (≥60%)" : ""}
          </button>
        </div>

        {/* Sub-view: Video */}
        {subTab === "video" && (
          <div className="space-y-4">
            {materiVideo.length === 0 ? (
              <p className="p-4 rounded-2xl bg-slate-50 border border-slate-200 text-sm text-slate-600">
                Lesson ini tidak memiliki materi video.
              </p>
            ) : (
              materiVideo.map((materi) => (
                <MateriVideo key={materi.id} materi={materi} />
              ))
            )}
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => onChangeSubTab("article")}
                className="btn-primary-tampil text-xs"
              >
                <span>Lanjut ke Bacaan Artikel</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}

        {/* Sub-view: Artikel */}
        {subTab === "article" && (
          <div className="space-y-4">
            {materiArtikel.length === 0 ? (
              <p className="p-4 rounded-2xl bg-slate-50 border border-slate-200 text-sm text-slate-600">
                Lesson ini tidak memiliki materi artikel.
              </p>
            ) : (
              materiArtikel.map((materi) => (
                <div
                  key={materi.id}
                  className="p-4 sm:p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-3 text-sm text-slate-800 leading-relaxed"
                >
                  <h4 className="font-bold text-base text-slate-900">
                    {materi.judul}
                  </h4>
                  {materi.deskripsi && (
                    <p className="text-xs text-slate-600">{materi.deskripsi}</p>
                  )}
                  {materi.isiArtikel?.trim() ? (
                    <div className="whitespace-pre-line">{materi.isiArtikel}</div>
                  ) : (
                    <p className="text-slate-600">
                      Isi artikel untuk materi ini belum tersedia.
                    </p>
                  )}
                </div>
              ))
            )}
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => onChangeSubTab("quiz")}
                className="btn-primary-tampil text-xs"
              >
                <span>
                  {punyaKuis ? "Lanjut ke Kuis Pemahaman" : "Lanjut ke Kuis"}
                </span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}

        {/* Sub-view: Kuis */}
        {subTab === "quiz" && (
          <div className="space-y-4">
            {!punyaKuis ? (
              <p className="p-4 rounded-2xl bg-slate-50 border border-slate-200 text-sm text-slate-600">
                Lesson ini tidak memiliki kuis. Anda dapat langsung menandai
                lesson selesai di bawah.
              </p>
            ) : (
              <>
                {!sudahSelesai &&
                  hasilKuis === null &&
                  typeof lesson.quizScore === "number" && (
                    <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-800">
                      Skor percobaan kuis terakhir Anda adalah{" "}
                      <strong>{lesson.quizScore}%</strong> (syarat lulus minimal{" "}
                      <strong>60%</strong>). Silakan jawab ulang seluruh soal
                      di bawah ini.
                    </div>
                  )}

                {soalKuis.map((soal, soalIdx) => (
                  <div
                    key={soal.id}
                    className="p-4 sm:p-5 rounded-2xl bg-white border border-slate-200 space-y-4"
                  >
                    <h4 className="font-bold text-sm text-slate-900">
                      Pertanyaan {soalIdx + 1} dari {soalKuis.length}:{" "}
                      {soal.pertanyaan}
                    </h4>
                    <div className="space-y-2">
                      {soal.opsi.map((opsi, opsiIdx) => (
                        <button
                          key={opsiIdx}
                          type="button"
                          disabled={hasilKuis !== null || mengirim}
                          aria-pressed={jawaban[soal.id] === opsiIdx}
                          onClick={() =>
                            setJawaban((prev) => ({
                              ...prev,
                              [soal.id]: opsiIdx,
                            }))
                          }
                          className={`block w-full text-left p-3.5 rounded-xl border text-xs sm:text-sm transition ${
                            jawaban[soal.id] === opsiIdx
                              ? "bg-indigo-50 border-indigo-500 font-semibold text-indigo-900 ring-2 ring-indigo-500/20"
                              : "bg-slate-50 border-slate-200 hover:bg-slate-100 text-slate-700"
                          }`}
                        >
                          {opsi}
                        </button>
                      ))}
                    </div>
                  </div>
                ))}

                {hasilKuis === null ? (
                  <button
                    type="button"
                    onClick={handleKirimKuis}
                    disabled={!semuaTerjawab || mengirim}
                    className="btn-primary-tampil w-full text-xs sm:text-sm"
                  >
                    {mengirim
                      ? "Menilai jawaban..."
                      : semuaTerjawab
                        ? "Kirim Jawaban Kuis"
                        : `Jawab semua soal (${Object.keys(jawaban).length}/${soalKuis.length} terjawab)`}
                  </button>
                ) : hasilKuis.lulus ? (
                  <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-xs sm:text-sm text-emerald-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <span className="font-semibold flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 shrink-0" />
                      Lulus! Skor kuis Anda {hasilKuis.scoreKuis}%
                      {hasilKuis.jumlahBenar !== null &&
                        ` (${hasilKuis.jumlahBenar} dari ${hasilKuis.totalSoal} benar)`}
                      .
                    </span>
                    <button
                      type="button"
                      onClick={onClose}
                      className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white font-bold text-xs shrink-0 self-end sm:self-auto"
                    >
                      Selesai
                    </button>
                  </div>
                ) : (
                  <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-xs sm:text-sm text-rose-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <span className="font-semibold flex items-center gap-2">
                      <XCircle className="w-4 h-4 shrink-0" />
                      Belum lulus. Skor kuis Anda {hasilKuis.scoreKuis}%
                      {hasilKuis.jumlahBenar !== null &&
                        ` (${hasilKuis.jumlahBenar} dari ${hasilKuis.totalSoal} benar)`}
                      . Syarat lulus minimal 60%.
                    </span>
                    <button
                      type="button"
                      onClick={handleCobaLagi}
                      className="px-3 py-1.5 rounded-lg bg-rose-600 text-white font-bold text-xs shrink-0 self-end sm:self-auto flex items-center gap-1.5"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      Coba Lagi
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        )}

        {/* Tandai lesson selesai & klaim XP */}
        <div className="border-t border-slate-200 pt-4 space-y-3">
          {pesanSelesai && (
            <p className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs sm:text-sm text-emerald-800 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{pesanSelesai}</span>
            </p>
          )}
          {pesanError && (
            <p className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs sm:text-sm text-rose-700">
              {pesanError}
            </p>
          )}
          <div className="flex flex-col sm:flex-row sm:items-center justify-end gap-3">
            {punyaKuis && !sudahSelesai && (
              <p className="text-xs text-slate-500">
                Lesson ditandai selesai setelah kuis lulus (skor ≥60%).
              </p>
            )}
            {punyaKuis && !sudahSelesai ? (
              <button
                type="button"
                onClick={() => onChangeSubTab("quiz")}
                className="btn-primary-tampil text-xs sm:text-sm shrink-0"
              >
                <span>Kerjakan Kuis</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => void kirimKeServer()}
                disabled={mengirim || sudahSelesai}
                className="btn-primary-tampil text-xs sm:text-sm shrink-0"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>
                  {mengirim
                    ? "Menyimpan..."
                    : sudahSelesai
                      ? "Sudah selesai"
                      : `Tandai selesai (+${xpLesson} XP)`}
                </span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}