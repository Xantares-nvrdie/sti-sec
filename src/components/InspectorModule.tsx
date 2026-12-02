"use client";

import { useEffect, useState } from "react";
import { tamperJwtPayload } from "@/lib/crypto/jwt";
import type { JwtVerificationResult } from "@/lib/types";
import {
  ClockAlertIcon,
  RefreshIcon,
  SealBrokenIcon,
  SealValidIcon,
} from "./Icons";

interface InspectorModuleProps {
  token: string | null;
  originalToken: string | null;
  verification: JwtVerificationResult;
  onApplyTamperedToken: (mutatedToken: string, description: string) => Promise<void>;
  onRestoreOriginalToken: () => Promise<void>;
}

export function InspectorModule({
  token,
  originalToken,
  verification,
  onApplyTamperedToken,
  onRestoreOriginalToken,
}: InspectorModuleProps) {
  const [payloadDraft, setPayloadDraft] = useState("");
  const [jsonError, setJsonError] = useState<string | null>(null);

  useEffect(() => {
    if (verification.decoded?.payload) {
      setPayloadDraft(JSON.stringify(verification.decoded.payload, null, 2));
      setJsonError(null);
    } else {
      setPayloadDraft("");
    }
  }, [token, verification.decoded?.payload]);

  const handleTamperSubmit = async () => {
    if (!token) return;
    try {
      const parsed = JSON.parse(payloadDraft) as Record<string, unknown>;
      setJsonError(null);
      const mutated = tamperJwtPayload(token, parsed);
      await onApplyTamperedToken(
        mutated,
        "Payload JWT diubah manual tanpa menandatangani ulang signature."
      );
    } catch {
      setJsonError(
        "Format JSON payload tidak valid. Pastikan tanda kutip dan koma benar."
      );
    }
  };

  const handleQuickRoleTamper = async () => {
    if (!token || !verification.decoded?.payload) return;
    const currentRole = verification.decoded.payload.role;
    const nextRole = currentRole === "admin" ? "superadmin" : "admin";
    const mutatedObj = {
      ...verification.decoded.payload,
      role: nextRole,
    };
    setPayloadDraft(JSON.stringify(mutatedObj, null, 2));
    setJsonError(null);
    const mutated = tamperJwtPayload(token, mutatedObj);
    await onApplyTamperedToken(
      mutated,
      `Klaim role diubah dari "${currentRole}" menjadi "${nextRole}" tanpa mengubah signature.`
    );
  };

  const handleQuickExpTamper = async () => {
    if (!token || !verification.decoded?.payload) return;
    const pastExp = Math.floor(Date.now() / 1000) - 60;
    const mutatedObj = {
      ...verification.decoded.payload,
      exp: pastExp,
    };
    setPayloadDraft(JSON.stringify(mutatedObj, null, 2));
    setJsonError(null);
    const mutated = tamperJwtPayload(token, mutatedObj);
    await onApplyTamperedToken(
      mutated,
      `Klaim exp dimundurkan ke ${pastExp} (-60 detik) tanpa tanda tangan ulang.`
    );
  };

  const isTamperedFromOriginal = Boolean(
    token && originalToken && token !== originalToken
  );

  const sealStyle = (() => {
    switch (verification.status) {
      case "valid":
        return {
          bg: "var(--valid-bg)",
          ink: "var(--valid-ink)",
          border: "var(--valid-border)",
          title: "Segel Kriptografis Utuh (HS256 Terverifikasi)",
          icon: <SealValidIcon width={22} height={22} />,
        };
      case "invalid_signature":
      case "malformed":
        return {
          bg: "var(--error-bg)",
          ink: "var(--error-ink)",
          border: "var(--error-border)",
          title: "Segel Kriptografis Rusak (Invalid Signature)",
          icon: <SealBrokenIcon width={22} height={22} />,
        };
      case "expired":
        return {
          bg: "var(--warn-bg)",
          ink: "var(--warn-ink)",
          border: "var(--warn-border)",
          title: "Sesi Ditolak (Token Expired)",
          icon: <ClockAlertIcon width={22} height={22} />,
        };
      default:
        return {
          bg: "var(--bg-recessed)",
          ink: "var(--ink-muted)",
          border: "var(--border-subtle)",
          title: "Menunggu Token JWT Aktif",
          icon: <ClockAlertIcon width={22} height={22} />,
        };
    }
  })();

  return (
    <section
      id="modul-inspector"
      aria-labelledby="heading-inspector"
      className="scroll-mt-24 space-y-6"
    >
      <div className="flex flex-col gap-2 md:flex-row md:items-end md:justify-between">
        <div>
          <p
            className="text-xs font-semibold tracking-wider uppercase"
            style={{ color: "var(--accent)" }}
          >
            Modul 02
          </p>
          <h2
            id="heading-inspector"
            className="mt-1 text-2xl font-semibold sm:text-3xl"
            style={{ color: "var(--ink-primary)" }}
          >
            JWT Inspector dan Simulasi Tampering
          </h2>
        </div>
        <p className="max-w-lg text-sm" style={{ color: "var(--ink-muted)" }}>
          Bagian payload JWT hanya di-encode Base64Url sehingga terbaca tanpa
          kunci, tetapi setiap perubahan karakter pada payload langsung
          mematahkan verifikasi HMAC-SHA256.
        </p>
      </div>

      <div
        role="status"
        aria-live="polite"
        className="flex flex-col justify-between gap-4 rounded-2xl border p-5 seal-transition sm:flex-row sm:items-center"
        style={{
          backgroundColor: sealStyle.bg,
          color: sealStyle.ink,
          borderColor: sealStyle.border,
        }}
      >
        <div className="flex items-start gap-3">
          <span className="mt-0.5 shrink-0">{sealStyle.icon}</span>
          <div>
            <p className="text-base font-semibold">{sealStyle.title}</p>
            <p className="mt-0.5 text-sm opacity-95">{verification.message}</p>
          </div>
        </div>

        {isTamperedFromOriginal && (
          <button
            type="button"
            onClick={onRestoreOriginalToken}
            className="btn-secondary shrink-0"
          >
            <RefreshIcon />
            <span>Pulihkan Token Asli</span>
          </button>
        )}
      </div>

      {!token || !verification.decoded ? (
        <div className="workbench-surface flex flex-col items-start justify-between gap-4 p-6 sm:flex-row sm:items-center">
          <div>
            <p
              className="text-base font-semibold"
              style={{ color: "var(--ink-primary)" }}
            >
              Inspector belum memiliki token untuk diperiksa
            </p>
            <p className="mt-1 text-sm" style={{ color: "var(--ink-muted)" }}>
              Terbitkan token terlebih dahulu di Modul 01 untuk melihat hasil
              decode Header, Payload, dan menguji skenario TC-02.
            </p>
          </div>
          <a href="#modul-auth" className="btn-primary no-underline">
            Buka Modul 01 Login
          </a>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <div className="workbench-surface flex min-w-0 flex-col gap-4 p-5 lg:col-span-3">
            <div className="flex items-center justify-between gap-2">
              <h3
                className="text-sm font-semibold"
                style={{ color: "var(--seg-header-ink)" }}
              >
                1. Header (Decoded)
              </h3>
              <span
                className="rounded px-2 py-0.5 font-mono text-[11px] font-medium"
                style={{
                  backgroundColor: "var(--seg-header-bg)",
                  color: "var(--seg-header-ink)",
                }}
              >
                Read-only
              </span>
            </div>

            <pre
              className="code-well overflow-x-auto p-3.5 font-mono text-xs leading-relaxed"
              style={{ color: "var(--ink-primary)" }}
            >
              {JSON.stringify(verification.decoded.header, null, 2)}
            </pre>

            <div className="space-y-1">
              <p className="text-xs font-medium" style={{ color: "var(--ink-muted)" }}>
                Segmen Base64Url mentah
              </p>
              <p
                className="code-well p-2.5 font-mono text-[11px] break-all"
                style={{ color: "var(--seg-header-ink)" }}
              >
                {verification.decoded.headerRaw}
              </p>
            </div>
          </div>

          <div className="workbench-surface-elevated flex min-w-0 flex-col gap-4 p-5 lg:col-span-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3
                className="text-sm font-semibold"
                style={{ color: "var(--seg-payload-ink)" }}
              >
                2. Payload Editor (Lab Tampering TC-02)
              </h3>
              <span
                className="rounded px-2 py-0.5 font-mono text-[11px] font-medium"
                style={{
                  backgroundColor: "var(--seg-payload-bg)",
                  color: "var(--seg-payload-ink)",
                }}
              >
                Base64Url (Tidak Terenkripsi)
              </span>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleQuickRoleTamper}
                className="btn-secondary !min-h-[40px] !px-3 !text-xs"
              >
                Ubah role ke &quot;admin&quot; (TC-02)
              </button>
              <button
                type="button"
                onClick={handleQuickExpTamper}
                className="btn-secondary !min-h-[40px] !px-3 !text-xs"
              >
                Mundurkan exp -60 detik
              </button>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="payload-json-editor"
                className="block text-xs font-medium"
                style={{ color: "var(--ink-muted)" }}
              >
                Ubah klaim JSON secara langsung lalu terapkan tanpa tanda tangan ulang
              </label>
              <textarea
                id="payload-json-editor"
                rows={8}
                value={payloadDraft}
                onChange={(e) => setPayloadDraft(e.target.value)}
                spellCheck={false}
                className="field-control w-full p-3 font-mono text-xs leading-relaxed"
              />
            </div>

            {jsonError && (
              <p
                role="alert"
                className="rounded-md border px-3 py-2 text-xs font-medium"
                style={{
                  backgroundColor: "var(--error-bg)",
                  color: "var(--error-ink)",
                  borderColor: "var(--error-border)",
                }}
              >
                {jsonError}
              </p>
            )}

            <div className="flex flex-wrap gap-2.5">
              <button
                type="button"
                onClick={handleTamperSubmit}
                className="btn-primary flex-1 sm:flex-none"
              >
                Terapkan Payload Modifikasi
              </button>
              {isTamperedFromOriginal && (
                <button
                  type="button"
                  onClick={onRestoreOriginalToken}
                  className="btn-secondary"
                >
                  Kembalikan Asli
                </button>
              )}
            </div>
          </div>

          <div className="workbench-surface flex min-w-0 flex-col gap-4 p-5 lg:col-span-4">
            <div className="flex items-center justify-between gap-2">
              <h3
                className="text-sm font-semibold"
                style={{ color: "var(--seg-sig-ink)" }}
              >
                3. Komparasi Signature (HS256)
              </h3>
              <span
                className="rounded px-2 py-0.5 font-mono text-[11px] font-medium"
                style={{
                  backgroundColor:
                    verification.status === "invalid_signature"
                      ? "var(--error-bg)"
                      : "var(--seg-sig-bg)",
                  color:
                    verification.status === "invalid_signature"
                      ? "var(--error-ink)"
                      : "var(--seg-sig-ink)",
                }}
              >
                {verification.status === "invalid_signature"
                  ? "Tidak Cocok"
                  : "Cocok"}
              </span>
            </div>

            <div className="space-y-2">
              <p className="text-xs font-medium" style={{ color: "var(--ink-muted)" }}>
                Signature terlampir pada token saat ini
              </p>
              <div
                className="code-well p-3 font-mono text-xs break-all"
                style={{
                  color:
                    verification.status === "invalid_signature"
                      ? "var(--error-ink)"
                      : "var(--seg-sig-ink)",
                }}
              >
                {verification.decoded.signatureRaw}
              </div>
            </div>

            <div className="space-y-2">
              <p className="text-xs font-medium" style={{ color: "var(--ink-muted)" }}>
                Signature HMAC-SHA256 yang dihitung ulang sistem
              </p>
              <div
                className="code-well p-3 font-mono text-xs break-all"
                style={{ color: "var(--ink-primary)" }}
              >
                {verification.expectedSignature ?? "-"}
              </div>
            </div>

            <p className="text-xs leading-relaxed" style={{ color: "var(--ink-muted)" }}>
              {verification.status === "invalid_signature"
                ? "Kedua string berbeda karena payload berubah sementara signature tetap memakai hash lama. Modul Brankas di bawah otomatis mengunci akses."
                : "Kedua string identik: payload belum dimodifikasi sejak ditandatangani dengan secret key saat ini."}
            </p>
          </div>
        </div>
      )}
    </section>
  );
}
