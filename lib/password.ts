import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";

/**
 * Hashing kata sandi murni node:crypto (scrypt).
 *
 * Format tersimpan: scrypt$16384$8$1$<salt base64>$<hash base64>
 * - N = 16384, r = 8, p = 1
 * - keylen 64 byte, salt acak 16 byte
 */

const SCRYPT_N = 16384;
const SCRYPT_R = 8;
const SCRYPT_P = 1;
const KEY_LENGTH = 64;
const SALT_LENGTH = 16;

/**
 * Hash dummy berformat valid dengan parameter scrypt yang sama seperti
 * hash asli (salt/hash nol). Dipakai saat akun tidak ditemukan agar
 * verifyPassword tetap menjalankan komputasi scrypt penuh, sehingga
 * waktu respons login tidak membocorkan apakah email terdaftar.
 */
export const DUMMY_PASSWORD_HASH = [
  "scrypt",
  String(SCRYPT_N),
  String(SCRYPT_R),
  String(SCRYPT_P),
  Buffer.alloc(SALT_LENGTH).toString("base64"),
  Buffer.alloc(KEY_LENGTH).toString("base64"),
].join("$");

function scryptAsync(
  plain: string,
  salt: Buffer,
  keylen: number,
  options: { N: number; r: number; p: number }
): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    scrypt(plain, salt, keylen, options, (error, derivedKey) => {
      if (error) {
        reject(error);
      } else {
        resolve(derivedKey);
      }
    });
  });
}

export async function hashPassword(plain: string): Promise<string> {
  const salt = randomBytes(SALT_LENGTH);
  const hash = await scryptAsync(plain, salt, KEY_LENGTH, {
    N: SCRYPT_N,
    r: SCRYPT_R,
    p: SCRYPT_P,
  });
  return [
    "scrypt",
    String(SCRYPT_N),
    String(SCRYPT_R),
    String(SCRYPT_P),
    salt.toString("base64"),
    hash.toString("base64"),
  ].join("$");
}

export async function verifyPassword(
  plain: string,
  stored: string
): Promise<boolean> {
  try {
    const parts = stored.split("$");
    if (parts.length !== 6 || parts[0] !== "scrypt") {
      return false;
    }

    const N = Number(parts[1]);
    const r = Number(parts[2]);
    const p = Number(parts[3]);
    // Tolak parameter di luar rentang wajar agar hash rusak/asing
    // tidak memicu komputasi scrypt yang berlebihan.
    if (
      !Number.isInteger(N) ||
      !Number.isInteger(r) ||
      !Number.isInteger(p) ||
      N < 1024 ||
      N > 1048576 ||
      (N & (N - 1)) !== 0 ||
      r < 1 ||
      r > 32 ||
      p < 1 ||
      p > 16
    ) {
      return false;
    }

    const salt = Buffer.from(parts[4], "base64");
    const expected = Buffer.from(parts[5], "base64");
    if (salt.length === 0 || expected.length === 0) {
      return false;
    }

    const actual = await scryptAsync(plain, salt, expected.length, {
      N,
      r,
      p,
    });

    if (actual.length !== expected.length) {
      return false;
    }
    return timingSafeEqual(actual, expected);
  } catch {
    return false;
  }
}
