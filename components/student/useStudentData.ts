"use client";

import { useCallback, useEffect, useState } from "react";
import type {
  CaseStudy,
  Lesson,
  StudentApiResponse,
  TestSession,
  Unit,
  UserProfileState,
} from "@/types";
import {
  mapStudentDataToUserProfile,
  mapUnitsToLessons,
  normalizeUnitsWithDefaults,
} from "@/lib/communication-helpers";

/**
 * State awal yang jujur sebelum data asli dimuat dari server.
 * Tidak ada data contoh/mock yang ditampilkan seolah-olah data pengguna;
 * selama memuat, komponen menampilkan state loading, dan bila gagal,
 * pesan error dari `studentError`.
 */
const EMPTY_CONSENT_DETAIL = {
  granted: false,
  docVersion: "v1.4",
  grantedAt: null,
  revokedAt: null,
  updatedAt: null,
};

const EMPTY_USER_PROFILE: UserProfileState = {
  nama: "",
  email: "",
  status: "",
  goals: [],
  birthYear: 0,
  isAdult: false,
  xp: 0,
  streak: 0,
  confidenceInitial: 0,
  confidenceCurrent: 0,
  confidenceLogs: [],
  sessionsLeft: 0,
  sessionsMax: 0,
  aiLeft: 0,
  aiMax: 0,
  consents: {
    terms: false,
    voice: false,
    ai: false,
  },
  consentDetails: {
    TERMS_PRIVACY: { ...EMPTY_CONSENT_DETAIL },
    VOICE_RECORDING: { ...EMPTY_CONSENT_DETAIL },
    THIRD_PARTY_AI: { ...EMPTY_CONSENT_DETAIL },
  },
};

export function useStudentData() {
  const [user, setUser] = useState<UserProfileState>(EMPTY_USER_PROFILE);
  const [units, setUnits] = useState<Unit[]>([]);
  const [lessons, setLessons] = useState<Lesson[]>([]);
  const [caseStudies, setCaseStudies] = useState<CaseStudy[]>([]);
  const [testSessions, setTestSessions] = useState<TestSession[]>([]);
  const [isLoadingStudent, setIsLoadingStudent] = useState<boolean>(true);
  const [studentError, setStudentError] = useState<string | null>(null);

  const refreshStudentData = useCallback(async () => {
    setIsLoadingStudent(true);
    try {
      const res = await fetch("/api/student/data", { cache: "no-store" });
      const json = (await res.json()) as StudentApiResponse;

      if (res.ok && json.success && json.data) {
        if (json.data.user) {
          setUser(mapStudentDataToUserProfile(json.data.user, EMPTY_USER_PROFILE));
        } else {
          setUser(EMPTY_USER_PROFILE);
        }
        const normalizedUnits = normalizeUnitsWithDefaults(json.data.units ?? []);
        setUnits(normalizedUnits);
        setLessons(mapUnitsToLessons(normalizedUnits));
        setCaseStudies(json.data.caseStudies ?? []);
        setTestSessions(json.data.testSessions ?? []);
        setStudentError(null);
      } else {
        setStudentError(json.message || "Gagal memuat data mahasiswa.");
      }
    } catch (err: unknown) {
      const message =
        err instanceof Error
          ? err.message
          : "Tidak dapat terhubung ke server data mahasiswa.";
      setStudentError(message);
    } finally {
      setIsLoadingStudent(false);
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- sinkronisasi/fetch awal yang disengaja
    void refreshStudentData();
  }, [refreshStudentData]);

  return {
    user,
    setUser,
    units,
    lessons,
    setLessons,
    caseStudies,
    testSessions,
    isLoadingStudent,
    studentError,
    refreshStudentData,
  };
}
