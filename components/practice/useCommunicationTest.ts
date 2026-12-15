"use client";

import { useEffect, useRef, useState } from "react";
import type { Dispatch, SetStateAction } from "react";
import type {
  CalculatedResult,
  SttApiResponse,
  SttStatus,
  TestStep,
  TestSubmitApiResponse,
  TestSubmitRequest,
  TranscriptSource,
  UserProfileState,
} from "@/types";
import { pickSupportedAudioMime } from "@/lib/communication-helpers";

interface UseCommunicationTestParams {
  user: UserProfileState;
  setUser: Dispatch<SetStateAction<UserProfileState>>;
  onShowToast: (msg: string) => void;
}

export function useCommunicationTest({
  user,
  setUser,
  onShowToast,
}: UseCommunicationTestParams) {
  const [selectedCaseId, setSelectedCaseId] = useState<string>("case-1");
  const [testStep, setTestStep] = useState<TestStep>(1);
  const [isRecording, setIsRecording] = useState<boolean>(false);
  const [recordDuration, setRecordDuration] = useState<number>(0);
  const [reRecordLeft, setReRecordLeft] = useState<number>(2);
  const [transcript, setTranscript] = useState<string>("");
  // Asal transkrip untuk label jujur di langkah review: hasil Whisper,
  // hasil Whisper yang disunting, atau ketikan manual.
  const [transcriptSource, setTranscriptSource] =
    useState<TranscriptSource>(null);
  const whisperTranscriptRef = useRef<string>("");
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [sttStatus, setSttStatus] = useState<SttStatus>("idle");
  const [sttError, setSttError] = useState<string | null>(null);
  const [micReady, setMicReady] = useState<boolean>(false);
  const [isSubmittingTest, setIsSubmittingTest] = useState<boolean>(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [calculatedResult, setCalculatedResult] =
    useState<CalculatedResult | null>(null);
  const [showAiFeedback, setShowAiFeedback] = useState<boolean>(false);

  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const audioStreamRef = useRef<MediaStream | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const rafRef = useRef<number | null>(null);
  const waveBarsRef = useRef<HTMLDivElement | null>(null);
  const audioUrlRef = useRef<string | null>(null);
  // Blob rekaman terakhir, disimpan agar STT dapat dicoba lagi tanpa
  // merekam ulang bila transkripsi gagal.
  const lastAudioBlobRef = useRef<Blob | null>(null);

  // Bersihkan stream/audioURL saat unmount
  useEffect(() => {
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      audioStreamRef.current?.getTracks().forEach((t) => t.stop());
      audioContextRef.current?.close().catch(() => {});
      if (audioUrlRef.current) URL.revokeObjectURL(audioUrlRef.current);
    };
  }, []);

  // Recording Timer Effect
  useEffect(() => {
    if (isRecording) {
      timerRef.current = setInterval(() => {
        setRecordDuration((prev) => prev + 1);
      }, 1000);
    } else if (timerRef.current) {
      clearInterval(timerRef.current);
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isRecording]);

  const startWaveAnimation = () => {
    const analyser = analyserRef.current;
    if (!analyser) return;
    const bufLen = analyser.frequencyBinCount;
    const dataArr = new Uint8Array(bufLen);
    const loop = () => {
      analyser.getByteFrequencyData(dataArr);
      const container = waveBarsRef.current;
      if (container) {
        const bars = container.children;
        const n = bars.length;
        for (let i = 0; i < n; i++) {
          const sample = dataArr[Math.floor((i / n) * bufLen)] || 0;
          const h = Math.max(10, Math.min(100, (sample / 255) * 120));
          const el = bars[i] as HTMLElement;
          el.style.height = `${h}%`;
          el.style.opacity = "1";
        }
      }
      rafRef.current = requestAnimationFrame(loop);
    };
    rafRef.current = requestAnimationFrame(loop);
  };

  const stopWaveAnimation = () => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    rafRef.current = null;
  };

  const transcribeAudio = async (blob: Blob) => {
    lastAudioBlobRef.current = blob;
    setSttStatus("uploading");
    setSttError(null);
    try {
      const fd = new FormData();
      const ext = blob.type.includes("mp4")
        ? "mp4"
        : blob.type.includes("ogg")
          ? "ogg"
          : "webm";
      fd.append("audio", blob, `recording.${ext}`);
      fd.append("language", "id");

      const res = await fetch("/api/stt", { method: "POST", body: fd });
      const data = ((await res.json().catch(() => null)) ?? {}) as Partial<SttApiResponse> & {
        transcript?: string;
        language?: string;
        code?: string;
      };
      const resolvedTranscript =
        typeof data.transcript === "string"
          ? data.transcript
          : data.data && typeof data.data.transcript === "string"
            ? data.data.transcript
            : null;

      if (res.ok && data.success && resolvedTranscript !== null) {
        whisperTranscriptRef.current = resolvedTranscript;
        setTranscriptSource("whisper");
        setTranscript(resolvedTranscript);
        setSttStatus("done");
        onShowToast("✅ Transkripsi Speech-to-Text (Groq Whisper) selesai.");
      } else {
        // Gagal secara jujur: transkrip tidak dikarang. Rekaman tetap
        // tersimpan sehingga pengguna bisa mencoba STT lagi, merekam
        // ulang, atau mengetik transkrip manual.
        setSttStatus("error");
        setSttError(
          data.message ||
            "Gagal mentranskripsi audio. Coba lagi, rekam ulang, atau ketik transkrip secara manual."
        );
        onShowToast(
          data.message || "STT gagal. Anda dapat mencoba lagi atau mengetik transkrip manual."
        );
      }
    } catch {
      setSttStatus("error");
      setSttError(
        "Koneksi ke server Speech-to-Text gagal. Periksa jaringan Anda, lalu coba lagi, rekam ulang, atau ketik transkrip secara manual."
      );
      onShowToast("STT tidak terjangkau. Silakan coba lagi.");
    }
  };

  /** Mengirim ulang rekaman terakhir ke STT tanpa merekam ulang. */
  const retryTranscribe = async () => {
    const blob = lastAudioBlobRef.current;
    if (!blob) {
      onShowToast("Belum ada rekaman yang dapat ditranskripsi ulang.");
      return;
    }
    await transcribeAudio(blob);
  };

  /**
   * Perubahan transkrip dari textarea review. Suntingan atas hasil
   * Whisper ditandai sebagai suntingan; teks lain adalah ketikan manual.
   */
  const handleChangeTranscript = (value: string) => {
    setTranscript(value);
    if (
      transcriptSource === "whisper" ||
      transcriptSource === "whisper-edited"
    ) {
      setTranscriptSource(
        value === whisperTranscriptRef.current ? "whisper" : "whisper-edited"
      );
    } else {
      setTranscriptSource(value.trim().length > 0 ? "manual" : null);
    }
  };

  const startRecording = async () => {
    if (!user.consents.voice || !user.consents.ai) {
      onShowToast(
        "Persetujuan perekaman suara dan pemrosesan AI pihak ketiga belum aktif. Aktifkan kembali di halaman Profil sebelum merekam."
      );
      return;
    }
    if (user.sessionsLeft <= 0) {
      onShowToast("Kuota harian sesi latihan Anda telah habis (Maks 5 sesi).");
      return;
    }
    if (
      typeof navigator === "undefined" ||
      !navigator.mediaDevices?.getUserMedia ||
      typeof MediaRecorder === "undefined"
    ) {
      onShowToast(
        "Browser ini tidak mendukung perekaman audio (MediaRecorder). Gunakan Chrome/Edge terbaru."
      );
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      audioStreamRef.current = stream;
      setMicReady(true);

      // Setup AnalyserNode untuk waveform nyata
      try {
        const AudioCtxClass =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext })
            .webkitAudioContext;
        const actx = new AudioCtxClass();
        audioContextRef.current = actx;
        const srcNode = actx.createMediaStreamSource(stream);
        const analyser = actx.createAnalyser();
        analyser.fftSize = 256;
        srcNode.connect(analyser);
        analyserRef.current = analyser;
        startWaveAnimation();
      } catch {
        analyserRef.current = null;
      }

      audioChunksRef.current = [];
      const mime = pickSupportedAudioMime();
      const recorder = new MediaRecorder(
        stream,
        mime ? { mimeType: mime } : undefined
      );
      recorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) audioChunksRef.current.push(e.data);
      };
      recorder.onstop = () => {
        stopWaveAnimation();
        const type = recorder.mimeType || mime || "audio/webm";
        const blob = new Blob(audioChunksRef.current, { type });
        if (audioUrlRef.current) URL.revokeObjectURL(audioUrlRef.current);
        const url = URL.createObjectURL(blob);
        audioUrlRef.current = url;
        setAudioUrl(url);
        stream.getTracks().forEach((t) => t.stop());
        audioContextRef.current?.close().catch(() => {});
        audioContextRef.current = null;
        analyserRef.current = null;
        setMicReady(false);
        void transcribeAudio(blob);
      };

      mediaRecorderRef.current = recorder;
      whisperTranscriptRef.current = "";
      setTranscriptSource(null);
      setTranscript("");
      setSttStatus("idle");
      setSttError(null);
      setSubmitError(null);
      setCalculatedResult(null);
      setShowAiFeedback(false);
      setRecordDuration(0);
      setIsRecording(true);
      recorder.start();
      onShowToast("🎙️ Mikrofon aktif — mulai bicara.");
    } catch (err) {
      setIsRecording(false);
      setMicReady(false);
      const msg =
        err instanceof Error && err.name === "NotAllowedError"
          ? "Izin mikrofon ditolak. Aktifkan akses mikrofon pada browser lalu ulangi."
          : "Gagal mengakses mikrofon. Pastikan perangkat audio tersedia.";
      onShowToast(msg);
    }
  };

  const stopRecording = () => {
    setIsRecording(false);
    if (recordDuration < 10) {
      onShowToast(
        "Durasi rekaman minimal 10 detik untuk evaluasi yang akurat."
      );
    }
    const rec = mediaRecorderRef.current;
    if (rec && rec.state !== "inactive") {
      rec.stop();
    }
    setTestStep(3);
  };

  const handleRetake = () => {
    if (reRecordLeft <= 0) {
      onShowToast("Batas re-record untuk sesi ini sudah habis (maks 2x).");
      return;
    }
    setReRecordLeft((prev) => prev - 1);
    setRecordDuration(0);
    whisperTranscriptRef.current = "";
    setTranscriptSource(null);
    setTranscript("");
    setSttStatus("idle");
    setSttError(null);
    setSubmitError(null);
    setCalculatedResult(null);
    setShowAiFeedback(false);
    lastAudioBlobRef.current = null;
    if (audioUrlRef.current) {
      URL.revokeObjectURL(audioUrlRef.current);
      audioUrlRef.current = null;
    }
    setAudioUrl(null);
    setTestStep(2);
    onShowToast(`Sisa kesempatan re-record: ${reRecordLeft - 1}`);
  };

  const submitTestForAnalysis = async () => {
    if (!transcript || transcript.trim().length === 0) {
      onShowToast(
        "Transkrip masih kosong. Selesaikan rekaman/STT atau ketik manual sebelum menganalisis."
      );
      return;
    }

    setIsSubmittingTest(true);
    setSubmitError(null);

    try {
      const payload: TestSubmitRequest = {
        caseId: selectedCaseId,
        transcript,
        duration: Math.max(25, recordDuration),
      };

      const res = await fetch("/api/test/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = ((await res.json().catch(() => null)) ??
        {}) as Partial<TestSubmitApiResponse>;

      if (res.ok && json.success && json.data) {
        // Feedback AI (atau catatan kuota feedback habis) sudah diputuskan
        // dan, bila diberikan, sudah dipotong kuotanya oleh server saat
        // submit. Membukanya di layar hasil tidak memotong kuota lagi.
        const feedbackAiDiberikan =
          json.meta?.feedbackAiDiberikan === true;
        setCalculatedResult(json.data);
        setShowAiFeedback(true);
        setUser((prev) => ({
          ...prev,
          xp: prev.xp + 25,
          sessionsLeft: Math.max(0, prev.sessionsLeft - 1),
          aiLeft: feedbackAiDiberikan
            ? Math.max(0, prev.aiLeft - 1)
            : prev.aiLeft,
        }));
        setTestStep(4);
        onShowToast(
          feedbackAiDiberikan
            ? "🎉 Analisis selesai! Communication Index berhasil dihitung (+25 XP)"
            : "Analisis selesai dengan metrik lokal (+25 XP). Kuota feedback AI hari ini sudah habis."
        );
      } else {
        // Tetap di langkah review: tidak ada hasil karangan yang
        // ditampilkan, dan tombol analisis yang sama adalah opsi coba lagi.
        const message =
          json.message ||
          "Gagal menghitung hasil analisis. Hasil belum ditampilkan; silakan coba lagi.";
        setCalculatedResult(null);
        setSubmitError(message);
        onShowToast(message);
      }
    } catch {
      // Respons server tidak diterima, jadi tidak dapat dipastikan apakah
      // sesi tersimpan. Jangan menampilkan skor apa pun.
      const message =
        "Koneksi ke server gagal sehingga hasil analisis tidak dapat dipastikan dan tidak ditampilkan. Periksa jaringan Anda, lalu coba lagi. Bila ragu sesi sudah tersimpan, periksa riwayat terlebih dahulu agar kuota tidak terpotong dua kali.";
      setCalculatedResult(null);
      setSubmitError(message);
      onShowToast("Analisis gagal terkirim. Silakan coba lagi.");
    } finally {
      setIsSubmittingTest(false);
    }
  };

  const handleOpenAiFeedback = () => {
    // Feedback sudah diberikan (dan kuotanya dipotong server) saat submit,
    // atau berisi catatan kuota habis. Menampilkannya tidak memotong kuota.
    setShowAiFeedback(true);
  };

  const handleFinishAndReset = () => {
    setTestStep(1);
    setRecordDuration(0);
    setSubmitError(null);
    setCalculatedResult(null);
    setShowAiFeedback(false);
  };

  return {
    selectedCaseId,
    setSelectedCaseId,
    testStep,
    setTestStep,
    isRecording,
    recordDuration,
    reRecordLeft,
    transcript,
    transcriptSource,
    handleChangeTranscript,
    audioUrl,
    sttStatus,
    sttError,
    micReady,
    isSubmittingTest,
    submitError,
    calculatedResult,
    showAiFeedback,
    waveBarsRef,
    startRecording,
    stopRecording,
    retryTranscribe,
    handleRetake,
    submitTestForAnalysis,
    handleOpenAiFeedback,
    handleFinishAndReset,
  };
}
