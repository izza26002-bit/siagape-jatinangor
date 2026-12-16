import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export const runtime = "nodejs";
const MAX_BYTES = 5 * 1024 * 1024;
const ALLOWED = ["image/png", "image/jpeg", "image/webp", "image/heic"];
const fail = (error, status) => NextResponse.json({ error }, { status });

const KAMUS_KIA = [
  { kode: "pasangan_baru", pola: /pasangan\s*baru/i, label: "Kehamilan oleh Pasangan Baru" },
  { kode: "art", pola: /teknologi\s*reproduksi|bayi\s*tabung|induksi\s*ovulasi/i, label: "Teknologi Reproduksi Berbantu / IVF" },
  { kode: "usia_35", pola: /umur\s*(?:>=|>|≥)?\s*35|usia\s*(?:>=|>|≥)?\s*35/i, label: "Umur >= 35 Tahun" },
  { kode: "nulipara", pola: /nulipara/i, label: "Nulipara" },
  { kode: "jarak_10_tahun", pola: /jarak\s*kehamilan.*10\s*tahun/i, label: "Jarak Kehamilan > 10 Tahun" },
  { kode: "riwayat_keluarga", pola: /ibu\s*atau\s*saudara\s*perempuan/i, label: "Riwayat PE Keluarga" },
  { kode: "obesitas", pola: /obesitas|imt\s*(?:>|≥)?\s*30/i, label: "Obesitas (IMT > 30)" },
  { kode: "riwayat_pe", pola: /multipara\s*dengan\s*riwayat\s*preeklamp/i, label: "Riwayat Preeklampsia Sebelumnya" },
  { kode: "multipel", pola: /kehamilan\s*multipel|kembar/i, label: "Kehamilan Multipel" },
  { kode: "dm_pregestasional", pola: /diabetes\s*dalam\s*kehamilan/i, label: "Diabetes dalam Kehamilan" },
  { kode: "hipertensi_kronis", pola: /hipertensi\s*kronik/i, label: "Hipertensi Kronis" },
  { kode: "ginjal_kronis", pola: /penyakit\s*ginjal/i, label: "Penyakit Ginjal" },
  { kode: "autoimun", pola: /autoimun|sle|phospholipid/i, label: "Penyakit Autoimun / APS" },
];

function ekstrakCadanganTeks(teksMentah) {
  const teks = teksMentah.toLowerCase();
  const barisList = teksMentah.split(/\r?\n/).map((b) => b.trim()).filter(Boolean);

  const tdMatch = teks.match(/(\d{2,3})\s*[\/\\]\s*(\d{2,3})/);
  const bbMatch = teks.match(/(?:bb|berat\s*badan)?\s*[:=]?\s*(\d{2,3}(?:[.,]\d)?)\s*kg/i);

  let proteinuria = null;
  const protMatch = teks.match(/protein(?:uria)?[^\n\r]{0,60}(\+\s*[1-3]|[1-3]\s*\+|positif)/i);
  if (protMatch) {
    const val = protMatch[1].replace(/\s+/g, "");
    if (val.includes("3")) proteinuria = "+3";
    else if (val.includes("2")) proteinuria = "+2";
    else proteinuria = "+1";
  }

  const polaCentang = /(?:^|[\s\t|\[])(✓|✔|v|x|ya|\+)(?:$|[\s\t|\]])/i;
  const kriteriaTerdeteksi = [];

  for (const baris of barisList) {
    if (/beri\s*tanda/i.test(baris)) continue;
    for (const item of KAMUS_KIA) {
      const m = baris.match(item.pola);
      if (m) {
        const kanan = baris.slice(m.index + m[0].length);
        if (polaCentang.test(kanan) && !kriteriaTerdeteksi.some((k) => k.kode === item.kode)) {
          kriteriaTerdeteksi.push({ kode: item.kode, label: item.label });
        }
      }
    }
  }

  return {
    sbp: tdMatch ? parseInt(tdMatch[1], 10) : null,
    dbp: tdMatch ? parseInt(tdMatch[2], 10) : null,
    beratBadan: bbMatch ? parseFloat(bbMatch[1].replace(",", ".")) : null,
    proteinuria,
    kriteriaTerdeteksi,
  };
}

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

  const prompt = `Periksa foto lembar "Skrining Preeklampsia" Buku KIA ini dengan sangat teliti (termasuk tulisan tangan/pulpen/pensil tipis di dalam kotak kuning dan merah muda).
Kembalikan JSON murni tanpa markdown:
{
  "text": "ringkasan temuan tulisan tangan di foto",
  "extracted": {
    "sbp": angka sistolik atau null,
    "dbp": angka diastolik atau null,
    "beratBadan": angka berat badan kg atau null,
    "proteinuria": "+1" atau "+2" atau "+3" atau null,
    "kriteriaTerdeteksi": [
      { "kode": "kode_persis", "label": "Nama Kriteria" }
    ]
  }
}
Aturan penting:
1. Pada baris "Proteinuria", jika tertulis "+1", "+2", "+3" atau dicentang di kotaknya, isi field "proteinuria" sesuai angkanya.
2. Pada setiap baris kriteria, periksa kotak kolom "Risiko Sedang" (kuning) dan "Risiko Tinggi" (merah muda). Jika ada coretan, centang (✓/v), atau silang (x) tulisan tangan di dalam kotak kolom tersebut, masukkan ke "kriteriaTerdeteksi". Abaikan simbol ✓ pada teks instruksi di paling bawah halaman.
Gunakan kode_persis:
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
- "autoimun" (Penyakit Autoimun, SLE / Anti Phospholipid Syndrome)`;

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

    // Cadangan Otomatis ke OCR.space + Ekstraksi Teks & Centang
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
        return NextResponse.json({
          text: teks,
          extracted: ekstrakCadanganTeks(teks),
        });
      }
    }

    return fail(pesanError + " (Coba klik Ekstrak Data beberapa saat lagi).", 503);
  } catch (e) {
    return fail("Layanan AI Vision gagal: " + (e?.message || "tidak merespons"), 504);
  }
}
