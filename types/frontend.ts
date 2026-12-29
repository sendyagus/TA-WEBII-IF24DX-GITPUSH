import type { KeyPoint, AiFeedback } from "./entities";

/**
 * Mode navigasi utama aplikasi TAMPIL
 */
export type SystemMode = "student" | "admin" | "specs";

/**
 * Tab navigasi pada aplikasi mahasiswa / student
 */
export type StudentTab = "home" | "roadmap" | "test" | "progress" | "profile";

/**
 * 4 Tahapan alur Communication Test
 */
export type TestStep = 1 | 2 | 3 | 4;

/**
 * Status integrasi Speech-to-Text Groq Whisper
 */
export type SttStatus = "idle" | "uploading" | "done" | "error";

/**
 * Asal teks transkrip yang sedang ditinjau, untuk label yang jujur:
 * hasil Groq Whisper apa adanya, hasil Whisper yang sudah disunting
 * pengguna, ketikan manual pengguna, atau belum ada transkrip.
 */
export type TranscriptSource =
  | "whisper"
  | "whisper-edited"
  | "manual"
  | null;

/**
 * Sub-tab pada modal penampil materi pelajaran
 */
export type LessonSubTab = "video" | "article" | "quiz";

/**
 * Ringkasan status dan timestamp per consent untuk UI Profil
 */
export type ConsentTypeKey =
  | "TERMS_PRIVACY"
  | "VOICE_RECORDING"
  | "THIRD_PARTY_AI";

export interface ConsentDetailState {
  granted: boolean;
  docVersion: string;
  grantedAt: string | null;
  revokedAt: string | null;
  updatedAt: string | null;
}

export interface SelfConfidenceEntry {
  id: string;
  nilai: number;
  konteks: string;
  tanggal: string;
}

/**
 * State profil dan kuota pengguna di client frontend
 */
export interface UserProfileState {
  nama: string;
  email?: string;
  status: string;
  goals: string[];
  birthYear: number;
  isAdult: boolean;
  xp: number;
  streak: number;
  confidenceInitial: number;
  confidenceCurrent: number;
  confidenceLogs?: SelfConfidenceEntry[];
  sessionsLeft: number;
  sessionsMax: number;
  aiLeft: number;
  aiMax: number;
  consents: {
    terms: boolean;
    voice: boolean;
    ai: boolean;
  };
  consentDetails?: Record<ConsentTypeKey, ConsentDetailState>;
}

/**
 * Hasil kalkulasi kalkulator skor komunikasi di frontend
 */
export interface CalculatedResult {
  communicationIndex: number;
  kategori: string;
  metrics: {
    wpm: number;
    jumlahKata: number;
    jumlahFiller: number;
    jumlahJedaPanjang: number;
    skorJeda: number;
    skorFiller: number;
    skorTempo: number;
    skorCakupan: number;
    skorStruktur: number;
    durasiBicara?: number;
    fillerPerMenit?: number;
    totalDurasiJeda?: number;
    rasioJeda?: number;
    cakupanKeyPoints?: KeyPoint[];
  };
  aiFeedback?: AiFeedback;
}
