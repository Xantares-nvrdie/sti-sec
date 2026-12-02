import {
  base64ToBytes,
  bytesToBase64,
  bytesToHex,
  bytesToUtf8,
  hexToBytes,
  utf8ToBytes,
} from "./encoding";
import type { TamperedCharInfo } from "../types";

export interface AesEncryptOutput {
  ivBase64: string;
  ivHex: string;
  ciphertextBase64: string;
  ciphertextHex: string;
  keyMode: "raw-hex-256" | "sha256-derived";
  ivByteLength: number;
  ciphertextByteLength: number;
  authTagBits: number;
}

const RAW_HEX_256_REGEX = /^[0-9a-fA-F]{64}$/;

export function generateRandomKey256Hex(): string {
  const bytes = new Uint8Array(32);
  window.crypto.getRandomValues(bytes);
  return bytesToHex(bytes);
}

async function importAes256Key(
  keyInput: string,
  usages: KeyUsage[]
): Promise<{ key: CryptoKey; keyMode: "raw-hex-256" | "sha256-derived" }> {
  const trimmed = keyInput.trim();
  if (!trimmed) {
    throw new Error("Kunci enkripsi wajib diisi.");
  }

  let rawKeyBytes: Uint8Array<ArrayBuffer>;
  let keyMode: "raw-hex-256" | "sha256-derived";

  if (RAW_HEX_256_REGEX.test(trimmed)) {
    rawKeyBytes = hexToBytes(trimmed);
    keyMode = "raw-hex-256";
  } else {
    // Normalize arbitrary passphrase length to exact 256-bit (32-byte) AES key material.
    const digest = await window.crypto.subtle.digest("SHA-256", utf8ToBytes(trimmed));
    rawKeyBytes = new Uint8Array(digest);
    keyMode = "sha256-derived";
  }

  const key = await window.crypto.subtle.importKey(
    "raw",
    rawKeyBytes,
    { name: "AES-GCM", length: 256 },
    false,
    usages
  );

  return { key, keyMode };
}

export async function encryptAes256Gcm(
  plaintext: string,
  keyInput: string
): Promise<AesEncryptOutput> {
  if (!plaintext) {
    throw new Error("Teks sensitif (plaintext) tidak boleh kosong.");
  }

  const { key, keyMode } = await importAes256Key(keyInput, ["encrypt"]);
  // NIST SP 800-38D recommends a fresh 96-bit (12-byte) IV per encryption operation.
  const iv = new Uint8Array(new ArrayBuffer(12));
  window.crypto.getRandomValues(iv);

  const encryptedBuf = await window.crypto.subtle.encrypt(
    { name: "AES-GCM", iv, tagLength: 128 },
    key,
    utf8ToBytes(plaintext)
  );
  const ciphertextBytes = new Uint8Array(encryptedBuf);

  return {
    ivBase64: bytesToBase64(iv),
    ivHex: bytesToHex(iv),
    ciphertextBase64: bytesToBase64(ciphertextBytes),
    ciphertextHex: bytesToHex(ciphertextBytes),
    keyMode,
    ivByteLength: iv.byteLength,
    ciphertextByteLength: ciphertextBytes.byteLength,
    authTagBits: 128,
  };
}

export async function decryptAes256Gcm(
  ivBase64: string,
  ciphertextBase64: string,
  keyInput: string
): Promise<string> {
  const { key } = await importAes256Key(keyInput, ["decrypt"]);
  const iv = base64ToBytes(ivBase64);
  const ciphertext = base64ToBytes(ciphertextBase64);

  const plainBuf = await window.crypto.subtle.decrypt(
    { name: "AES-GCM", iv, tagLength: 128 },
    key,
    ciphertext
  );

  return bytesToUtf8(plainBuf);
}

export function tamperOneBase64Char(b64: string): {
  mutatedBase64: string;
  mutatedHex: string;
  info: TamperedCharInfo;
} {
  // Flip one non-padding character inside the payload so Base64 remains decodable
  // and decryption fails specifically at the GCM Authentication Tag check (OperationError).
  const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
  const cleanEnd = b64.replace(/=+$/, "").length;
  const targetIndex = Math.max(0, Math.min(cleanEnd - 2, Math.floor(cleanEnd / 2)));
  const beforeChar = b64[targetIndex];
  const alphabetIndex = alphabet.indexOf(beforeChar);
  const afterChar = alphabet[(alphabetIndex + 7) % alphabet.length];

  const mutatedBase64 =
    b64.slice(0, targetIndex) + afterChar + b64.slice(targetIndex + 1);
  const mutatedHex = bytesToHex(base64ToBytes(mutatedBase64));

  return {
    mutatedBase64,
    mutatedHex,
    info: {
      index: targetIndex,
      beforeChar,
      afterChar,
    },
  };
}
