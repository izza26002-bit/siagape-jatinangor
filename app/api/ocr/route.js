import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export const runtime = "nodejs";
const ENDPOINT = "https://api.ocr.space/parse/image";
const MAX_BYTES = 5 * 1024 * 1024;
const ALLOWED = ["image/png", "image/jpeg", "image/gif", "image/bmp", "image/tiff"];
const fail = (error, status) => NextResponse.json({ error }, { status });

export async function POST(request) {
  // Hanya pengguna yang sudah login (melindungi kuota API key)
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return fail("Silakan masuk terlebih dahulu.", 401);

  const apiKey = process.env.OCR_SPACE_API_KEY;
  if (!apiKey || apiKey.startsWith("ISI_")) return fail("OCR_SPACE_API_KEY belum diisi di .env.local", 500);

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
  return NextResponse.json({ text: (data.ParsedResults || []).map((r) => r.ParsedText).join("\n").trim() });
}
