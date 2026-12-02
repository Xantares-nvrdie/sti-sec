"use client";

import { useState } from "react";
import { STORAGE_KEYS } from "@/lib/storage";
import type { TestCaseRecord, VaultEntry } from "@/lib/types";
import {
  CheckMarkIcon,
  ChecklistIcon,
  CopyIcon,
  TrashIcon,
} from "./Icons";

interface TestMatrixModuleProps {
  testCases: TestCaseRecord[];
  token: string | null;
  vaultEntries: VaultEntry[];
  isRunningSuite: boolean;
  onRunAllTests: () => Promise<void>;
  onResetAll: () => void;
  onNotify: (message: string) => void;
}

export function TestMatrixModule({
  testCases,
  token,
  vaultEntries,
  isRunningSuite,
  onRunAllTests,
  onResetAll,
  onNotify,
}: TestMatrixModuleProps) {
  const [copiedTable, setCopiedTable] = useState(false);

  const passedCount = testCases.filter((tc) => tc.status === "pass").length;

  const handleCopyMarkdown = async () => {
    const header =
      "| Kode Uji | Status | Bukti / Catatan Hasil Pengamatan |\n| --- | --- | --- |";
    const rows = testCases.map((tc) => {
      const label =
        tc.status === "pass"
          ? "Lulus"
          : tc.status === "fail"
            ? "Gagal"
            : "Belum Diuji";
      const safeEvidence = tc.evidence.replace(/\|/g, "/");
      return `| **${tc.id}** | ${label} | ${safeEvidence} |`;
    });
    await navigator.clipboard.writeText(`${header}\n${rows.join("\n")}`);
    setCopiedTable(true);
    onNotify("Tabel hasil pengujian Bab 4.2 (Markdown) disalin ke papan klip.");
    window.setTimeout(() => setCopiedTable(false), 1800);
  };

  const jwtBytes = token ? new TextEncoder().encode(token).byteLength : 0;
  const vaultBytes = new TextEncoder().encode(
    JSON.stringify(vaultEntries)
  ).byteLength;

  return (
    <section
      id="modul-testing"
      aria-labelledby="heading-testing"
      className="scroll-mt-24 space-y-6"
    >
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p
            className="text-xs font-semibold tracking-wider uppercase"
            style={{ color: "var(--accent)" }}
          >
            Modul 04
          </p>
          <h2
            id="heading-testing"
            className="mt-1 text-2xl font-semibold sm:text-3xl"
            style={{ color: "var(--ink-primary)" }}
          >
            Matriks Pengujian Keamanan (TC-01 s.d. TC-05)
          </h2>
        </div>

        <div className="flex shrink-0 flex-wrap gap-2.5">
          <button
            type="button"
            onClick={onRunAllTests}
            disabled={isRunningSuite}
            className="btn-primary"
          >
            <ChecklistIcon />
            <span>
              {isRunningSuite
                ? "Menjalankan Uji Kriptografi..."
                : "Jalankan Semua Uji (TC-01 s.d. TC-05)"}
            </span>
          </button>

          <button
            type="button"
            onClick={handleCopyMarkdown}
            className="btn-secondary"
          >
            {copiedTable ? <CheckMarkIcon /> : <CopyIcon />}
            <span>{copiedTable ? "Markdown Tersalin" : "Salin Tabel Bab 4.2"}</span>
          </button>
        </div>
      </div>

      <div className="workbench-surface overflow-hidden">
        <div
          className="flex flex-wrap items-center justify-between gap-2 border-b px-5 py-3.5 text-sm"
          style={{
            backgroundColor: "var(--bg-recessed)",
            borderColor: "var(--border-subtle)",
          }}
        >
          <span className="font-semibold" style={{ color: "var(--ink-primary)" }}>
            Progres verifikasi langsung di browser: {passedCount} dari{" "}
            {testCases.length} skenario lulus
          </span>
          <span className="text-xs" style={{ color: "var(--ink-muted)" }}>
            Setiap baris terisi otomatis saat Anda menguji modul secara manual
            maupun melalui tombol uji otomatis.
          </span>
        </div>

        <div className="hidden md:block">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr
                className="border-b text-xs font-semibold uppercase"
                style={{
                  borderColor: "var(--border-subtle)",
                  color: "var(--ink-muted)",
                }}
              >
                <th scope="col" className="px-5 py-3.5">
                  Kode
                </th>
                <th scope="col" className="px-4 py-3.5">
                  Modul &amp; Skenario
                </th>
                <th scope="col" className="px-4 py-3.5">
                  Status
                </th>
                <th scope="col" className="px-5 py-3.5">
                  Bukti Pengamatan Aktual
                </th>
              </tr>
            </thead>
            <tbody>
              {testCases.map((tc) => {
                const badgeStyle =
                  tc.status === "pass"
                    ? {
                        bg: "var(--valid-bg)",
                        ink: "var(--valid-ink)",
                        text: "Lulus",
                      }
                    : tc.status === "fail"
                      ? {
                          bg: "var(--error-bg)",
                          ink: "var(--error-ink)",
                          text: "Gagal",
                        }
                      : {
                          bg: "var(--bg-recessed)",
                          ink: "var(--ink-muted)",
                          text: "Belum Diuji",
                        };

                return (
                  <tr
                    key={tc.id}
                    className="border-b align-top last:border-b-0"
                    style={{ borderColor: "var(--border-subtle)" }}
                  >
                    <td className="px-5 py-4 font-mono text-xs font-semibold whitespace-nowrap">
                      {tc.id}
                    </td>
                    <td className="px-4 py-4">
                      <p
                        className="font-semibold"
                        style={{ color: "var(--ink-primary)" }}
                      >
                        {tc.module}
                      </p>
                      <p
                        className="mt-1 text-xs leading-relaxed"
                        style={{ color: "var(--ink-muted)" }}
                      >
                        {tc.scenario}
                      </p>
                    </td>
                    <td className="px-4 py-4 whitespace-nowrap">
                      <span
                        className="inline-flex rounded-md px-2.5 py-1 text-xs font-semibold"
                        style={{
                          backgroundColor: badgeStyle.bg,
                          color: badgeStyle.ink,
                        }}
                      >
                        {badgeStyle.text}
                      </span>
                    </td>
                    <td className="px-5 py-4">
                      <p
                        className="font-mono text-xs leading-relaxed break-words"
                        style={{ color: "var(--ink-primary)" }}
                      >
                        {tc.evidence}
                      </p>
                      {tc.verifiedAt && (
                        <p
                          className="mt-1 text-[11px]"
                          style={{ color: "var(--ink-muted)" }}
                        >
                          Tercatat pukul {tc.verifiedAt}
                        </p>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className="md:hidden">
          {testCases.map((tc, index) => {
            const badgeStyle =
              tc.status === "pass"
                ? { bg: "var(--valid-bg)", ink: "var(--valid-ink)", text: "Lulus" }
                : tc.status === "fail"
                  ? { bg: "var(--error-bg)", ink: "var(--error-ink)", text: "Gagal" }
                  : {
                      bg: "var(--bg-recessed)",
                      ink: "var(--ink-muted)",
                      text: "Belum Diuji",
                    };
            return (
              <div
                key={tc.id}
                className={`space-y-2.5 p-4 ${index > 0 ? "border-t" : ""}`}
                style={{ borderColor: "var(--border-subtle)" }}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs font-semibold">
                    {tc.id} · {tc.module}
                  </span>
                  <span
                    className="rounded-md px-2.5 py-0.5 text-xs font-semibold"
                    style={{
                      backgroundColor: badgeStyle.bg,
                      color: badgeStyle.ink,
                    }}
                  >
                    {badgeStyle.text}
                  </span>
                </div>
                <p className="text-xs leading-relaxed" style={{ color: "var(--ink-muted)" }}>
                  {tc.scenario}
                </p>
                <div className="code-well p-2.5 font-mono text-xs break-words">
                  {tc.evidence}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="workbench-surface flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center">
        <div className="space-y-1">
          <h3
            className="text-sm font-semibold"
            style={{ color: "var(--ink-primary)" }}
          >
            Ringkasan Penyimpanan Browser (localStorage)
          </h3>
          <p className="font-mono text-xs" style={{ color: "var(--ink-muted)" }}>
            {STORAGE_KEYS.JWT}: {token ? `${jwtBytes} byte` : "kosong"} ·{" "}
            {STORAGE_KEYS.VAULT}: {vaultEntries.length} entri ({vaultBytes} byte)
          </p>
        </div>

        <button type="button" onClick={onResetAll} className="btn-danger shrink-0">
          <TrashIcon width={16} height={16} />
          <span>Reset Semua Data Simulasi</span>
        </button>
      </div>
    </section>
  );
}
