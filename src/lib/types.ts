export type UserRole = "user" | "auditor" | "admin";

export interface JwtHeader {
  alg: string;
  typ: string;
}

export interface JwtPayload {
  sub: string;
  username: string;
  role: UserRole;
  iat: number;
  exp: number;
  [key: string]: unknown;
}

export interface DecodedJwt {
  headerRaw: string;
  payloadRaw: string;
  signatureRaw: string;
  header: JwtHeader | null;
  payload: JwtPayload | null;
  parseError: string | null;
}

export type JwtVerificationStatus =
  | "missing"
  | "valid"
  | "invalid_signature"
  | "expired"
  | "malformed";

export interface JwtVerificationResult {
  status: JwtVerificationStatus;
  decoded: DecodedJwt | null;
  expectedSignature: string | null;
  message: string;
  secondsRemaining: number | null;
}

export interface TamperedCharInfo {
  index: number;
  beforeChar: string;
  afterChar: string;
}

export interface VaultEntry {
  id: string;
  label: string;
  ivBase64: string;
  ivHex: string;
  ciphertextBase64: string;
  ciphertextHex: string;
  originalCiphertextBase64: string;
  originalCiphertextHex: string;
  tampered: TamperedCharInfo | null;
  keyMode: "raw-hex-256" | "sha256-derived";
  createdAt: string;
}

export type TestCaseId = "TC-01" | "TC-02" | "TC-03" | "TC-04" | "TC-05";

export interface TestCaseRecord {
  id: TestCaseId;
  module: string;
  scenario: string;
  expected: string;
  status: "pending" | "pass" | "fail";
  evidence: string;
  verifiedAt: string | null;
}
