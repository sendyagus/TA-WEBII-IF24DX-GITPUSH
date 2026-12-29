"use client";

import { AlertCircle, RefreshCw } from "lucide-react";

export function DashboardLoadingSkeleton() {
  return (
    <div
      className="space-y-6 animate-pulse"
      aria-busy="true"
      aria-label="Memuat data dashboard"
    >
      {/* Hero Banner Skeleton */}
      <div className="card-tampil p-6 sm:p-8 bg-slate-200/80 space-y-4">
        <div className="h-6 w-44 rounded-full bg-slate-300" />
        <div className="h-8 w-3/4 max-w-md rounded-xl bg-slate-300" />
        <div className="space-y-2 max-w-lg">
          <div className="h-4 w-full rounded bg-slate-300" />
          <div className="h-4 w-5/6 rounded bg-slate-300" />
        </div>
        <div className="flex gap-3 pt-2">
          <div className="h-10 w-44 rounded-2xl bg-slate-300" />
          <div className="h-10 w-36 rounded-2xl bg-slate-300" />
        </div>
      </div>

      {/* Grid Summary Cards Skeleton */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {[1, 2, 3].map((item) => (
          <div key={item} className="card-tampil p-5 flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-slate-200 shrink-0" />
            <div className="space-y-2 flex-1">
              <div className="h-3 w-24 rounded bg-slate-200" />
              <div className="h-5 w-32 rounded bg-slate-200" />
              <div className="h-3 w-28 rounded bg-slate-200" />
            </div>
          </div>
        ))}
      </div>

      {/* Challenge Card Skeleton */}
      <div className="card-tampil p-6 space-y-3">
        <div className="h-3 w-32 rounded bg-slate-200" />
        <div className="h-6 w-2/3 rounded bg-slate-200" />
        <div className="h-4 w-full rounded bg-slate-200" />
        <div className="h-10 w-48 rounded-2xl bg-slate-200 mt-2" />
      </div>
    </div>
  );
}

interface DashboardErrorStateProps {
  message: string;
  onRetry: () => void;
  isRetrying?: boolean;
}

export function DashboardErrorState({
  message,
  onRetry,
  isRetrying = false,
}: DashboardErrorStateProps) {
  return (
    <div
      role="alert"
      className="card-tampil p-6 sm:p-8 border border-rose-200 bg-rose-50/60 flex flex-col items-start gap-4"
    >
      <div className="flex items-center gap-3 text-rose-700">
        <div className="w-11 h-11 rounded-2xl bg-rose-100 flex items-center justify-center shrink-0">
          <AlertCircle className="w-6 h-6" />
        </div>
        <div>
          <h2 className="text-base sm:text-lg font-bold text-slate-900">
            Gagal Memuat Data Dashboard
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 mt-0.5">{message}</p>
        </div>
      </div>

      <button
        type="button"
        onClick={onRetry}
        disabled={isRetrying}
        className="inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-rose-600 text-white text-xs sm:text-sm font-semibold hover:bg-rose-700 transition disabled:opacity-60 disabled:cursor-not-allowed"
      >
        <RefreshCw className={`w-4 h-4 ${isRetrying ? "animate-spin" : ""}`} />
        <span>{isRetrying ? "Memuat ulang..." : "Coba Lagi"}</span>
      </button>
    </div>
  );
}