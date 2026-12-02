import {
  base64UrlToBytes,
  bytesToBase64Url,
  bytesToUtf8,
  utf8ToBytes,
} from "./encoding";
import type {
  DecodedJwt,
  JwtHeader,
  JwtPayload,
  JwtVerificationResult,
} from "../types";

export const DEFAULT_JWT_SECRET = "sti-lab-hs256-client-secret-2026";

async function importHmacKey(secret: string): Promise<CryptoKey> {
  return window.crypto.subtle.importKey(
    "raw",
    utf8ToBytes(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign", "verify"]
  );
}

export async function signJwt(
  payload: JwtPayload,
  secret: string
): Promise<string> {
  const header: JwtHeader = { alg: "HS256", typ: "JWT" };
  const headerRaw = bytesToBase64Url(utf8ToBytes(JSON.stringify(header)));
  const payloadRaw = bytesToBase64Url(utf8ToBytes(JSON.stringify(payload)));
  const signingInput = `${headerRaw}.${payloadRaw}`;

  const key = await importHmacKey(secret);
  const sigBuffer = await window.crypto.subtle.sign(
    "HMAC",
    key,
    utf8ToBytes(signingInput)
  );
  const signatureRaw = bytesToBase64Url(new Uint8Array(sigBuffer));
  return `${signingInput}.${signatureRaw}`;
}

export function decodeJwt(token: string): DecodedJwt {
  const segments = token.trim().split(".");
  if (segments.length !== 3 || segments.some((s) => s.length === 0)) {
    return {
      headerRaw: segments[0] ?? "",
      payloadRaw: segments[1] ?? "",
      signatureRaw: segments[2] ?? "",
      header: null,
      payload: null,
      parseError: "Token JWT harus terdiri dari tepat 3 segmen yang dipisahkan titik.",
    };
  }

  const [headerRaw, payloadRaw, signatureRaw] = segments;
  try {
    const header = JSON.parse(bytesToUtf8(base64UrlToBytes(headerRaw))) as JwtHeader;
    const payload = JSON.parse(bytesToUtf8(base64UrlToBytes(payloadRaw))) as JwtPayload;
    return {
      headerRaw,
      payloadRaw,
      signatureRaw,
      header,
      payload,
      parseError: null,
    };
  } catch {
    return {
      headerRaw,
      payloadRaw,
      signatureRaw,
      header: null,
      payload: null,
      parseError: "Gagal mendekode Base64Url atau JSON pada Header/Payload JWT.",
    };
  }
}

export async function verifyJwt(
  token: string | null,
  secret: string,
  nowUnixSec: number = Math.floor(Date.now() / 1000)
): Promise<JwtVerificationResult> {
  if (!token || token.trim().length === 0) {
    return {
      status: "missing",
      decoded: null,
      expectedSignature: null,
      message: "Belum ada token JWT aktif di localStorage.",
      secondsRemaining: null,
    };
  }

  const decoded = decodeJwt(token);
  if (decoded.parseError || !decoded.header || !decoded.payload) {
    return {
      status: "malformed",
      decoded,
      expectedSignature: null,
      message: decoded.parseError ?? "Format token JWT tidak valid.",
      secondsRemaining: null,
    };
  }

  if (decoded.header.alg !== "HS256") {
    return {
      status: "malformed",
      decoded,
      expectedSignature: null,
      message: `Algoritma header "${decoded.header.alg}" tidak didukung; prototipe ini hanya menerima HS256.`,
      secondsRemaining: null,
    };
  }

  const signingInput = `${decoded.headerRaw}.${decoded.payloadRaw}`;
  const key = await importHmacKey(secret);
  const expectedBuf = await window.crypto.subtle.sign(
    "HMAC",
    key,
    utf8ToBytes(signingInput)
  );
  const expectedSignature = bytesToBase64Url(new Uint8Array(expectedBuf));

  let signatureValid = false;
  try {
    const providedSigBytes = base64UrlToBytes(decoded.signatureRaw);
    signatureValid = await window.crypto.subtle.verify(
      "HMAC",
      key,
      providedSigBytes,
      utf8ToBytes(signingInput)
    );
  } catch {
    signatureValid = false;
  }

  const exp = typeof decoded.payload.exp === "number" ? decoded.payload.exp : 0;
  const secondsRemaining = exp - nowUnixSec;

  if (!signatureValid) {
    return {
      status: "invalid_signature",
      decoded,
      expectedSignature,
      message:
        "Invalid Signature: tanda tangan HMAC-SHA256 tidak cocok dengan Header dan Payload.",
      secondsRemaining,
    };
  }

  if (secondsRemaining <= 0) {
    return {
      status: "expired",
      decoded,
      expectedSignature,
      message: `Token Expired: masa berlaku (exp) telah lewat ${Math.abs(secondsRemaining)} detik lalu.`,
      secondsRemaining,
    };
  }

  return {
    status: "valid",
    decoded,
    expectedSignature,
    message: "Signature HS256 terverifikasi dan sesi masih aktif.",
    secondsRemaining,
  };
}

export function tamperJwtPayload(
  token: string,
  mutatedPayload: Record<string, unknown>
): string {
  const segments = token.trim().split(".");
  if (segments.length !== 3) {
    throw new Error("Token tidak memiliki 3 segmen valid.");
  }
  const mutatedPayloadRaw = bytesToBase64Url(
    utf8ToBytes(JSON.stringify(mutatedPayload))
  );
  // Keep original header and signature intact so HMAC verification catches the payload change.
  return `${segments[0]}.${mutatedPayloadRaw}.${segments[2]}`;
}
