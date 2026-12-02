export function ArchitectureAnalysis() {
  const findings = [
    {
      number: "01",
      title: "Perbedaan Encoding JWT dan Enkripsi AES-256-GCM",
      clientState:
        "Payload JWT hanya di-encode Base64Url. Siapa pun yang membuka Modul 02 atau DevTools dapat membaca isi klaim tanpa secret key.",
      productionFix:
        "Jangan simpan kata sandi atau data pribadi sensitif di payload JWT. Gunakan enkripsi autentik AES-256-GCM untuk menjaga kerahasiaan data.",
    },
    {
      number: "02",
      title: "Paparan Secret Key HS256 pada Web Statis Client-Side",
      clientState:
        "Karena prototipe berjalan tanpa backend, secret key HS256 berada di sisi browser sehingga penyerang dapat mengekstraknya melalui Inspect Element.",
      productionFix:
        "Pindahkan seluruh proses penandatanganan, verifikasi, dan penyimpanan secret key ke server backend atau layanan autentikasi terpisah.",
    },
    {
      number: "03",
      title: "Risiko Penyimpanan Token di localStorage terhadap XSS",
      clientState:
        "Token disimpan pada localStorage agar mudah diamati di tab Application DevTools, tetapi skrip XSS yang masuk ke halaman dapat langsung membacanya.",
      productionFix:
        "Simpan token sesi produksi pada cookie dengan atribut HttpOnly, Secure, dan SameSite=Strict, disertai rotasi refresh token.",
    },
    {
      number: "04",
      title: "Manajemen Kunci dan Larangan IV Reuse pada Mode GCM",
      clientState:
        "Prototipe membuat IV acak 12-byte baru pada tiap operasi enkripsi, sementara pengguna memegang kunci enkripsi secara manual.",
      productionFix:
        "Hindari pemakaian ulang pasangan kunci dan IV yang sama, serta gunakan Key Management Service (KMS) untuk rotasi kunci berkala.",
    },
  ];

  return (
    <>
      <section
        id="modul-analisis"
        aria-labelledby="heading-analisis"
        className="scroll-mt-24 space-y-6"
      >
        <div className="max-w-2xl space-y-2">
          <p
            className="text-xs font-semibold tracking-wider uppercase"
            style={{ color: "var(--accent)" }}
          >
            Modul 05 · Referensi Bab 4.3
          </p>
          <h2
            id="heading-analisis"
            className="text-2xl font-semibold sm:text-3xl"
            style={{ color: "var(--ink-primary)" }}
          >
            Analisis Keamanan dan Keterbatasan Arsitektur Statis
          </h2>
          <p className="text-sm leading-relaxed" style={{ color: "var(--ink-muted)" }}>
            Prototipe statis memudahkan pengamatan mekanisme kriptografi secara
            transparan, tetapi memiliki batasan struktural dibandingkan sistem
            produksi berbasis server.
          </p>
        </div>

        <div className="workbench-surface">
          {findings.map((item, index) => (
            <div
              key={item.number}
              className={`grid grid-cols-1 gap-4 p-5 sm:p-6 lg:grid-cols-12 lg:gap-6 ${
                index > 0 ? "border-t" : ""
              }`}
              style={{ borderColor: "var(--border-subtle)" }}
            >
              <div className="lg:col-span-4">
                <span
                  className="font-mono text-xs font-semibold"
                  style={{ color: "var(--accent)" }}
                >
                  Temuan {item.number}
                </span>
                <h3
                  className="mt-1 text-base font-semibold leading-snug"
                  style={{ color: "var(--ink-primary)" }}
                >
                  {item.title}
                </h3>
              </div>

              <div className="space-y-1.5 lg:col-span-4">
                <p
                  className="text-xs font-semibold uppercase"
                  style={{ color: "var(--warn-ink)" }}
                >
                  Kondisi Prototipe Statis
                </p>
                <p
                  className="text-sm leading-relaxed"
                  style={{ color: "var(--ink-muted)" }}
                >
                  {item.clientState}
                </p>
              </div>

              <div className="space-y-1.5 lg:col-span-4">
                <p
                  className="text-xs font-semibold uppercase"
                  style={{ color: "var(--valid-ink)" }}
                >
                  Praktik Produksi Disarankan
                </p>
                <p
                  className="text-sm leading-relaxed"
                  style={{ color: "var(--ink-primary)" }}
                >
                  {item.productionFix}
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <footer
        className="mt-16 border-t py-8 text-xs"
        style={{
          borderColor: "var(--border-subtle)",
          color: "var(--ink-muted)",
        }}
      >
        <div className="mx-auto flex max-w-6xl flex-col justify-between gap-3 px-4 sm:flex-row sm:items-center sm:px-6 lg:px-8">
          <p>
            <strong style={{ color: "var(--ink-primary)" }}>STI Secure</strong>{" "}
            · Prototipe Eksplorasi Sistem dan Teknologi Informasi (Next.js
            Static Export)
          </p>
          <p className="font-mono">
            RFC 7519 (JWT HS256) · NIST FIPS 197 (AES-256-GCM) · W3C Web Crypto
            API
          </p>
        </div>
      </footer>
    </>
  );
}
