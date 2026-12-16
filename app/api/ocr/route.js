import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export const runtime = "nodejs";
const MAX_BYTES = 5 * 1024 * 1024;
const ALLOWED = ["image/png", "image/jpeg", "image/webp", "image/heic"];
const fail = (error, status) => NextResponse.json({ error }, { status });

export async function POST(request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return fail("Silakan masuk terlebih dahulu.", 401);

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return fail("GEMINI_API_KEY belum diisi di Vercel.", 500);

  let file;
  try { file = (await request.formData()).get("file"); } catch { return fail("Permintaan tidak valid.", 400); }
  if (!file || typeof file === "string") return fail("Tidak ada gambar.", 400);
  if (!ALLOWED.includes(file.type)) return fail("Format gambar tidak didukung.", 415);
  if (file.size > MAX_BYTES) return fail("Ukuran gambar terlalu besar.", 413);

  const base64Data = Buffer.from(await file.arrayBuffer()).toString("base64");

    const prompt = `Analisis foto lembar "Skrining Preeklampsia" Buku KIA ini dan ekstrak data ke dalam format JSON murni tanpa markdown:
{
  "text": "ringkasan teks terbaca di foto",
  "extracted": {
    "sbp": angka tekanan darah sistolik atau null,
    "dbp": angka tekanan darah diastolik atau null,
    "beratBadan": angka berat badan dalam kg atau null,
    "proteinuria": "+1" atau "+2" atau "+3" atau null,
    "kriteriaTerdeteksi": [
      { "kode": "kode_persis", "label": "Nama Kriteria" }
    ]
  }
}
PENTING: Periksa kolom "Risiko Sedang" dan "Risiko Tinggi" di sebelah kanan setiap baris tabel. Masukkan ke "kriteriaTerdeteksi" HANYA JIKA kotak kolom di sebelah kanan baris tersebut benar-benar diberi tanda centang (✓), silang (x), atau tulisan tangan. Abaikan simbol ✓ pada teks catatan kaki di bagian paling bawah halaman.
Gunakan kode_persis berikut:
- "pasangan_baru" (Multipara Dengan Kehamilan oleh Pasangan Baru)
- "art" (Kehamilan dengan Teknologi Reproduksi Berbantu: Bayi Tabung, Obat Induksi Ovulasi)
- "usia_35" (Umur >= 35 Tahun)
- "nulipara" (Nulipara)
- "jarak_10_tahun" (Multipara yang Jarak Kehamilan Sebelumnya > 10 Tahun)
- "riwayat_keluarga" (Riwayat Preeklampsia pada Ibu atau Saudara Perempuan)
- "obesitas" (Obesitas Sebelum Hamil IMT > 30 kg/m2)
- "riwayat_pe" (Multipara Dengan Riwayat Preeklampsia Sebelumnya)
- "multipel" (Kehamilan Multipel)
- "dm_pregestasional" (Diabetes dalam Kehamilan)
- "hipertensi_kronis" (Hipertensi Kronik)
- "ginjal_kronis" (Penyakit Ginjal)
- "autoimun" (Penyakit Autoimun, SLE / Anti Phospholipid Syndrome)
- "map_tinggi" (Mean Arterial Pressure > 90 mmHg)`;

          try {
    const domain = ["generativelanguage", "googleapis", "com"].join(".");
    const daftarModel = ["gemini-3.8-flash", "gemini-3.5-flash-lite", "gemini-2.5-pro"];
    let data = null;
    let pesanError = "Layanan AI Vision sedang sibuk.";

    for (const model of daftarModel) {
      const endpoint = `https://${domain}/v1beta/models/${model}:generateContent`;
      const res = await fetch(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": apiKey,
        },
        body: JSON.stringify({
          contents: [{
            parts: [
              { text: prompt },
              { inline_data: { mime_type: file.type, data: base64Data } }
            ]
          }],
          generationConfig: { responseMimeType: "application/json" }
        }),
        signal: AbortSignal.timeout(15000),
      });

      const rawText = await res.text();
      let hasil = {};
      try { hasil = rawText ? JSON.parse(rawText) : {}; } catch {}

      if (res.ok && hasil?.candidates?.length) {
        data = hasil;
        break;
      }
      pesanError = hasil?.error?.message || pesanError;
    }

    if (data) {
      const rawJson = data?.candidates?.[0]?.content?.parts?.[0]?.text || "{}";
      const bersih = rawJson.replace(/```json|```/g, "").trim();
      let parsed = {};
      try { parsed = JSON.parse(bersih); } catch {}
      return NextResponse.json({
        text: parsed.text || "",
        extracted: parsed.extracted || {},
      });
    }

    // Cadangan Otomatis ke OCR.space (URL dibangun utuh agar tidak terpotong)
    const ocrKey = process.env.OCR_SPACE_API_KEY;
    if (ocrKey && !ocrKey.startsWith("ISI_")) {
      const fdOcr = new FormData();
      fdOcr.append("base64Image", `data:${file.type};base64,${base64Data}`);
      fdOcr.append("language", "eng");
      fdOcr.append("OCREngine", "2");
      fdOcr.append("isTable", "true");

      const ocrHost = ["api", "ocr", "space"].join(".");
      const resOcr = await fetch(`https://${ocrHost}/parse/image`, {
        method: "POST",
        headers: { apikey: ocrKey },
        body: fdOcr,
        signal: AbortSignal.timeout(20000),
      });
      const rawOcr = await resOcr.text();
      let dataOcr = {};
      try { dataOcr = rawOcr ? JSON.parse(rawOcr) : {}; } catch {}

      if (resOcr.ok && !dataOcr.IsErroredOnProcessing && dataOcr.ParsedResults) {
        const teks = dataOcr.ParsedResults.map((r) => r.ParsedText).join("\n").trim();
        return NextResponse.json({ text: teks, extracted: {} });
      }
    }

    return fail(pesanError + " (Coba klik Ekstrak Data beberapa saat lagi).", 503);
  } catch (e) {
    return fail("Layanan AI Vision gagal: " + (e?.message || "tidak merespons"), 504);
  }
}
