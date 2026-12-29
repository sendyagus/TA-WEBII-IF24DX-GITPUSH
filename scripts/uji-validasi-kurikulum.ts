// Uji terisolasi aturan validasi CRUD Kurikulum (tanpa database).
// Jalankan: npx tsx scripts/uji-validasi-kurikulum.ts
import { parsePayload } from "../lib/admin-content-validation";

let lolos = 0;
let gagal = 0;

function harusLolos(nama: string, fn: () => unknown) {
  try {
    fn();
    lolos += 1;
    console.log(`OK   ${nama}`);
  } catch (e) {
    gagal += 1;
    console.log(`GAGAL ${nama}: ${(e as Error).message}`);
  }
}

function harusDitolak(nama: string, fn: () => unknown) {
  try {
    fn();
    gagal += 1;
    console.log(`GAGAL ${nama}: seharusnya ditolak`);
  } catch {
    lolos += 1;
    console.log(`OK   ${nama} (ditolak)`);
  }
}

const unit = { nama: "Komunikasi Sehari-hari", konteks: "Daily", urutan: 1, status: "DRAFT" };
harusLolos("unit valid", () => parsePayload("units", unit));
harusDitolak("nama unit >120 karakter", () =>
  parsePayload("units", { ...unit, nama: "x".repeat(121) })
);
harusDitolak("konteks unit >120 karakter", () =>
  parsePayload("units", { ...unit, konteks: "x".repeat(121) })
);
harusDitolak("urutan unit 101", () => parsePayload("units", { ...unit, urutan: 101 }));

const lesson = { unitId: "u1", judul: "Mengurangi Kata Pengisi", urutan: 1, targetAspek: "TEMPO", status: "DRAFT" };
harusLolos("lesson valid", () => parsePayload("lessons", lesson));
harusDitolak("judul lesson >120 karakter", () =>
  parsePayload("lessons", { ...lesson, judul: "x".repeat(121) })
);

const materi = { lessonId: "l1", judul: "Video Jeda", tipe: "VIDEO", deskripsi: null, contentUrl: "https://contoh.id/video", isiArtikel: null, xpReward: 5, isRequired: true, status: "PUBLISHED" };
harusLolos("materi video terbit valid", () => parsePayload("materials", materi));
harusDitolak("judul materi >120 karakter", () =>
  parsePayload("materials", { ...materi, judul: "x".repeat(121) })
);
harusDitolak("deskripsi materi >500 karakter", () =>
  parsePayload("materials", { ...materi, deskripsi: "x".repeat(501) })
);
harusDitolak("video terbit tanpa URL", () =>
  parsePayload("materials", { ...materi, contentUrl: null })
);
harusDitolak("xp materi 501", () => parsePayload("materials", { ...materi, xpReward: 501 }));

const soal = { materialId: "m1", pertanyaan: "Apa fungsi jeda?", opsi: ["Menekankan poin", "Mengisi waktu"], jawabanBenar: 0, penjelasan: "Jeda menekankan poin.", status: "PUBLISHED" };
harusLolos("soal kuis valid", () => parsePayload("quiz-questions", soal));
harusDitolak("pertanyaan >500 karakter", () =>
  parsePayload("quiz-questions", { ...soal, pertanyaan: "x".repeat(501) })
);
harusDitolak("opsi >200 karakter", () =>
  parsePayload("quiz-questions", { ...soal, opsi: ["x".repeat(201), "B"] })
);
harusDitolak("penjelasan >1000 karakter", () =>
  parsePayload("quiz-questions", { ...soal, penjelasan: "x".repeat(1001) })
);
harusDitolak("opsi sama persis", () =>
  parsePayload("quiz-questions", { ...soal, opsi: ["Sama", "sama"] })
);
harusDitolak("jawaban benar di luar opsi", () =>
  parsePayload("quiz-questions", { ...soal, jawabanBenar: 5 })
);

console.log(`\nHasil: ${lolos} lolos, ${gagal} gagal`);
if (gagal > 0) process.exit(1);
