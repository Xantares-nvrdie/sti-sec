"use client";

import { useCallback, useEffect, useState } from "react";
import {
  decryptAes256Gcm,
  encryptAes256Gcm,
  tamperOneBase64Char,
} from "@/lib/crypto/aes";
import {
  DEFAULT_JWT_SECRET,
  signJwt,
  tamperJwtPayload,
  verifyJwt,
} from "@/lib/crypto/jwt";
import {
  clearAllSimulationStorage,
  INITIAL_TEST_CASES,
  readOriginalJwt,
  readStoredJwt,
  readTestCaseLog,
  readVaultEntries,
  STORAGE_KEYS,
  writeOriginalJwt,
  writeStoredJwt,
  writeTestCaseLog,
  writeVaultEntries,
} from "@/lib/storage";
import type {
  JwtVerificationResult,
  TestCaseId,
  TestCaseRecord,
  UserRole,
  VaultEntry,
} from "@/lib/types";
import { ArchitectureAnalysis } from "./ArchitectureAnalysis";
import { AuthModule } from "./AuthModule";
import { InspectorModule } from "./InspectorModule";
import { TestMatrixModule } from "./TestMatrixModule";
import { TopNav } from "./TopNav";
import { VaultModule } from "./VaultModule";

const INITIAL_VERIFICATION: JwtVerificationResult = {
  status: "missing",
  decoded: null,
  expectedSignature: null,
  message: "Belum ada token JWT aktif di localStorage.",
  secondsRemaining: null,
};

function currentTimeStamp(): string {
  return new Date().toLocaleTimeString("id-ID", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}

export function SecurityWorkbench() {
  const [mounted, setMounted] = useState(false);
  const [webCryptoReady, setWebCryptoReady] = useState(false);
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const [activeSection, setActiveSection] = useState("modul-auth");

  const [secret, setSecret] = useState(DEFAULT_JWT_SECRET);
  const [token, setToken] = useState<string | null>(null);
  const [originalToken, setOriginalToken] = useState<string | null>(null);
  const [verification, setVerification] =
    useState<JwtVerificationResult>(INITIAL_VERIFICATION);
  const [isAuthBusy, setIsAuthBusy] = useState(false);

  const [vaultEntries, setVaultEntries] = useState<VaultEntry[]>([]);
  const [testCases, setTestCases] =
    useState<TestCaseRecord[]>(INITIAL_TEST_CASES);
  const [isRunningSuite, setIsRunningSuite] = useState(false);
  const [liveMessage, setLiveMessage] = useState<string>("");

  const notify = useCallback((message: string) => {
    setLiveMessage("");
    window.requestAnimationFrame(() => {
      setLiveMessage(message);
    });
  }, []);

  const recordTestResult = useCallback(
    (id: TestCaseId, status: "pass" | "fail", evidence: string) => {
      setTestCases((prev) => {
        const next = prev.map((tc) =>
          tc.id === id
            ? { ...tc, status, evidence, verifiedAt: currentTimeStamp() }
            : tc
        );
        writeTestCaseLog(next);
        return next;
      });
    },
    []
  );

  const runVerification = useCallback(
    async (currentToken: string | null, currentSecret: string) => {
      if (typeof window === "undefined" || !window.crypto?.subtle) {
        return INITIAL_VERIFICATION;
      }
      const res = await verifyJwt(currentToken, currentSecret);
      setVerification(res);
      return res;
    },
    []
  );

  useEffect(() => {
    const savedTheme = window.localStorage.getItem(STORAGE_KEYS.THEME);
    const resolvedTheme = savedTheme === "dark" ? "dark" : "light";
    setTheme(resolvedTheme);
    document.documentElement.dataset.theme = resolvedTheme;

    setWebCryptoReady(Boolean(window.crypto && window.crypto.subtle));
    const storedJwt = readStoredJwt();
    const storedOriginal = readOriginalJwt();
    setToken(storedJwt);
    setOriginalToken(storedOriginal);
    setVaultEntries(readVaultEntries());
    setTestCases(readTestCaseLog());
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!mounted) return;
    void runVerification(token, secret);
  }, [mounted, token, secret, runVerification]);

  useEffect(() => {
    if (!mounted || !token) return;
    const interval = window.setInterval(() => {
      void runVerification(token, secret);
    }, 1000);
    return () => window.clearInterval(interval);
  }, [mounted, token, secret, runVerification]);

  useEffect(() => {
    const sectionIds = [
      "modul-auth",
      "modul-inspector",
      "modul-vault",
      "modul-testing",
      "modul-analisis",
    ];
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.find((entry) => entry.isIntersecting);
        if (visible?.target.id) {
          setActiveSection(visible.target.id);
        }
      },
      { rootMargin: "-25% 0px -60% 0px" }
    );

    for (const id of sectionIds) {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    }
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!liveMessage) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setLiveMessage("");
    };
    const timer = window.setTimeout(() => setLiveMessage(""), 4500);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [liveMessage]);

  const handleToggleTheme = () => {
    const next = theme === "light" ? "dark" : "light";
    setTheme(next);
    document.documentElement.dataset.theme = next;
    window.localStorage.setItem(STORAGE_KEYS.THEME, next);
    notify(
      next === "dark"
        ? "Tema gelap lembut diaktifkan."
        : "Tema terang lembut diaktifkan."
    );
  };

  const handleLogin = async ({
    username,
    role,
    ttlSeconds,
  }: {
    username: string;
    role: UserRole;
    ttlSeconds: number;
  }) => {
    setIsAuthBusy(true);
    try {
      const now = Math.floor(Date.now() / 1000);
      const signed = await signJwt(
        {
          sub: `usr-${username.toLowerCase().replace(/[^a-z0-9]/g, "") || "sti"}`,
          username,
          role,
          iat: now,
          exp: now + ttlSeconds,
        },
        secret
      );
      writeStoredJwt(signed);
      writeOriginalJwt(signed);
      setToken(signed);
      setOriginalToken(signed);

      const res = await runVerification(signed, secret);
      if (res.status === "valid" && signed.split(".").length === 3) {
        recordTestResult(
          "TC-01",
          "pass",
          `JWT HS256 (3 segmen, ${signed.length} karakter) tersimpan di localStorage["${STORAGE_KEYS.JWT}"] untuk "${username}" (role: ${role}) dan Brankas terbuka.`
        );
      }
      notify(`Token JWT HS256 berhasil diterbitkan untuk ${username}.`);
    } finally {
      setIsAuthBusy(false);
    }
  };

  const handleExpireNow = async () => {
    setIsAuthBusy(true);
    try {
      const existingPayload = verification.decoded?.payload;
      const now = Math.floor(Date.now() / 1000);
      const expiredToken = await signJwt(
        {
          sub: existingPayload?.sub ?? "usr-mahasiswa",
          username: existingPayload?.username ?? "mahasiswa_sti",
          role: existingPayload?.role ?? "user",
          iat: now - 120,
          exp: now - 10,
        },
        secret
      );
      writeStoredJwt(expiredToken);
      setToken(expiredToken);

      const res = await runVerification(expiredToken, secret);
      if (res.status === "expired") {
        recordTestResult(
          "TC-03",
          "pass",
          `Token dengan exp terlampaui ditolak sistem (${res.message}) dan akses Brankas otomatis dikunci.`
        );
      }
      notify("Simulasi TC-03: token kedaluwarsa diterapkan dan Brankas dikunci.");
    } finally {
      setIsAuthBusy(false);
    }
  };

  const handleLogout = () => {
    writeStoredJwt(null);
    writeOriginalJwt(null);
    setToken(null);
    setOriginalToken(null);
    setVerification(INITIAL_VERIFICATION);
    notify("Sesi ditutup dan token dihapus dari localStorage.");
  };

  const handleApplyTamperedToken = async (
    mutatedToken: string,
    description: string
  ) => {
    writeStoredJwt(mutatedToken);
    setToken(mutatedToken);
    const res = await runVerification(mutatedToken, secret);
    if (res.status === "invalid_signature") {
      recordTestResult(
        "TC-02",
        "pass",
        `${description} Verifikasi menolak token dengan status Invalid Signature dan Brankas terkunci.`
      );
      notify("Uji TC-02 lulus: manipulasi payload terdeteksi sebagai Invalid Signature.");
    } else {
      notify(res.message);
    }
  };

  const handleRestoreOriginalToken = async () => {
    if (!originalToken) return;
    writeStoredJwt(originalToken);
    setToken(originalToken);
    await runVerification(originalToken, secret);
    notify("Token JWT asli sebelum manipulasi berhasil dipulihkan.");
  };

  const handleAddVaultEntry = (entry: VaultEntry) => {
    setVaultEntries((prev) => {
      const next = [entry, ...prev];
      writeVaultEntries(next);
      return next;
    });
  };

  const handleUpdateVaultEntry = (updated: VaultEntry) => {
    setVaultEntries((prev) => {
      const next = prev.map((item) => (item.id === updated.id ? updated : item));
      writeVaultEntries(next);
      return next;
    });
  };

  const handleDeleteVaultEntry = (id: string) => {
    setVaultEntries((prev) => {
      const next = prev.filter((item) => item.id !== id);
      writeVaultEntries(next);
      return next;
    });
    notify("Catatan terenkripsi dihapus dari localStorage.");
  };

  const handleRunAllTests = async () => {
    setIsRunningSuite(true);
    try {
      const now = Math.floor(Date.now() / 1000);
      const validJwt = await signJwt(
        {
          sub: "usr-mahasiswasti",
          username: "mahasiswa_sti",
          role: "user",
          iat: now,
          exp: now + 300,
        },
        secret
      );
      const tc1Check = await verifyJwt(validJwt, secret, now);
      recordTestResult(
        "TC-01",
        tc1Check.status === "valid" && validJwt.split(".").length === 3
          ? "pass"
          : "fail",
        `JWT 3 segmen (${validJwt.length} kar) valid dengan HS256 dan disimpan ke localStorage["${STORAGE_KEYS.JWT}"].`
      );

      const tamperedJwt = tamperJwtPayload(validJwt, {
        sub: "usr-mahasiswasti",
        username: "mahasiswa_sti",
        role: "admin",
        iat: now,
        exp: now + 300,
      });
      const tc2Check = await verifyJwt(tamperedJwt, secret, now);
      recordTestResult(
        "TC-02",
        tc2Check.status === "invalid_signature" ? "pass" : "fail",
        `Role diubah user -> admin tanpa tanda tangan ulang: status "${tc2Check.status}" (${tc2Check.message}).`
      );

      const expiredJwt = await signJwt(
        {
          sub: "usr-mahasiswasti",
          username: "mahasiswa_sti",
          role: "user",
          iat: now - 120,
          exp: now - 15,
        },
        secret
      );
      const tc3Check = await verifyJwt(expiredJwt, secret, now);
      recordTestResult(
        "TC-03",
        tc3Check.status === "expired" ? "pass" : "fail",
        `Token dengan exp=-15 detik ditolak: status "${tc3Check.status}" (${tc3Check.message}).`
      );

      const testKey = "kunci-verifikasi-otomatis-sti";
      const samplePlaintext = "Data uji integritas AES-256-GCM";
      const enc1 = await encryptAes256Gcm(samplePlaintext, testKey);
      const enc2 = await encryptAes256Gcm(samplePlaintext, testKey);
      const tc4Passed =
        enc1.ivBase64 !== enc2.ivBase64 &&
        enc1.ciphertextBase64 !== enc2.ciphertextBase64;
      recordTestResult(
        "TC-04",
        tc4Passed ? "pass" : "fail",
        `2 enkripsi plaintext identik menghasilkan IV berbeda (${enc1.ivHex.slice(0, 8)}... vs ${enc2.ivHex.slice(0, 8)}...) dan ciphertext berbeda.`
      );

      const mutated = tamperOneBase64Char(enc1.ciphertextBase64);
      let tc5Passed = false;
      let tc5ErrorLabel = "";
      try {
        await decryptAes256Gcm(enc1.ivBase64, mutated.mutatedBase64, testKey);
      } catch (err) {
        tc5ErrorLabel =
          err instanceof DOMException || err instanceof Error
            ? err.name
            : "OperationError";
        tc5Passed = tc5ErrorLabel === "OperationError";
      }
      recordTestResult(
        "TC-05",
        tc5Passed ? "pass" : "fail",
        `1 karakter ciphertext diubah pada indeks ${mutated.info.index} ('${mutated.info.beforeChar}' -> '${mutated.info.afterChar}'): Web Crypto melempar ${tc5ErrorLabel} (GCM Auth Tag gagal).`
      );

      writeStoredJwt(validJwt);
      writeOriginalJwt(validJwt);
      setToken(validJwt);
      setOriginalToken(validJwt);
      await runVerification(validJwt, secret);
      notify(
        "Seluruh 5 skenario uji (TC-01 s.d. TC-05) selesai dijalankan langsung via Web Crypto API."
      );
    } finally {
      setIsRunningSuite(false);
    }
  };

  const handleResetAll = () => {
    clearAllSimulationStorage();
    setToken(null);
    setOriginalToken(null);
    setVerification(INITIAL_VERIFICATION);
    setVaultEntries([]);
    setTestCases(INITIAL_TEST_CASES);
    notify("Seluruh data simulasi di localStorage telah dikosongkan.");
  };

  const passedTestsCount = testCases.filter((tc) => tc.status === "pass").length;

  return (
    <div id="top" className="min-h-dvh">
      <TopNav
        verification={verification}
        theme={theme}
        onToggleTheme={handleToggleTheme}
        activeSection={activeSection}
      />

      <div
        role="status"
        aria-live="polite"
        aria-atomic="true"
        className="sr-only"
      >
        {liveMessage}
      </div>

      {liveMessage && (
        <div
          className="fixed right-4 bottom-20 z-50 max-w-sm rounded-xl border px-4 py-3 text-sm font-medium shadow-md lg:bottom-6"
          style={{
            backgroundColor: "var(--bg-surface)",
            color: "var(--ink-primary)",
            borderColor: "var(--accent)",
          }}
        >
          <div className="flex items-start justify-between gap-3">
            <span>{liveMessage}</span>
            <button
              type="button"
              onClick={() => setLiveMessage("")}
              aria-label="Tutup pemberitahuan"
              className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded text-xs font-bold"
              style={{ color: "var(--ink-muted)" }}
            >
              x
            </button>
          </div>
        </div>
      )}

      <main
        id="main-content"
        tabIndex={-1}
        className="mx-auto max-w-6xl space-y-16 px-4 pt-8 pb-28 sm:px-6 sm:pt-12 lg:space-y-20 lg:px-8 lg:pb-12"
      >
        <section
          aria-labelledby="masthead-title"
          className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12 lg:gap-10"
        >
          <div className="space-y-5 lg:col-span-7">
            <h1
              id="masthead-title"
              className="text-3xl font-semibold leading-tight sm:text-4xl lg:text-[2.75rem]"
              style={{ color: "var(--ink-primary)" }}
            >
              Simulasi Autentikasi JWT dan Enkripsi AES-256-GCM di Browser
            </h1>

            <p
              className="max-w-xl text-base leading-relaxed"
              style={{ color: "var(--ink-muted)" }}
            >
              Prototipe web statis Next.js untuk menguji tanda tangan
              HMAC-SHA256 (RFC 7519), manipulasi payload, masa berlaku token,
              serta enkripsi simetris AES-256-GCM (FIPS 197) secara langsung
              melalui{" "}
              <code className="font-mono text-sm">window.crypto.subtle</code>.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <a href="#modul-auth" className="btn-primary no-underline">
                Mulai Login Simulasi
              </a>
              <a href="#modul-testing" className="btn-secondary no-underline">
                Buka Matriks Uji TC-01 s.d. TC-05
              </a>
            </div>
          </div>

          <aside
            aria-label="Status kriptografi lokal saat ini"
            className="workbench-surface p-5 sm:p-6 lg:col-span-5"
          >
            <h2
              className="font-sans text-xs font-semibold tracking-wider uppercase"
              style={{ color: "var(--ink-muted)" }}
            >
              Status Lingkungan Browser Saat Ini
            </h2>

            <dl className="mt-4 text-sm">
              <div
                className="flex items-center justify-between gap-3 border-b py-2.5"
                style={{ borderColor: "var(--border-subtle)" }}
              >
                <dt style={{ color: "var(--ink-muted)" }}>Web Crypto API</dt>
                <dd className="font-mono text-xs font-semibold">
                  {!mounted
                    ? "Memeriksa..."
                    : webCryptoReady
                      ? "Tersedia (crypto.subtle)"
                      : "Tidak didukung"}
                </dd>
              </div>

              <div
                className="flex items-center justify-between gap-3 border-b py-2.5"
                style={{ borderColor: "var(--border-subtle)" }}
              >
                <dt style={{ color: "var(--ink-muted)" }}>Status Sesi JWT</dt>
                <dd className="font-mono text-xs font-semibold">
                  {verification.status === "valid"
                    ? `Valid (${verification.decoded?.payload?.role})`
                    : verification.status === "invalid_signature"
                      ? "Invalid Signature"
                      : verification.status === "expired"
                        ? "Token Expired"
                        : "Belum Login"}
                </dd>
              </div>

              <div
                className="flex items-center justify-between gap-3 border-b py-2.5"
                style={{ borderColor: "var(--border-subtle)" }}
              >
                <dt style={{ color: "var(--ink-muted)" }}>
                  Catatan di Brankas
                </dt>
                <dd className="font-mono text-xs font-semibold">
                  {vaultEntries.length} entri AES-256-GCM
                </dd>
              </div>

              <div className="flex items-center justify-between gap-3 pt-2.5">
                <dt style={{ color: "var(--ink-muted)" }}>
                  Skenario Uji Terverifikasi
                </dt>
                <dd
                  className="font-mono text-xs font-semibold"
                  style={{ color: "var(--accent)" }}
                >
                  {passedTestsCount} / {testCases.length} Lulus
                </dd>
              </div>
            </dl>
          </aside>
        </section>

        <AuthModule
          token={token}
          secret={secret}
          onSecretChange={setSecret}
          verification={verification}
          isBusy={isAuthBusy}
          onLogin={handleLogin}
          onExpireNow={handleExpireNow}
          onLogout={handleLogout}
          onCopySuccess={notify}
        />

        <InspectorModule
          token={token}
          originalToken={originalToken}
          verification={verification}
          onApplyTamperedToken={handleApplyTamperedToken}
          onRestoreOriginalToken={handleRestoreOriginalToken}
        />

        <VaultModule
          verification={verification}
          entries={vaultEntries}
          onAddEntry={handleAddVaultEntry}
          onUpdateEntry={handleUpdateVaultEntry}
          onDeleteEntry={handleDeleteVaultEntry}
          onRecordTc04={(evidence) => recordTestResult("TC-04", "pass", evidence)}
          onRecordTc05={(evidence) => recordTestResult("TC-05", "pass", evidence)}
          onNotify={notify}
        />

        <TestMatrixModule
          testCases={testCases}
          token={token}
          vaultEntries={vaultEntries}
          isRunningSuite={isRunningSuite}
          onRunAllTests={handleRunAllTests}
          onResetAll={handleResetAll}
          onNotify={notify}
        />

        <ArchitectureAnalysis />
      </main>
    </div>
  );
}
