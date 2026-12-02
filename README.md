# STI Secure: Prototipe Autentikasi JWT (HS256) dan Enkripsi AES-256-GCM

Prototipe aplikasi web statis berbasis **Next.js** untuk eksplorasi mata kuliah **Sistem dan Teknologi Informasi** bertema Keamanan Siber (Autentikasi dan Enkripsi Data). Seluruh operasi kriptografi dijalankan langsung di browser menggunakan **Web Cryptography API** (`window.crypto.subtle`) tanpa backend server atau basis data eksternal.

## Modul Utama

1. **Modul 01: Simulasi Login dan Penerbitan JWT (HS256)**
   Menerbitkan JSON Web Token sesuai standar **RFC 7519** (`Header.Payload.Signature`) dengan klaim `sub`, `username`, `role`, `iat`, dan `exp` yang ditandatangani memakai HMAC-SHA256, lalu disimpan pada `localStorage["sti_secure_jwt"]`. Tersedia pilihan akun simulasi, durasi kedaluwarsa (`15 detik`, `5 menit`, `30 menit`), penghitung mundur sesi langsung, serta tombol simulasi token kedaluwarsa.

2. **Modul 02: JWT Inspector dan Simulasi Tampering**
   Menampilkan hasil decode Base64Url bagian Header dan Payload secara terbuka serta membandingkan signature terlampir dengan signature HMAC-SHA256 hasil perhitungan ulang. Penguji dapat mengubah isi payload (misalnya `role: "user"` menjadi `"admin"` atau mengedit JSON secara manual) tanpa menandatangani ulang token untuk membuktikan penolakan `Invalid Signature`.

3. **Modul 03: Brankas Data Terenkripsi (AES-256-GCM)**
   Dilindungi oleh gerbang verifikasi JWT (menolak akses jika belum login, signature tidak valid, atau token kedaluwarsa). Data sensitif dienkripsi sesuai standar **NIST FIPS 197** dengan kunci 256-bit, **IV acak 12-byte (96-bit)** baru pada setiap operasi, dan **Authentication Tag 128-bit**. Mendukung tampilan Base64/Hex, generator kunci acak 256-bit, uji enkripsi ganda untuk plaintext identik, serta simulasi mutasi 1 karakter ciphertext untuk memicu `OperationError`.

4. **Modul 04: Matriks Pengujian (TC-01 s.d. TC-05)**
   Mencatat bukti pengamatan aktual secara otomatis untuk lima skenario uji keamanan, dilengkapi tombol uji otomatis langsung via Web Crypto API, ringkasan ukuran data `localStorage`, dan tombol salin tabel Markdown untuk dokumentasi laporan.

5. **Modul 05: Analisis Keterbatasan Arsitektur Statis**
   Membandingkan kondisi implementasi *client-side* pada prototipe dengan praktik keamanan yang dibutuhkan pada sistem produksi berbasis server.

## Spesifikasi Teknologi

| Komponen | Teknologi |
| --- | --- |
| Framework Web | Next.js 15 (App Router, `output: "export"`) |
| UI Library | React 19, TypeScript 5 |
| Styling | Tailwind CSS 4, tema terang lembut dan gelap lembut |
| Mesin Kriptografi | Native Web Cryptography API (`window.crypto.subtle`) |
| Algoritma | JWT HS256 (RFC 7519) dan AES-256-GCM (FIPS 197) |
| Penyimpanan Simulasi | Browser `localStorage` |

## Struktur Direktori

```text
src/
├── app/
│   ├── globals.css          # Token warna, skala radius, aturan aksesibilitas & fokus
│   ├── layout.tsx           # Konfigurasi font (Fraunces, Plus Jakarta Sans, IBM Plex Mono)
│   └── page.tsx             # Halaman utama aplikasi
├── components/
│   ├── ArchitectureAnalysis.tsx
│   ├── AuthModule.tsx
│   ├── Icons.tsx            # Ikon SVG geometris khusus domain kriptografi
│   ├── InspectorModule.tsx
│   ├── SecurityWorkbench.tsx
│   ├── TestMatrixModule.tsx
│   ├── TopNav.tsx
│   └── VaultModule.tsx
└── lib/
    ├── crypto/
    │   ├── aes.ts           # Enkripsi/dekripsi AES-256-GCM dan mutasi ciphertext TC-05
    │   ├── encoding.ts      # Utilitas UTF-8, Base64, Base64Url, dan Hex
    │   └── jwt.ts           # Penandatanganan, decode, verifikasi, dan tampering JWT HS256
    ├── storage.ts           # Pengelola key localStorage dan daftar skenario uji
    └── types.ts             # Definisi tipe TypeScript
```

## Instalasi dan Menjalankan Proyek

Prasyarat: **Node.js 20+** dan **npm**.

```bash
# 1. Pasang dependensi
npm install

# 2. Jalankan server pengembangan lokal
npm run dev
```

Buka `http://localhost:3000` di browser modern (Google Chrome, Firefox, Edge, atau Safari).

### Build Static Export

Konfigurasi `output: "export"` pada `next.config.ts` menghasilkan berkas statis siap sajikan di direktori `out/`:

```bash
# Cek tipe TypeScript
npx tsc --noEmit

# Build static export ke folder out/
npm run build

# Sajikan hasil static export secara lokal
npx serve out
```

## Skenario Pengujian (TC-01 s.d. TC-05)

Pengujian dapat dilakukan secara manual di masing-masing modul atau dijalankan sekaligus dari Modul 04. Untuk inspeksi langsung di Browser DevTools, buka **Application > Local Storage** dan periksa key `sti_secure_jwt` serta `sti_secure_vault`.

| Kode Uji | Modul | Skenario | Hasil yang Diharapkan |
| --- | --- | --- | --- |
| **TC-01** | Autentikasi (JWT) | Login memakai kredensial simulasi valid lalu periksa `localStorage`. | Token 3 segmen (`Header.Payload.Signature`) tersimpan dan Brankas terbuka. |
| **TC-02** | Integritas JWT | Ubah klaim payload (misalnya `role` ke `"admin"`) tanpa mengubah signature. | Sistem menolak token (`Invalid Signature`) dan mengunci Brankas. |
| **TC-03** | Masa Berlaku JWT | Gunakan token dengan nilai `exp` yang sudah lewat. | Sesi ditolak (`Token Expired`) dan akses Brankas terkunci. |
| **TC-04** | Enkripsi AES-256-GCM | Enkripsi plaintext yang sama dua kali memakai kunci yang sama. | Menghasilkan dua IV acak 12-byte dan dua ciphertext berbeda. |
| **TC-05** | Integritas Ciphertext | Ubah 1 karakter pada ciphertext tersimpan lalu coba dekripsi. | Web Crypto menolak dekripsi dengan galat `OperationError` karena GCM Authentication Tag tidak cocok. |

## Catatan Keamanan dan Batasan

Prototipe ini dibuat khusus sebagai lingkungan simulasi pembelajaran dan **tidak ditujukan untuk lingkungan produksi**:

1. **Payload JWT tidak terenkripsi:** Base64Url hanya melakukan *encoding*, bukan enkripsi. Data rahasia tidak boleh ditaruh di dalam payload JWT.
2. **Secret key di sisi klien:** Pada web statis tanpa server, *secret key* HS256 dapat dilihat di browser. Di sistem produksi, pembuatan dan verifikasi JWT wajib dijalankan di backend server.
3. **Risiko XSS pada `localStorage`:** Penyimpanan token di `localStorage` memudahkan inspeksi DevTools, tetapi rentan dicuri skrip XSS. Di sistem produksi, gunakan cookie dengan atribut `HttpOnly`, `Secure`, dan `SameSite=Strict`.
4. **Manajemen kunci dan IV:** Penggunaan ulang pasangan kunci dan IV yang sama pada mode GCM merusak kerahasiaan serta integritas. Sistem produksi perlu mengelola rotasi kunci melalui *Key Management Service* (KMS).

## Referensi Standar

- IETF RFC 7519: *JSON Web Token (JWT)* (2015)
- NIST FIPS PUB 197-upd1: *Advanced Encryption Standard (AES)* (2023)
- NIST SP 800-63B-4: *Digital Identity Guidelines: Authentication and Authenticator Management* (2025)
- OWASP Top 10:2021: *A02 Cryptographic Failures* dan *A07 Identification and Authentication Failures* (2021)
- W3C Recommendation: *Web Cryptography API* (2017)
