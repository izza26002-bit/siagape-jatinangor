import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export const runtime = "nodejs";
const ENDPOINT = "https://ocr.space";
const MAX_BYTES = 5 * 1024 * 1024;
const ALLOWED = ["image/png", "image/jpeg", "image/gif", "image/bmp", "image/tiff"];
const fail = (error, status) => NextResponse.json({ error }, { status });

function ekstrakDataBukuKIA(teksMentah) {
  const teks = teksMentah.toLowerCase();
  const barisList = teksMentah.split(/\r?\n/).map((b) => b.trim()).filter(Boolean);

  // 1. Tekanan Darah (contoh: 120/80 atau TD 140/90)
  const tdMatch = teks.match(/(\d{2,3})\s*[\/\\]\s*(\d{2,3})/);
  const sbp = tdMatch ? parseInt(tdMatch[1], 10) : null;
  const dbp = tdMatch ? parseInt(tdMatch[2], 10) : null;

  // 2. Berat Badan (contoh: 58 kg atau BB: 62.5)
  const bbMatch = teks.match(/(?:bb|berat\s*badan)?\s*[:=]?\s*(\d{2,3}(?:[.,]\d)?)\s*kg/i);
  const beratBadan = bbMatch ? parseFloat(bbMatch[1].replace(",", ".")) : null;

  // 3. Proteinuria (+1, +2, +3, atau positif)
  let proteinuria = null;
  const protMatch = teks.match(/protein(?:uria)?[^\n\r]{0,30}(\+[1-3]|[1-3]\+|positif)/i);
  if (protMatch) {
    const val = protMatch[1].toLowerCase();
    if (val.includes("3")) proteinuria = "+3";
    else if (val.includes("2")) proteinuria = "+2";
    else proteinuria = "+1";
  }

  // 4. Deteksi Kriteria Risiko + Simbol Centang (v / x / ✓ / ✔ / ya) per Baris Tabel
  const kamusRisiko = [
    { kode: "riwayat_pe", pola: /riwayat\s*preeklamp/i, label: "Riwayat Preeklampsia" },
    { kode: "hipertensi_kronis", pola: /hipertensi\s*kronis/i, label: "Hipertensi Kronis" },
    { kode: "diabetes", pola: /diabetes|dm\b|gula\s*darah/i, label: "Diabetes Melitus" },
    { kode: "gemeli", pola: /gemeli|kembar|kehamilan\s*ganda/i, label: "Kehamilan Kembar (Gemeli)" },
    { kode: "primigravida", pola: /primigravida|hamil\s*pertama/i, label: "Primigravida" },
    { kode: "obesitas", pola: /obesitas|imt\s*(?:>=|>|lebih)\s*30/i, label: "Obesitas (IMT > 30)" },
    { kode: "usia_35", pola: /usia\s*(?:>=|>|lebih)\s*35|umur\s*35/i, label: "Usia >= 35 Tahun" },
    { kode: "map_tinggi", pola: /map\s*(?:>=|>|lebih)\s*90/i, label: "MAP >= 90 mmHg" },
  ];

  // Pola centang: kolom setelah kriteria berisi v, x, ✓, ✔, atau kata "ya" (bukan "tidak")
  const polaCentang = /(?:^|[\s\t|\[])(✓|✔|v|x|ya)(?:$|[\s\t|\]])/i;

  const kriteriaTerdeteksi = [];

  for (const baris of barisList) {
    for (const item of kamusRisiko) {
      const matchKriteria = baris.match(item.pola);
      if (matchKriteria) {
        // Ambil teks di sebelah kanan nama kriteria pada baris yang sama
        const sisaBarisKanan = baris.slice(matchKriteria.index + matchKriteria[0].length);
        const adaTidak = /\btidak\b/i.test(sisaBarisKanan);
        const adaCentang = polaCentang.test(sisaBarisKanan);

        if (adaCentang && !adaTidak && !kriteriaTerdeteksi.some((k) => k.kode === item.kode)) {
          kriteriaTerdeteksi.push({ kode: item.kode, label: item.label, barisAsli: baris });
        }
      }
    }
  }

  return {
    sbp,
    dbp,
    beratBadan,
    proteinuria,
    kriteriaTerdeteksi,
  };
}

export async function POST(request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return fail("Silakan masuk terlebih dahulu.", 401);

  const apiKey = process.env.OCR_SPACE_API_KEY;
  if (!apiKey || apiKey.startsWith("ISI_")) return fail("OCR_SPACE_API_KEY belum diisi di environment variable.", 500);

  let file;
  try { file = (await request.formData()).get("file"); } catch { return fail("Permintaan tidak valid.", 400); }
  if (!file || typeof file === "string") return fail("Tidak ada gambar.", 400);
  if (!ALLOWED.includes(file.type)) return fail("Format gambar tidak didukung.", 415);
  if (file.size > MAX_BYTES) return fail("Ukuran gambar terlalu besar.", 413);

  const body = new FormData();
  body.append("base64Image", `data:${file.type};base64,${Buffer.from(await file.arrayBuffer()).toString("base64")}`);
  body.append("language", "eng");
  body.append("OCREngine", "2");
  body.append("scale", "true");
  body.append("isTable", "true");

  let data;
  try {
    const res = await fetch(ENDPOINT, { method: "POST", headers: { apikey: apiKey }, body, signal: AbortSignal.timeout(30000) });
    data = await res.json();
  } catch { return fail("Layanan OCR tidak merespons.", 504); }

  if (data.IsErroredOnProcessing) {
    const m = Array.isArray(data.ErrorMessage) ? data.ErrorMessage.join(" ") : data.ErrorMessage;
    return fail(m || "OCR gagal memproses gambar.", 502);
  }

  const parsedText = (data.ParsedResults || []).map((r) => r.ParsedText).join("\n").trim();
  const hasilKIA = ekstrakDataBukuKIA(parsedText);

  return NextResponse.json({
    text: parsedText,
    extracted: hasilKIA,
  });
}
