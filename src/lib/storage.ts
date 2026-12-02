import type { TestCaseId, TestCaseRecord, VaultEntry } from "./types";

export const STORAGE_KEYS = {
  JWT: "sti_secure_jwt",
  JWT_ORIGINAL: "sti_secure_jwt_original",
  VAULT: "sti_secure_vault",
  TEST_LOG: "sti_secure_tc_log",
  THEME: "sti_secure_theme",
} as const;

export const INITIAL_TEST_CASES: TestCaseRecord[] = [
  {
    id: "TC-01",
    module: "Autentikasi (JWT)",
    scenario:
      "Login dengan kredensial valid, lalu periksa localStorage melalui DevTools.",
    expected:
      "Token JWT tersimpan dengan 3 segmen (Header.Payload.Signature) dan modul Brankas dapat diakses.",
    status: "pending",
    evidence: "Belum dijalankan.",
    verifiedAt: null,
  },
  {
    id: "TC-02",
    module: "Integritas JWT",
    scenario:
      'Ubah isi payload JWT (misal role: "user" menjadi "admin") tanpa mengubah signature.',
    expected:
      "Verifikasi menolak token dan memunculkan status Invalid Signature serta akses Brankas ditolak.",
    status: "pending",
    evidence: "Belum dijalankan.",
    verifiedAt: null,
  },
  {
    id: "TC-03",
    module: "Masa Berlaku JWT",
    scenario: "Akses modul Brankas memakai token JWT yang nilai exp-nya sudah lewat.",
    expected: "Sistem menolak sesi dan meminta login ulang (Token Expired).",
    status: "pending",
    evidence: "Belum dijalankan.",
    verifiedAt: null,
  },
  {
    id: "TC-04",
    module: "Enkripsi (AES-256-GCM)",
    scenario:
      "Enkripsi plaintext yang sama persis sebanyak dua kali berturut-turut dengan kunci yang sama.",
    expected:
      "Menghasilkan dua ciphertext berbeda karena tiap operasi memakai IV acak 12-byte yang unik.",
    status: "pending",
    evidence: "Belum dijalankan.",
    verifiedAt: null,
  },
  {
    id: "TC-05",
    module: "Integritas Ciphertext",
    scenario:
      "Ubah 1 karakter pada ciphertext di localStorage, lalu coba dekripsi kembali.",
    expected:
      "Dekripsi gagal (OperationError) karena GCM Authentication Tag mendeteksi perubahan data.",
    status: "pending",
    evidence: "Belum dijalankan.",
    verifiedAt: null,
  },
];

function isBrowser(): boolean {
  return typeof window !== "undefined";
}

export function readStoredJwt(): string | null {
  if (!isBrowser()) return null;
  return window.localStorage.getItem(STORAGE_KEYS.JWT);
}

export function writeStoredJwt(token: string | null): void {
  if (!isBrowser()) return;
  if (token === null) {
    window.localStorage.removeItem(STORAGE_KEYS.JWT);
  } else {
    window.localStorage.setItem(STORAGE_KEYS.JWT, token);
  }
}

export function readOriginalJwt(): string | null {
  if (!isBrowser()) return null;
  return window.localStorage.getItem(STORAGE_KEYS.JWT_ORIGINAL);
}

export function writeOriginalJwt(token: string | null): void {
  if (!isBrowser()) return;
  if (token === null) {
    window.localStorage.removeItem(STORAGE_KEYS.JWT_ORIGINAL);
  } else {
    window.localStorage.setItem(STORAGE_KEYS.JWT_ORIGINAL, token);
  }
}

export function readVaultEntries(): VaultEntry[] {
  if (!isBrowser()) return [];
  const raw = window.localStorage.getItem(STORAGE_KEYS.VAULT);
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? (parsed as VaultEntry[]) : [];
  } catch {
    return [];
  }
}

export function writeVaultEntries(entries: VaultEntry[]): void {
  if (!isBrowser()) return;
  window.localStorage.setItem(STORAGE_KEYS.VAULT, JSON.stringify(entries));
}

export function readTestCaseLog(): TestCaseRecord[] {
  if (!isBrowser()) return INITIAL_TEST_CASES;
  const raw = window.localStorage.getItem(STORAGE_KEYS.TEST_LOG);
  if (!raw) return INITIAL_TEST_CASES;
  try {
    const saved = JSON.parse(raw) as Record<
      TestCaseId,
      Pick<TestCaseRecord, "status" | "evidence" | "verifiedAt">
    >;
    return INITIAL_TEST_CASES.map((base) => {
      const hit = saved[base.id];
      return hit ? { ...base, ...hit } : base;
    });
  } catch {
    return INITIAL_TEST_CASES;
  }
}

export function writeTestCaseLog(records: TestCaseRecord[]): void {
  if (!isBrowser()) return;
  const map: Record<string, Pick<TestCaseRecord, "status" | "evidence" | "verifiedAt">> =
    {};
  for (const r of records) {
    map[r.id] = { status: r.status, evidence: r.evidence, verifiedAt: r.verifiedAt };
  }
  window.localStorage.setItem(STORAGE_KEYS.TEST_LOG, JSON.stringify(map));
}

export function clearAllSimulationStorage(): void {
  if (!isBrowser()) return;
  window.localStorage.removeItem(STORAGE_KEYS.JWT);
  window.localStorage.removeItem(STORAGE_KEYS.JWT_ORIGINAL);
  window.localStorage.removeItem(STORAGE_KEYS.VAULT);
  window.localStorage.removeItem(STORAGE_KEYS.TEST_LOG);
}
