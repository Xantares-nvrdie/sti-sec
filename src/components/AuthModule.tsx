"use client";

import { useState, type FormEvent } from "react";
import { STORAGE_KEYS } from "@/lib/storage";
import type { JwtVerificationResult, UserRole } from "@/lib/types";
import {
  CheckMarkIcon,
  ClockAlertIcon,
  CopyIcon,
  EyeIcon,
  EyeOffIcon,
  KeyIcon,
  RefreshIcon,
  TrashIcon,
} from "./Icons";

interface AuthModuleProps {
  token: string | null;
  secret: string;
  onSecretChange: (value: string) => void;
  verification: JwtVerificationResult;
  isBusy: boolean;
  onLogin: (params: {
    username: string;
    role: UserRole;
    ttlSeconds: number;
  }) => Promise<void>;
  onExpireNow: () => Promise<void>;
  onLogout: () => void;
  onCopySuccess: (label: string) => void;
}

const SIMULATED_PRESETS: Array<{
  label: string;
  username: string;
  password: string;
  role: UserRole;
}> = [
  {
    label: "Mahasiswa (role: user)",
    username: "mahasiswa_sti",
    password: "sti-demo-user",
    role: "user",
  },
  {
    label: "Auditor Lab (role: auditor)",
    username: "auditor_lab",
    password: "sti-demo-auditor",
    role: "auditor",
  },
];

const TTL_OPTIONS = [
  { label: "15 detik (cepat untuk uji TC-03)", seconds: 15 },
  { label: "5 menit (standar eksplorasi)", seconds: 300 },
  { label: "30 menit (sesi panjang)", seconds: 1800 },
] as const;

export function AuthModule({
  token,
  secret,
  onSecretChange,
  verification,
  isBusy,
  onLogin,
  onExpireNow,
  onLogout,
  onCopySuccess,
}: AuthModuleProps) {
  const [username, setUsername] = useState("mahasiswa_sti");
  const [password, setPassword] = useState("sti-demo-user");
  const [role, setRole] = useState<UserRole>("user");
  const [ttlSeconds, setTtlSeconds] = useState<number>(300);
  const [showPassword, setShowPassword] = useState(false);
  const [showSecret, setShowSecret] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [copiedToken, setCopiedToken] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const cleanUser = username.trim();
    if (!cleanUser) {
      setFormError("Nama pengguna wajib diisi sebelum menerbitkan token JWT.");
      return;
    }
    if (password.trim().length < 4) {
      setFormError("Kata sandi simulasi minimal 4 karakter.");
      return;
    }
    if (!secret.trim()) {
      setFormError("Secret key HS256 tidak boleh kosong.");
      return;
    }
    setFormError(null);
    await onLogin({ username: cleanUser, role, ttlSeconds });
  };

  const applyPreset = (preset: (typeof SIMULATED_PRESETS)[number]) => {
    setUsername(preset.username);
    setPassword(preset.password);
    setRole(preset.role);
    setFormError(null);
  };

  const handleCopyToken = async () => {
    if (!token) return;
    await navigator.clipboard.writeText(token);
    setCopiedToken(true);
    onCopySuccess("Token JWT mentah disalin ke papan klip.");
    window.setTimeout(() => setCopiedToken(false), 1800);
  };

  const tokenParts = token ? token.split(".") : [];
  const tokenByteSize = token ? new TextEncoder().encode(token).byteLength : 0;

  return (
    <section
      id="modul-auth"
      aria-labelledby="heading-auth"
      className="scroll-mt-24 space-y-6"
    >
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p
            className="text-xs font-semibold tracking-wider uppercase"
            style={{ color: "var(--accent)" }}
          >
            Modul 01
          </p>
          <h2
            id="heading-auth"
            className="mt-1 text-2xl font-semibold sm:text-3xl"
            style={{ color: "var(--ink-primary)" }}
          >
            Simulasi Login dan Penerbitan JWT (HS256)
          </h2>
        </div>
        <p className="max-w-md text-sm" style={{ color: "var(--ink-muted)" }}>
          Token ditandatangani secara lokal memakai HMAC-SHA256 melalui Web
          Crypto API lalu disimpan ke key{" "}
          <code className="font-mono text-xs">{STORAGE_KEYS.JWT}</code>.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="workbench-surface-elevated p-5 sm:p-6 lg:col-span-6">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
            <h3
              className="text-base font-semibold"
              style={{ color: "var(--ink-primary)" }}
            >
              Kredensial Simulasi (Tanpa Backend)
            </h3>
            <div className="flex flex-wrap gap-2">
              {SIMULATED_PRESETS.map((preset) => (
                <button
                  key={preset.username}
                  type="button"
                  onClick={() => applyPreset(preset)}
                  className="btn-secondary !min-h-[36px] !px-2.5 !py-1 !text-xs"
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>

          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            {formError && (
              <div
                role="alert"
                className="rounded-lg border px-3.5 py-3 text-sm font-medium"
                style={{
                  backgroundColor: "var(--error-bg)",
                  color: "var(--error-ink)",
                  borderColor: "var(--error-border)",
                }}
              >
                {formError}
              </div>
            )}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label
                  htmlFor="login-username"
                  className="block text-sm font-medium"
                  style={{ color: "var(--ink-primary)" }}
                >
                  Nama pengguna simulasi
                </label>
                <input
                  id="login-username"
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="Contoh: mahasiswa_sti"
                  autoComplete="username"
                  className="field-control w-full px-3 text-sm"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="login-role"
                  className="block text-sm font-medium"
                  style={{ color: "var(--ink-primary)" }}
                >
                  Klaim peran (role)
                </label>
                <select
                  id="login-role"
                  value={role}
                  onChange={(e) => setRole(e.target.value as UserRole)}
                  className="field-control w-full px-3 text-sm"
                >
                  <option value="user">user (pengguna standar)</option>
                  <option value="auditor">auditor (pemeriksa sesi)</option>
                  <option value="admin">admin (hak penuh)</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label
                  htmlFor="login-password"
                  className="block text-sm font-medium"
                  style={{ color: "var(--ink-primary)" }}
                >
                  Kata sandi simulasi
                </label>
                <div className="relative flex items-center">
                  <input
                    id="login-password"
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Minimal 4 karakter"
                    autoComplete="current-password"
                    className="field-control w-full pr-12 pl-3 text-sm"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={
                      showPassword
                        ? "Sembunyikan kata sandi"
                        : "Tampilkan kata sandi"
                    }
                    className="absolute right-1 inline-flex h-10 w-10 items-center justify-center rounded-md"
                    style={{ color: "var(--ink-muted)" }}
                  >
                    {showPassword ? <EyeOffIcon /> : <EyeIcon />}
                  </button>
                </div>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="login-ttl"
                  className="block text-sm font-medium"
                  style={{ color: "var(--ink-primary)" }}
                >
                  Masa berlaku token (exp)
                </label>
                <select
                  id="login-ttl"
                  value={ttlSeconds}
                  onChange={(e) => setTtlSeconds(Number(e.target.value))}
                  className="field-control w-full px-3 text-sm"
                >
                  {TTL_OPTIONS.map((opt) => (
                    <option key={opt.seconds} value={opt.seconds}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div
              className="rounded-lg border p-3.5"
              style={{
                backgroundColor: "var(--bg-recessed)",
                borderColor: "var(--border-subtle)",
              }}
            >
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="jwt-secret-key"
                  className="text-xs font-semibold"
                  style={{ color: "var(--ink-primary)" }}
                >
                  HS256 Secret Key (Simulasi Client-Side)
                </label>
                <button
                  type="button"
                  onClick={() => setShowSecret((prev) => !prev)}
                  className="inline-flex min-h-[32px] items-center gap-1 rounded px-2 text-xs font-medium"
                  style={{ color: "var(--accent)" }}
                >
                  {showSecret ? "Sembunyikan" : "Lihat kunci"}
                </button>
              </div>
              <input
                id="jwt-secret-key"
                type={showSecret ? "text" : "password"}
                value={secret}
                onChange={(e) => onSecretChange(e.target.value)}
                className="field-control mt-2 w-full px-3 font-mono text-xs"
              />
              <p className="mt-2 text-xs" style={{ color: "var(--ink-muted)" }}>
                Catatan arsitektur: di aplikasi produksi, secret key ini wajib
                disimpan di server backend, bukan di kode browser.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="submit"
                disabled={isBusy}
                className="btn-primary flex-1 sm:flex-none"
              >
                <KeyIcon />
                <span>
                  {isBusy ? "Menandatangani JWT..." : "Terbitkan Token JWT"}
                </span>
              </button>

              {token && (
                <>
                  <button
                    type="button"
                    onClick={onExpireNow}
                    disabled={isBusy}
                    className="btn-secondary"
                  >
                    <ClockAlertIcon />
                    <span>Simulasikan Kedaluwarsa (TC-03)</span>
                  </button>

                  <button
                    type="button"
                    onClick={onLogout}
                    className="btn-danger"
                  >
                    <TrashIcon />
                    <span>Keluar &amp; Hapus Token</span>
                  </button>
                </>
              )}
            </div>
          </form>
        </div>

        <div className="workbench-surface flex flex-col justify-between gap-5 p-5 sm:p-6 lg:col-span-6">
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3
                className="text-base font-semibold"
                style={{ color: "var(--ink-primary)" }}
              >
                Anatomi Token di localStorage
              </h3>
              {token && (
                <button
                  type="button"
                  onClick={handleCopyToken}
                  className="btn-secondary !min-h-[36px] !px-3 !py-1 !text-xs"
                >
                  {copiedToken ? <CheckMarkIcon width={15} height={15} /> : <CopyIcon width={15} height={15} />}
                  <span>{copiedToken ? "Tersalin" : "Salin JWT"}</span>
                </button>
              )}
            </div>

            {!token ? (
              <div
                className="code-well flex min-h-[220px] flex-col items-start justify-center gap-3 p-5"
                style={{ color: "var(--ink-muted)" }}
              >
                <p
                  className="text-sm font-semibold"
                  style={{ color: "var(--ink-primary)" }}
                >
                  Belum ada token JWT tersimpan
                </p>
                <p className="text-sm leading-relaxed">
                  Gunakan formulir di samping lalu klik{" "}
                  <strong>Terbitkan Token JWT</strong> untuk membuat token 3
                  segmen (Header.Payload.Signature) dan menyimpannya ke{" "}
                  <code className="font-mono text-xs">{STORAGE_KEYS.JWT}</code>.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="code-well p-4">
                  <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="font-mono font-medium" style={{ color: "var(--ink-muted)" }}>
                      localStorage[&quot;{STORAGE_KEYS.JWT}&quot;]
                    </span>
                    <span className="font-mono" style={{ color: "var(--ink-muted)" }}>
                      {tokenParts.length} segmen · {tokenByteSize} byte
                    </span>
                  </div>
                  <p className="font-mono text-xs leading-relaxed break-all">
                    <span
                      className="rounded px-1 py-0.5"
                      style={{
                        backgroundColor: "var(--seg-header-bg)",
                        color: "var(--seg-header-ink)",
                      }}
                    >
                      {tokenParts[0] ?? ""}
                    </span>
                    <span className="px-0.5 font-bold" style={{ color: "var(--ink-primary)" }}>
                      .
                    </span>
                    <span
                      className="rounded px-1 py-0.5"
                      style={{
                        backgroundColor: "var(--seg-payload-bg)",
                        color: "var(--seg-payload-ink)",
                      }}
                    >
                      {tokenParts[1] ?? ""}
                    </span>
                    <span className="px-0.5 font-bold" style={{ color: "var(--ink-primary)" }}>
                      .
                    </span>
                    <span
                      className="rounded px-1 py-0.5"
                      style={{
                        backgroundColor: "var(--seg-sig-bg)",
                        color: "var(--seg-sig-ink)",
                      }}
                    >
                      {tokenParts[2] ?? ""}
                    </span>
                  </p>
                </div>

                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                  <div
                    className="rounded-lg p-3 text-xs"
                    style={{
                      backgroundColor: "var(--seg-header-bg)",
                      color: "var(--seg-header-ink)",
                    }}
                  >
                    <p className="font-semibold">1. Header</p>
                    <p className="mt-0.5 opacity-90">
                      alg: {verification.decoded?.header?.alg ?? "-"}, typ:{" "}
                      {verification.decoded?.header?.typ ?? "-"}
                    </p>
                  </div>
                  <div
                    className="rounded-lg p-3 text-xs"
                    style={{
                      backgroundColor: "var(--seg-payload-bg)",
                      color: "var(--seg-payload-ink)",
                    }}
                  >
                    <p className="font-semibold">2. Payload (Base64Url)</p>
                    <p className="mt-0.5 opacity-90">
                      {verification.decoded?.payload?.username ?? "-"} (role:{" "}
                      {verification.decoded?.payload?.role ?? "-"})
                    </p>
                  </div>
                  <div
                    className="rounded-lg p-3 text-xs"
                    style={{
                      backgroundColor: "var(--seg-sig-bg)",
                      color: "var(--seg-sig-ink)",
                    }}
                  >
                    <p className="font-semibold">3. Signature</p>
                    <p className="mt-0.5 opacity-90">
                      HMAC-SHA256 ({tokenParts[2]?.length ?? 0} kar)
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>

          <div
            className="flex flex-wrap items-center justify-between gap-2 border-t pt-4 text-xs"
            style={{
              borderColor: "var(--border-subtle)",
              color: "var(--ink-muted)",
            }}
          >
            <span>
              Periksa di DevTools: Application &gt; Local Storage &gt;{" "}
              <code className="font-mono">{STORAGE_KEYS.JWT}</code>
            </span>
            {token && verification.status === "valid" && (
              <a
                href="#modul-inspector"
                className="inline-flex min-h-[36px] items-center gap-1 font-semibold underline underline-offset-4"
                style={{ color: "var(--accent)" }}
              >
                <RefreshIcon width={14} height={14} />
                <span>Uji manipulasi di Modul 02</span>
              </a>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
