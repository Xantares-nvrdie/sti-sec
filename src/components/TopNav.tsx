"use client";

import type { JwtVerificationResult } from "@/lib/types";
import {
  ChecklistIcon,
  ClockAlertIcon,
  InspectIcon,
  KeyIcon,
  LockClosedIcon,
  MoonIcon,
  SealBrokenIcon,
  SealValidIcon,
  SunIcon,
} from "./Icons";

interface TopNavProps {
  verification: JwtVerificationResult;
  theme: "light" | "dark";
  onToggleTheme: () => void;
  activeSection: string;
}

const NAV_ITEMS = [
  { id: "modul-auth", shortLabel: "Auth", label: "01 Login JWT" },
  { id: "modul-inspector", shortLabel: "Inspector", label: "02 Inspector" },
  { id: "modul-vault", shortLabel: "Brankas", label: "03 Brankas AES" },
  { id: "modul-testing", shortLabel: "Uji TC", label: "04 Uji TC-01..05" },
  { id: "modul-analisis", shortLabel: "Analisis", label: "05 Analisis" },
] as const;

function formatCountdown(seconds: number | null): string {
  if (seconds === null) return "";
  if (seconds <= 0) return "00:00";
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export function TopNav({
  verification,
  theme,
  onToggleTheme,
  activeSection,
}: TopNavProps) {
  const statusPresentation = (() => {
    switch (verification.status) {
      case "valid":
        return {
          text: `Sesi Valid (${formatCountdown(verification.secondsRemaining)})`,
          bg: "var(--valid-bg)",
          ink: "var(--valid-ink)",
          border: "var(--valid-border)",
          dot: "var(--valid-ink)",
        };
      case "invalid_signature":
        return {
          text: "Signature Ditolak",
          bg: "var(--error-bg)",
          ink: "var(--error-ink)",
          border: "var(--error-border)",
          dot: "var(--error-ink)",
        };
      case "expired":
        return {
          text: "Token Kedaluwarsa",
          bg: "var(--warn-bg)",
          ink: "var(--warn-ink)",
          border: "var(--warn-border)",
          dot: "var(--warn-ink)",
        };
      case "malformed":
        return {
          text: "Token Rusak",
          bg: "var(--error-bg)",
          ink: "var(--error-ink)",
          border: "var(--error-border)",
          dot: "var(--error-ink)",
        };
      default:
        return {
          text: "Belum Login",
          bg: "var(--bg-recessed)",
          ink: "var(--ink-muted)",
          border: "var(--border-subtle)",
          dot: "var(--ink-muted)",
        };
    }
  })();

  const renderMobileIcon = (id: string) => {
    switch (id) {
      case "modul-auth":
        return <KeyIcon width={16} height={16} />;
      case "modul-inspector":
        return <InspectIcon width={16} height={16} />;
      case "modul-vault":
        return <LockClosedIcon width={16} height={16} />;
      case "modul-testing":
        return <ChecklistIcon width={16} height={16} />;
      default:
        return verification.status === "invalid_signature" ? (
          <SealBrokenIcon width={16} height={16} />
        ) : verification.status === "expired" ? (
          <ClockAlertIcon width={16} height={16} />
        ) : (
          <SealValidIcon width={16} height={16} />
        );
    }
  };

  return (
    <>
      <a href="#main-content" className="skip-link">
        Langsung ke konten utama
      </a>

      <header
        className="sticky top-0 z-40 border-b backdrop-blur-md"
        style={{
          backgroundColor:
            theme === "dark"
              ? "rgba(23, 27, 25, 0.88)"
              : "rgba(246, 244, 239, 0.88)",
          borderColor: "var(--border-subtle)",
        }}
      >
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
          <a
            href="#top"
            className="flex min-h-[44px] shrink-0 items-center gap-2.5 rounded-md pr-2 no-underline"
            style={{ color: "var(--ink-primary)" }}
          >
            <span
              className="font-display text-lg font-semibold tracking-tight whitespace-nowrap sm:text-xl"
              style={{ color: "var(--ink-primary)" }}
            >
              STI Secure
            </span>
            <span
              className="hidden border-l pl-2.5 text-xs font-medium whitespace-nowrap xl:inline-block"
              style={{
                borderColor: "var(--border-subtle)",
                color: "var(--ink-muted)",
              }}
            >
              Lab Kriptografi Web
            </span>
          </a>

          <nav
            aria-label="Navigasi modul utama"
            className="hidden items-center gap-1 lg:flex"
          >
            {NAV_ITEMS.map((item) => {
              const isActive = activeSection === item.id;
              return (
                <a
                  key={item.id}
                  href={`#${item.id}`}
                  aria-current={isActive ? "location" : undefined}
                  className="inline-flex min-h-[44px] items-center rounded-lg px-3 py-2 text-sm font-medium whitespace-nowrap no-underline transition-colors"
                  style={{
                    backgroundColor: isActive ? "var(--accent-soft)" : "transparent",
                    color: isActive ? "var(--accent-soft-ink)" : "var(--ink-muted)",
                  }}
                >
                  {item.label}
                </a>
              );
            })}
          </nav>

          <div className="flex items-center gap-2">
            <div
              role="status"
              aria-live="polite"
              className="inline-flex min-h-[36px] items-center gap-2 rounded-md border px-2.5 py-1 text-xs font-semibold seal-transition"
              style={{
                backgroundColor: statusPresentation.bg,
                color: statusPresentation.ink,
                borderColor: statusPresentation.border,
              }}
            >
              <span
                className="h-2 w-2 shrink-0 rounded-full"
                style={{ backgroundColor: statusPresentation.dot }}
                aria-hidden="true"
              />
              <span className="whitespace-nowrap">{statusPresentation.text}</span>
            </div>

            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={
                theme === "light"
                  ? "Aktifkan tema gelap lembut"
                  : "Aktifkan tema terang lembut"
              }
              aria-pressed={theme === "dark"}
              className="btn-secondary !min-w-[44px] !px-2.5"
              title={theme === "light" ? "Tema gelap lembut" : "Tema terang lembut"}
            >
              {theme === "light" ? <MoonIcon /> : <SunIcon />}
              <span className="sr-only">
                {theme === "light" ? "Ubah ke tema gelap" : "Ubah ke tema terang"}
              </span>
            </button>
          </div>
        </div>
      </header>

      <nav
        aria-label="Navigasi cepat mobile"
        className="fixed inset-x-0 bottom-0 z-40 border-t lg:hidden"
        style={{
          backgroundColor: "var(--bg-surface)",
          borderColor: "var(--border-subtle)",
          paddingBottom: "env(safe-area-inset-bottom, 0px)",
        }}
      >
        <ul className="grid grid-cols-5 gap-0.5 px-1 py-1">
          {NAV_ITEMS.map((item) => {
            const isActive = activeSection === item.id;
            return (
              <li key={item.id}>
                <a
                  href={`#${item.id}`}
                  aria-current={isActive ? "location" : undefined}
                  className="flex min-h-[48px] flex-col items-center justify-center gap-1 rounded-md px-1 py-1.5 text-[11px] font-medium no-underline transition-colors"
                  style={{
                    backgroundColor: isActive ? "var(--accent-soft)" : "transparent",
                    color: isActive ? "var(--accent-soft-ink)" : "var(--ink-muted)",
                  }}
                >
                  {renderMobileIcon(item.id)}
                  <span>{item.shortLabel}</span>
                </a>
              </li>
            );
          })}
        </ul>
      </nav>
    </>
  );
}
