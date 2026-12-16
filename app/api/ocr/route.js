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

  const prompt = `Analisis foto lembar Buku KIA (Kesehatan Ibu dan Anak) ini dan ekstrak data pemeriksaan ke dalam format JSON murni tanpa markdown:
{
  "text": "ringkasan teks terbaca di foto",
  "extracted": {
    "sbp": angka tekanan darah sistolik atau null,
    "dbp": angka tekanan darah diastolik atau null,
    "beratBadan": angka berat badan dalam kg atau null,
    "proteinuria": "+1" atau "+2" atau "+3" atau null,
    "kriteriaTerdeteksi": [
      { "kode": "kode_risiko", "label": "Nama Risiko" }
    ]
  }
}
Gunakan kode risiko berikut HANYA JIKA kotak/kolomnya terlihat dicentang (✓/v/x/Ya) pada gambar:
- "riwayat_pe" (Riwayat Preeklampsia)
- "hipertensi_kronis" (Hipertensi Kronis)
- "diabetes" (Diabetes Melitus)
- "gemeli" (Kehamilan Kembar / Gemeli)
- "primigravida" (Primigravida / Hamil Pertama)
- "obesitas" (Obesitas / IMT > 30)
- "usia_35" (Usia >= 35 Tahun)
- "map_tinggi" (MAP >= 90 mmHg)`;

      try {
    const domain = ["generativelanguage", "googleapis", "com"].join(".");
    const daftarModel = ["gemini-3.5-flash-lite", "gemini-2.5-flash-lite", "gemini-2.0-flash"];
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
        signal: AbortSignal.timeout(20000),
      });

      const hasil = await res.json();
      if (res.ok) {
        data = hasil;
        break;
      }
      pesanError = hasil?.error?.message || pesanError;
    }

    if (!data) return fail(pesanError, 502);

    const rawJson = data?.candidates?.[0]?.content?.parts?.[0]?.text || "{}";
    const parsed = JSON.parse(rawJson);

    return NextResponse.json({
      text: parsed.text || "",
      extracted: parsed.extracted || {},
    });
  } catch (e) {
    return fail("Layanan AI Vision gagal: " + (e?.message || "tidak merespons"), 504);
  }
}
