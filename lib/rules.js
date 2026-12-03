// Mesin aturan skrining preeklampsia sesuai lembar "Skrining Preeklampsia" Buku KIA 2024 dan PNPK.
// Harus selaras dengan trigger hitung_skrining() di database; database adalah penentu akhir.

// Risiko sedang: 7 kriteria anamnesis + (MAP > 90) + proteinuria = 9 kriteria
export const SEDANG = [
  ["multipara_pasangan_baru", "Multipara Dengan Kehamilan oleh Pasangan Baru"],
  ["art", "Kehamilan dengan Teknologi Reproduksi Berbantu: Bayi Tabung, Obat Induksi Ovulasi"],
  ["usia_35", "Umur ≥ 35 Tahun"],
  ["nulipara", "Nulipara"],
  ["jarak_10_tahun", "Multipara yang Jarak Kehamilan Sebelumnya > 10 Tahun"],
  ["riwayat_keluarga", "Riwayat Preeklampsia pada Ibu atau Saudara Perempuan"],
  ["obesitas", "Obesitas Sebelum Hamil (IMT > 30 kg/m²)"],
  ["proteinuria", "Proteinuria (Urin Celup > +1 pada 2x Pemeriksaan Berjarak 6 Jam atau Segera Kuantitatif 300 mg/24 Jam)"], // pemeriksaan fisik
];
export const MAP_LABEL = "Mean Arterial Pressure > 90 mmHg **"; // pemeriksaan fisik, dihitung otomatis
// Risiko tinggi: 7 kriteria
export const TINGGI = [
  ["riwayat_pe", "Multipara Dengan Riwayat Preeklampsia Sebelumnya"],
  ["multipel", "Kehamilan Multipel"],
  ["diabetes", "Diabetes dalam Kehamilan"],
  ["hipertensi_kronis", "Hipertensi Kronik"],
  ["ginjal", "Penyakit Ginjal"],
  ["autoimun", "Penyakit Autoimun, SLE"],
  ["aps", "Anti Phospholipid Syndrome *"],
];
// Dicentang otomatis dari angka pada form (tetap dapat diubah manual)
export const OTOMATIS = ["usia_35", "nulipara", "jarak_10_tahun", "obesitas", "proteinuria"];
export const DIPSTIK = ["negatif", "trace", "+1", "+2", "+3", "+4"];

// MAP = ((2 x Diastolik) + Sistolik) / 3
export const hitungMAP = (s, d) => (+s > 0 && +d > 0 ? (+s + 2 * +d) / 3 : null);
export const hitungIMT = (kg, cm) => (+kg > 0 && +cm > 0 ? +kg / (+cm / 100) ** 2 : null);

// Urin celup > +1 (yaitu +2 atau lebih) pada 2x pemeriksaan, atau kuantitatif >= 300 mg/24 jam
export function proteinuriaPositif({ d1, d2, kuant }) {
  const lv = (x) => DIPSTIK.indexOf(x);
  return (d1 && d2 && lv(d1) >= 3 && lv(d2) >= 3) || (kuant !== "" && kuant != null && +kuant >= 300);
}

export function evaluasi({ sys, dia, chk }) {
  const s = +sys, d = +dia;
  const map = hitungMAP(s, d);
  const mapTinggi = map !== null && map > 90; // batas lembar KIA: > 90 (PNPK menulis >= 90)
  const nSedang = SEDANG.filter(([k]) => chk[k]).length + (mapTinggi ? 1 : 0);
  const nTinggi = TINGGI.filter(([k]) => chk[k]).length;
  const emergensi = s >= 160 || d >= 110;
  const hipertensi = s >= 140 || d >= 90;
  const rujuk = nTinggi >= 1 || nSedang >= 2;
  const status = emergensi ? "Emergensi" : rujuk ? "Rujuk Terencana" : nSedang === 1 ? "Risiko Sedang" : "Risiko Rendah";
  return { map, mapTinggi, nSedang, nTinggi, emergensi, hipertensi, rujuk, status };
}

// Tiap 2 minggu mulai minggu 20 (20,22,24,26), tiap 1 minggu mulai minggu 28 (28..40).
export function jadwalANC(usia, today = new Date()) {
  const out = [];
  for (let w = 20; w <= 40; w += w < 28 ? 2 : 1) {
    if (w >= usia) out.push({ minggu: w, tanggal: new Date(today.getTime() + (w - usia) * 7 * 864e5) });
  }
  return out;
}

// Data contoh bila OCR tidak tersedia (harus dikoreksi pengguna sebelum disimpan)
export const SAMPLE = { sys: "128", dia: "84", tinggi: "158", berat: "72", usia: "36", partus: "0", jarak: "" };

// Pembacaan sederhana dari teks OCR: hanya angka yang dikenali, sisanya diisi manual.
export function parseOCR(t) {
  const out = {};
  for (const m of t.matchAll(/(\d{2,3})\s*[\/\\]\s*(\d{2,3})/g)) {
    if (+m[1] >= 70 && +m[1] <= 260 && +m[2] >= 40 && +m[2] <= 150) { out.sys = m[1]; out.dia = m[2]; break; }
  }
  const tb = t.match(/tinggi[^\d]{0,15}(\d{2,3})/i);
  const bb = t.match(/berat[^\d]{0,15}(\d{2,3}(?:[.,]\d)?)/i);
  if (tb && +tb[1] >= 120 && +tb[1] <= 210) out.tinggi = tb[1];
  if (bb) out.berat = bb[1].replace(",", ".");
  return out;
}
