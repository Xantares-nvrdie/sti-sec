"use client";

import { useState, type FormEvent } from "react";
import {
  decryptAes256Gcm,
  encryptAes256Gcm,
  generateRandomKey256Hex,
  tamperOneBase64Char,
  type AesEncryptOutput,
} from "@/lib/crypto/aes";
import { STORAGE_KEYS } from "@/lib/storage";
import type { JwtVerificationResult, VaultEntry } from "@/lib/types";
import {
  CheckMarkIcon,
  ClockAlertIcon,
  CopyIcon,
  EyeIcon,
  EyeOffIcon,
  KeyIcon,
  LockClosedIcon,
  LockOpenIcon,
  RefreshIcon,
  SealBrokenIcon,
  TrashIcon,
} from "./Icons";

interface VaultModuleProps {
  verification: JwtVerificationResult;
  entries: VaultEntry[];
  onAddEntry: (entry: VaultEntry) => void;
  onUpdateEntry: (entry: VaultEntry) => void;
  onDeleteEntry: (id: string) => void;
  onRecordTc04: (evidence: string) => void;
  onRecordTc05: (evidence: string) => void;
  onNotify: (message: string) => void;
}

interface DualEncryptionCompare {
  plaintext: string;
  first: AesEncryptOutput;
  second: AesEncryptOutput;
}

interface DecryptFeedback {
  status: "idle" | "loading" | "success" | "error";
  plaintext?: string;
  errorName?: string;
  errorMessage?: string;
}

export function VaultModule({
  verification,
  entries,
  onAddEntry,
  onUpdateEntry,
  onDeleteEntry,
  onRecordTc04,
  onRecordTc05,
  onNotify,
}: VaultModuleProps) {
  const [label, setLabel] = useState("");
  const [plaintext, setPlaintext] = useState("");
  const [encryptionKey, setEncryptionKey] = useState("kunci-lab-sti-2026");
  const [showKey, setShowKey] = useState(false);
  const [encodingView, setEncodingView] = useState<"base64" | "hex">("base64");
  const [isEncrypting, setIsEncrypting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [dualCompare, setDualCompare] = useState<DualEncryptionCompare | null>(
    null
  );

  const [decryptKeys, setDecryptKeys] = useState<Record<string, string>>({});
  const [decryptStates, setDecryptStates] = useState<
    Record<string, DecryptFeedback>
  >({});
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const isUnlocked = verification.status === "valid";

  const handleGenerateKey = () => {
    const hexKey = generateRandomKey256Hex();
    setEncryptionKey(hexKey);
    setShowKey(true);
    onNotify("Kunci acak 256-bit (64 karakter hex) berhasil dibuat.");
  };

  const handleEncryptSave = async (e: FormEvent) => {
    e.preventDefault();
    if (!isUnlocked) return;
    if (!plaintext.trim()) {
      setFormError("Masukkan teks sensitif (plaintext) sebelum mengenkripsi.");
      return;
    }
    if (!encryptionKey.trim()) {
      setFormError("Kunci enkripsi wajib diisi.");
      return;
    }

    setFormError(null);
    setIsEncrypting(true);
    try {
      const output = await encryptAes256Gcm(plaintext, encryptionKey);
      const id = `vault-${Date.now().toString(36)}`;
      const newEntry: VaultEntry = {
        id,
        label: label.trim() || `Catatan #${entries.length + 1}`,
        ivBase64: output.ivBase64,
        ivHex: output.ivHex,
        ciphertextBase64: output.ciphertextBase64,
        ciphertextHex: output.ciphertextHex,
        originalCiphertextBase64: output.ciphertextBase64,
        originalCiphertextHex: output.ciphertextHex,
        tampered: null,
        keyMode: output.keyMode,
        createdAt: new Date().toLocaleTimeString("id-ID", {
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
        }),
      };

      onAddEntry(newEntry);
      setDecryptKeys((prev) => ({ ...prev, [id]: encryptionKey }));
      setLabel("");
      setPlaintext("");
      onNotify(
        `Data terenkripsi AES-256-GCM disimpan ke localStorage (IV 12 byte, tag 128 bit).`
      );
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : "Proses enkripsi AES-256-GCM gagal."
      );
    } finally {
      setIsEncrypting(false);
    }
  };

  const handleDualEncryptTest = async () => {
    if (!isUnlocked) return;
    const sampleText =
      plaintext.trim() || "Dokumen rahasia praktikum STI AES-256-GCM";
    if (!encryptionKey.trim()) {
      setFormError("Kunci enkripsi wajib diisi untuk uji enkripsi ganda.");
      return;
    }

    setFormError(null);
    setIsEncrypting(true);
    try {
      const first = await encryptAes256Gcm(sampleText, encryptionKey);
      const second = await encryptAes256Gcm(sampleText, encryptionKey);
      setDualCompare({ plaintext: sampleText, first, second });

      const ivDiffers = first.ivBase64 !== second.ivBase64;
      const ctDiffers = first.ciphertextBase64 !== second.ciphertextBase64;
      if (ivDiffers && ctDiffers) {
        onRecordTc04(
          `Plaintext identik menghasilkan 2 ciphertext berbeda (IV #1: ${first.ivHex.slice(0, 10)}..., IV #2: ${second.ivHex.slice(0, 10)}...).`
        );
        onNotify(
          "Uji TC-04 lulus: plaintext identik menghasilkan dua IV dan ciphertext berbeda."
        );
      }
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : "Gagal menjalankan uji enkripsi ganda."
      );
    } finally {
      setIsEncrypting(false);
    }
  };

  const handleDecryptEntry = async (entry: VaultEntry) => {
    const keyToUse = decryptKeys[entry.id] ?? encryptionKey;
    if (!keyToUse.trim()) {
      setDecryptStates((prev) => ({
        ...prev,
        [entry.id]: {
          status: "error",
          errorName: "ValidationError",
          errorMessage: "Masukkan kunci dekripsi terlebih dahulu.",
        },
      }));
      return;
    }

    setDecryptStates((prev) => ({
      ...prev,
      [entry.id]: { status: "loading" },
    }));

    try {
      const result = await decryptAes256Gcm(
        entry.ivBase64,
        entry.ciphertextBase64,
        keyToUse
      );
      setDecryptStates((prev) => ({
        ...prev,
        [entry.id]: { status: "success", plaintext: result },
      }));
      onNotify(`Dekripsi berhasil untuk "${entry.label}".`);
    } catch (err) {
      const errName =
        err instanceof DOMException || err instanceof Error
          ? err.name
          : "OperationError";
      const detail = entry.tampered
        ? `${errName}: GCM Authentication Tag menolak ciphertext yang diubah pada indeks ${entry.tampered.index} ('${entry.tampered.beforeChar}' -> '${entry.tampered.afterChar}').`
        : `${errName}: Kunci dekripsi tidak cocok atau integritas ciphertext rusak.`;

      setDecryptStates((prev) => ({
        ...prev,
        [entry.id]: {
          status: "error",
          errorName: errName,
          errorMessage: detail,
        },
      }));

      if (entry.tampered) {
        onRecordTc05(detail);
        onNotify(
          `Uji TC-05 lulus: Web Crypto menolak dekripsi dengan ${errName}.`
        );
      }
    }
  };

  const handleTamperCiphertext = (entry: VaultEntry) => {
    const mutated = tamperOneBase64Char(entry.originalCiphertextBase64);
    const updated: VaultEntry = {
      ...entry,
      ciphertextBase64: mutated.mutatedBase64,
      ciphertextHex: mutated.mutatedHex,
      tampered: mutated.info,
    };
    onUpdateEntry(updated);
    setDecryptStates((prev) => ({
      ...prev,
      [entry.id]: { status: "idle" },
    }));
    onNotify(
      `1 karakter ciphertext "${entry.label}" diubah di localStorage. Klik Dekripsi untuk menguji TC-05.`
    );
  };

  const handleRestoreCiphertext = (entry: VaultEntry) => {
    const updated: VaultEntry = {
      ...entry,
      ciphertextBase64: entry.originalCiphertextBase64,
      ciphertextHex: entry.originalCiphertextHex,
      tampered: null,
    };
    onUpdateEntry(updated);
    setDecryptStates((prev) => ({
      ...prev,
      [entry.id]: { status: "idle" },
    }));
    onNotify(`Ciphertext asli "${entry.label}" dipulihkan.`);
  };

  const handleCopyCiphertext = async (entry: VaultEntry) => {
    const payload = JSON.stringify(
      {
        id: entry.id,
        label: entry.label,
        iv: encodingView === "base64" ? entry.ivBase64 : entry.ivHex,
        ciphertext:
          encodingView === "base64" ? entry.ciphertextBase64 : entry.ciphertextHex,
      },
      null,
      2
    );
    await navigator.clipboard.writeText(payload);
    setCopiedId(entry.id);
    onNotify(`Payload terenkripsi "${entry.label}" disalin.`);
    window.setTimeout(() => setCopiedId(null), 1800);
  };

  const renderHighlightedCiphertext = (entry: VaultEntry) => {
    const text =
      encodingView === "base64" ? entry.ciphertextBase64 : entry.ciphertextHex;
    if (!entry.tampered || encodingView !== "base64") {
      return text;
    }
    const { index } = entry.tampered;
    return (
      <>
        <span>{text.slice(0, index)}</span>
        <mark
          className="rounded px-0.5 font-bold"
          style={{
            backgroundColor: "var(--error-bg)",
            color: "var(--error-ink)",
            outline: "1px solid var(--error-border)",
          }}
        >
          {text[index]}
        </mark>
        <span>{text.slice(index + 1)}</span>
      </>
    );
  };

  return (
    <section
      id="modul-vault"
      aria-labelledby="heading-vault"
      className="scroll-mt-24 space-y-6"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p
            className="text-xs font-semibold tracking-wider uppercase"
            style={{ color: "var(--accent)" }}
          >
            Modul 03
          </p>
          <h2
            id="heading-vault"
            className="mt-1 text-2xl font-semibold sm:text-3xl"
            style={{ color: "var(--ink-primary)" }}
          >
            Brankas Data Terenkripsi (AES-256-GCM)
          </h2>
        </div>

        <div
          className="inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-xs font-semibold seal-transition"
          style={{
            backgroundColor: isUnlocked ? "var(--valid-bg)" : "var(--error-bg)",
            color: isUnlocked ? "var(--valid-ink)" : "var(--error-ink)",
            borderColor: isUnlocked ? "var(--valid-border)" : "var(--error-border)",
          }}
        >
          {isUnlocked ? (
            <LockOpenIcon width={16} height={16} />
          ) : (
            <LockClosedIcon width={16} height={16} />
          )}
          <span>
            {isUnlocked
              ? `Terbuka untuk ${verification.decoded?.payload?.username ?? "pengguna"}`
              : "Terkunci oleh Gerbang JWT"}
          </span>
        </div>
      </div>

      {!isUnlocked ? (
        <div
          role="alert"
          className="workbench-surface-elevated border-2 p-6 sm:p-8"
          style={{
            borderColor:
              verification.status === "expired"
                ? "var(--warn-border)"
                : "var(--error-border)",
          }}
        >
          <div className="flex flex-col justify-between gap-5 md:flex-row md:items-center">
            <div className="flex items-start gap-3.5">
              <span
                className="mt-0.5 flex h-11 w-11 shrink-0 items-center justify-center rounded-lg"
                style={{
                  backgroundColor:
                    verification.status === "expired"
                      ? "var(--warn-bg)"
                      : "var(--error-bg)",
                  color:
                    verification.status === "expired"
                      ? "var(--warn-ink)"
                      : "var(--error-ink)",
                }}
              >
                {verification.status === "expired" ? (
                  <ClockAlertIcon width={22} height={22} />
                ) : (
                  <SealBrokenIcon width={22} height={22} />
                )}
              </span>

              <div className="space-y-1">
                <h3
                  className="text-lg font-semibold"
                  style={{ color: "var(--ink-primary)" }}
                >
                  Akses Brankas Ditolak:{" "}
                  {verification.status === "expired"
                    ? "Token Kedaluwarsa (Token Expired)"
                    : verification.status === "invalid_signature"
                      ? "Tanda Tangan JWT Tidak Valid"
                      : "Autentikasi Diperlukan"}
                </h3>
                <p className="text-sm" style={{ color: "var(--ink-muted)" }}>
                  {verification.message} Modul brankas hanya mengizinkan
                  operasi enkripsi dan dekripsi jika token HS256 valid dan
                  belum melewati waktu kedaluwarsa.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-2.5">
              <a href="#modul-auth" className="btn-primary no-underline">
                Login Ulang di Modul 01
              </a>
              {verification.status === "invalid_signature" && (
                <a href="#modul-inspector" className="btn-secondary no-underline">
                  Periksa di Modul 02
                </a>
              )}
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          <div className="workbench-surface-elevated p-5 sm:p-6">
            <form onSubmit={handleEncryptSave} noValidate className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3
                  className="text-base font-semibold"
                  style={{ color: "var(--ink-primary)" }}
                >
                  Enkripsi Catatan Baru dengan IV Acak 12-Byte
                </h3>
                <span className="font-mono text-xs" style={{ color: "var(--ink-muted)" }}>
                  AES-256-GCM · IV 96-bit · Auth Tag 128-bit
                </span>
              </div>

              {formError && (
                <p
                  role="alert"
                  className="rounded-lg border px-3.5 py-2.5 text-sm font-medium"
                  style={{
                    backgroundColor: "var(--error-bg)",
                    color: "var(--error-ink)",
                    borderColor: "var(--error-border)",
                  }}
                >
                  {formError}
                </p>
              )}

              <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
                <div className="space-y-4 lg:col-span-5">
                  <div className="space-y-1.5">
                    <label
                      htmlFor="vault-label"
                      className="block text-sm font-medium"
                      style={{ color: "var(--ink-primary)" }}
                    >
                      Label catatan (opsional)
                    </label>
                    <input
                      id="vault-label"
                      type="text"
                      value={label}
                      onChange={(e) => setLabel(e.target.value)}
                      placeholder="Contoh: Kode pemulihan akun lab"
                      className="field-control w-full px-3 text-sm"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <label
                        htmlFor="vault-key"
                        className="block text-sm font-medium"
                        style={{ color: "var(--ink-primary)" }}
                      >
                        Kunci enkripsi (Passphrase atau 64-hex 256-bit)
                      </label>
                      <button
                        type="button"
                        onClick={handleGenerateKey}
                        className="inline-flex min-h-[32px] items-center gap-1 rounded px-2 text-xs font-semibold"
                        style={{ color: "var(--accent)" }}
                      >
                        <KeyIcon width={14} height={14} />
                        <span>Acak 256-bit</span>
                      </button>
                    </div>
                    <div className="relative flex items-center">
                      <input
                        id="vault-key"
                        type={showKey ? "text" : "password"}
                        value={encryptionKey}
                        onChange={(e) => setEncryptionKey(e.target.value)}
                        placeholder="Masukkan passphrase atau kunci 256-bit"
                        className="field-control w-full pr-12 pl-3 font-mono text-xs"
                      />
                      <button
                        type="button"
                        onClick={() => setShowKey((prev) => !prev)}
                        aria-label={
                          showKey
                            ? "Sembunyikan kunci enkripsi"
                            : "Tampilkan kunci enkripsi"
                        }
                        className="absolute right-1 inline-flex h-10 w-10 items-center justify-center rounded-md"
                        style={{ color: "var(--ink-muted)" }}
                      >
                        {showKey ? <EyeOffIcon /> : <EyeIcon />}
                      </button>
                    </div>
                    <p className="text-xs" style={{ color: "var(--ink-muted)" }}>
                      Passphrase teks dinormalisasi via SHA-256 ke tepat 256-bit;
                      input 64 karakter hex diimpor langsung sebagai kunci mentah.
                    </p>
                  </div>
                </div>

                <div className="flex flex-col space-y-1.5 lg:col-span-7">
                  <label
                    htmlFor="vault-plaintext"
                    className="block text-sm font-medium"
                    style={{ color: "var(--ink-primary)" }}
                  >
                    Teks sensitif (Plaintext)
                  </label>
                  <textarea
                    id="vault-plaintext"
                    rows={5}
                    value={plaintext}
                    onChange={(e) => setPlaintext(e.target.value)}
                    placeholder="Ketik teks sensitif yang ingin diamankan dengan AES-256-GCM..."
                    className="field-control flex-1 p-3 text-sm leading-relaxed"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <button
                  type="submit"
                  disabled={isEncrypting}
                  className="btn-primary"
                >
                  <LockClosedIcon />
                  <span>
                    {isEncrypting
                      ? "Mengenkripsi AES-256-GCM..."
                      : "Enkripsi & Simpan ke Brankas"}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={handleDualEncryptTest}
                  disabled={isEncrypting}
                  className="btn-secondary"
                >
                  <RefreshIcon />
                  <span>Uji Enkripsi Ganda Plaintext Identik (TC-04)</span>
                </button>
              </div>
            </form>

            {dualCompare && (
              <div
                className="mt-6 rounded-xl border p-4 sm:p-5"
                style={{
                  backgroundColor: "var(--valid-bg)",
                  borderColor: "var(--valid-border)",
                }}
              >
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p
                      className="text-sm font-semibold"
                      style={{ color: "var(--valid-ink)" }}
                    >
                      Hasil Uji Enkripsi Ganda (TC-04): Dua Ciphertext Berbeda
                    </p>
                    <p
                      className="text-xs"
                      style={{ color: "var(--valid-ink)" }}
                    >
                      Plaintext identik (&quot;{dualCompare.plaintext}&quot;)
                      dienkripsi dua kali memakai kunci yang sama menghasilkan
                      IV 12-byte unik pada setiap eksekusi.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setDualCompare(null)}
                    className="btn-secondary !min-h-[36px] !px-3 !text-xs"
                  >
                    Tutup perbandingan
                  </button>
                </div>

                <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                  {[
                    { title: "Eksekusi #1", data: dualCompare.first },
                    { title: "Eksekusi #2", data: dualCompare.second },
                  ].map((item) => (
                    <div
                      key={item.title}
                      className="rounded-lg border p-3.5"
                      style={{
                        backgroundColor: "var(--bg-surface)",
                        borderColor: "var(--border-subtle)",
                      }}
                    >
                      <p
                        className="text-xs font-semibold"
                        style={{ color: "var(--ink-primary)" }}
                      >
                        {item.title}
                      </p>
                      <div className="mt-2 space-y-1.5 font-mono text-[11px] break-all">
                        <p style={{ color: "var(--ink-muted)" }}>
                          <strong style={{ color: "var(--ink-primary)" }}>
                            IV (12 byte):{" "}
                          </strong>
                          {encodingView === "base64"
                            ? item.data.ivBase64
                            : item.data.ivHex}
                        </p>
                        <p style={{ color: "var(--ink-muted)" }}>
                          <strong style={{ color: "var(--ink-primary)" }}>
                            Ciphertext:{" "}
                          </strong>
                          {encodingView === "base64"
                            ? item.data.ciphertextBase64
                            : item.data.ciphertextHex}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3
                  className="text-base font-semibold"
                  style={{ color: "var(--ink-primary)" }}
                >
                  Data Terenkripsi di localStorage ({entries.length} entri)
                </h3>
                <p className="text-xs" style={{ color: "var(--ink-muted)" }}>
                  Hanya IV dan Ciphertext (+ 128-bit GCM Auth Tag) yang disimpan
                  pada key <code className="font-mono">{STORAGE_KEYS.VAULT}</code>.
                </p>
              </div>

              <div
                role="group"
                aria-label="Format tampilan biner"
                className="inline-flex rounded-lg border p-1"
                style={{
                  backgroundColor: "var(--bg-recessed)",
                  borderColor: "var(--border-subtle)",
                }}
              >
                {(["base64", "hex"] as const).map((fmt) => (
                  <button
                    key={fmt}
                    type="button"
                    onClick={() => setEncodingView(fmt)}
                    aria-pressed={encodingView === fmt}
                    className="min-h-[36px] rounded-md px-3 text-xs font-semibold uppercase transition-colors"
                    style={{
                      backgroundColor:
                        encodingView === fmt ? "var(--bg-surface)" : "transparent",
                      color:
                        encodingView === fmt
                          ? "var(--ink-primary)"
                          : "var(--ink-muted)",
                    }}
                  >
                    {fmt}
                  </button>
                ))}
              </div>
            </div>

            {entries.length === 0 ? (
              <div className="workbench-surface flex flex-col items-start justify-between gap-3 p-6 sm:flex-row sm:items-center">
                <div>
                  <p
                    className="text-sm font-semibold"
                    style={{ color: "var(--ink-primary)" }}
                  >
                    Brankas masih kosong
                  </p>
                  <p className="mt-1 text-sm" style={{ color: "var(--ink-muted)" }}>
                    Belum ada catatan terenkripsi di{" "}
                    <code className="font-mono text-xs">{STORAGE_KEYS.VAULT}</code>.
                    Isi teks sensitif di atas lalu klik{" "}
                    <strong>Enkripsi &amp; Simpan ke Brankas</strong> untuk
                    mengamati IV, Ciphertext, dan uji tampering TC-05.
                  </p>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                {entries.map((entry) => {
                  const feedback = decryptStates[entry.id] ?? { status: "idle" };
                  const keyVal = decryptKeys[entry.id] ?? encryptionKey;

                  return (
                    <article
                      key={entry.id}
                      className="workbench-surface p-5"
                      style={{
                        borderColor: entry.tampered
                          ? "var(--error-border)"
                          : "var(--border-subtle)",
                      }}
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <h4
                              className="text-base font-semibold"
                              style={{ color: "var(--ink-primary)" }}
                            >
                              {entry.label}
                            </h4>
                            <span
                              className="rounded px-2 py-0.5 font-mono text-[11px]"
                              style={{
                                backgroundColor: "var(--bg-recessed)",
                                color: "var(--ink-muted)",
                              }}
                            >
                              {entry.createdAt}
                            </span>
                            {entry.tampered && (
                              <span
                                className="rounded px-2 py-0.5 text-xs font-semibold"
                                style={{
                                  backgroundColor: "var(--error-bg)",
                                  color: "var(--error-ink)",
                                }}
                              >
                                Dimodifikasi (1 kar di indeks {entry.tampered.index})
                              </span>
                            )}
                          </div>
                          <p className="text-xs" style={{ color: "var(--ink-muted)" }}>
                            Mode kunci:{" "}
                            {entry.keyMode === "raw-hex-256"
                              ? "Raw 256-bit Hex"
                              : "SHA-256 Derived 256-bit"}
                          </p>
                        </div>

                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            onClick={() => handleCopyCiphertext(entry)}
                            className="btn-secondary !min-h-[38px] !px-3 !text-xs"
                          >
                            {copiedId === entry.id ? (
                              <CheckMarkIcon width={14} height={14} />
                            ) : (
                              <CopyIcon width={14} height={14} />
                            )}
                            <span>
                              {copiedId === entry.id ? "Tersalin" : "Salin JSON"}
                            </span>
                          </button>

                          {entry.tampered ? (
                            <button
                              type="button"
                              onClick={() => handleRestoreCiphertext(entry)}
                              className="btn-secondary !min-h-[38px] !px-3 !text-xs"
                            >
                              <RefreshIcon width={14} height={14} />
                              <span>Pulihkan Ciphertext</span>
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => handleTamperCiphertext(entry)}
                              className="btn-danger !min-h-[38px] !px-3 !text-xs"
                            >
                              <SealBrokenIcon width={14} height={14} />
                              <span>Ubah 1 Karakter (TC-05)</span>
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => onDeleteEntry(entry.id)}
                            aria-label={`Hapus catatan ${entry.label}`}
                            className="btn-secondary !min-h-[38px] !px-2.5"
                          >
                            <TrashIcon width={15} height={15} />
                          </button>
                        </div>
                      </div>

                      <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-12">
                        <div className="code-well p-3 md:col-span-4">
                          <p
                            className="text-[11px] font-semibold uppercase"
                            style={{ color: "var(--ink-muted)" }}
                          >
                            IV / Nonce (12 byte · {encodingView})
                          </p>
                          <p
                            className="mt-1 font-mono text-xs break-all"
                            style={{ color: "var(--ink-primary)" }}
                          >
                            {encodingView === "base64" ? entry.ivBase64 : entry.ivHex}
                          </p>
                        </div>

                        <div className="code-well p-3 md:col-span-8">
                          <p
                            className="text-[11px] font-semibold uppercase"
                            style={{ color: "var(--ink-muted)" }}
                          >
                            Ciphertext + GCM Auth Tag ({encodingView})
                          </p>
                          <p
                            className="mt-1 font-mono text-xs break-all"
                            style={{ color: "var(--ink-primary)" }}
                          >
                            {renderHighlightedCiphertext(entry)}
                          </p>
                        </div>
                      </div>

                      <div
                        className="mt-4 flex flex-col gap-3 border-t pt-4 sm:flex-row sm:items-end"
                        style={{ borderColor: "var(--border-subtle)" }}
                      >
                        <div className="flex-1 space-y-1">
                          <label
                            htmlFor={`decrypt-key-${entry.id}`}
                            className="block text-xs font-medium"
                            style={{ color: "var(--ink-muted)" }}
                          >
                            Kunci dekripsi untuk catatan ini
                          </label>
                          <input
                            id={`decrypt-key-${entry.id}`}
                            type="text"
                            value={keyVal}
                            onChange={(e) =>
                              setDecryptKeys((prev) => ({
                                ...prev,
                                [entry.id]: e.target.value,
                              }))
                            }
                            placeholder="Masukkan kunci yang dipakai saat enkripsi"
                            className="field-control w-full px-3 font-mono text-xs"
                          />
                        </div>

                        <button
                          type="button"
                          onClick={() => handleDecryptEntry(entry)}
                          disabled={feedback.status === "loading"}
                          className="btn-primary shrink-0"
                        >
                          <LockOpenIcon width={16} height={16} />
                          <span>
                            {feedback.status === "loading"
                              ? "Mendekripsi..."
                              : "Dekripsi Catatan"}
                          </span>
                        </button>
                      </div>

                      {feedback.status === "success" && (
                        <div
                          role="status"
                          className="mt-3 rounded-lg border p-3.5"
                          style={{
                            backgroundColor: "var(--valid-bg)",
                            color: "var(--valid-ink)",
                            borderColor: "var(--valid-border)",
                          }}
                        >
                          <p className="text-xs font-semibold">
                            Plaintext berhasil didekripsi (GCM Auth Tag Valid):
                          </p>
                          <p className="mt-1 whitespace-pre-wrap text-sm font-medium">
                            {feedback.plaintext}
                          </p>
                        </div>
                      )}

                      {feedback.status === "error" && (
                        <div
                          role="alert"
                          className="mt-3 rounded-lg border p-3.5"
                          style={{
                            backgroundColor: "var(--error-bg)",
                            color: "var(--error-ink)",
                            borderColor: "var(--error-border)",
                          }}
                        >
                          <p className="text-xs font-semibold">
                            Dekripsi Ditolak ({feedback.errorName}):
                          </p>
                          <p className="mt-1 text-sm">{feedback.errorMessage}</p>
                        </div>
                      )}
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
