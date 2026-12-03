import { DIPSTIK } from "@/lib/rules";

// Harus sama dengan c_map_sendiri_kuning di trigger hitung_skrining().
// true = MAP >= 90 pada usia kehamilan < 20 minggu langsung KUNING; false = hanya 1 faktor risiko sedang.
export const MAP_SENDIRI_KUNING = true;

export const TINGGI_ITEMS = [
  ["riwayat_pe", "Riwayat preeklampsia pada kehamilan sebelumnya"],
  ["hipertensi_kronis", "Hipertensi kronis (sebelum hamil atau sebelum usia kehamilan 20 minggu)"],
  ["dm_pregestasional", "Diabetes melitus tipe 1 atau tipe 2 (pregestasional)"],
  ["ginjal_kronis", "Penyakit ginjal kronis"],
  ["autoimun", "Penyakit autoimun (SLE, sindrom antifosfolipid/APS)"],
];
export const SEDANG_ITEMS = [
  ["riwayat_keluarga", "Riwayat keluarga preeklampsia (ibu kandung atau saudara perempuan kandung)"],
  ["bblr_iugr", "Riwayat melahirkan bayi BBLR (< 2.500 gram) atau kecil masa kehamilan (IUGR)"],
  ["luaran_buruk", "Riwayat luaran kehamilan buruk sebelumnya (solusio plasenta, IUFD)"],
  ["jarak_10_tahun", "Jarak antar kehamilan > 10 tahun"],
  ["ses_rendah", "Akses ANC terbatas / status sosial ekonomi rendah"],
];
export const GEJALA_ITEMS = [
  ["sakit_kepala_berat", "Nyeri kepala hebat yang menetap (tidak membaik dengan istirahat/analgetik)"],
  ["gangguan_penglihatan", "Gangguan penglihatan (pandangan kabur, ganda, berkunang-kunang)"],
  ["nyeri_ulu_hati", "Nyeri ulu hati (epigastrium) atau perut kanan atas yang menetap"],
  ["sesak_napas", "Sesak napas (terutama saat berbaring)"],
  ["bengkak_mendadak", "Pembengkakan mendadak pada wajah dan tangan"],
  ["gerakan_janin_berkurang", "Gerakan janin berkurang dari biasanya"],
];

export const BADGE = {
  hijau: ["Hijau", "bg-[#e3f4ea] text-[#1f7a4d]"],
  kuning: ["Kuning", "bg-[#fff1d6] text-[#7a5200]"],
  merah: ["Merah", "bg-[#b3141a] text-white"],
};
// Teks untuk tenaga kesehatan memuat rujukan dosis dari PNPK; teks untuk ibu sengaja tanpa angka dosis.
export const WARNA = {
  hijau: { judul: "HIJAU: Risiko Rendah", kelas: "bg-[#e3f4ea] text-[#1f7a4d]",
    nakes: "Lanjutkan ANC rutin sesuai jadwal, edukasi gizi seimbang, dan pemantauan tanda bahaya mingguan.",
    ibu: "Risiko rendah. Lanjutkan pemeriksaan kehamilan sesuai jadwal, makan bergizi seimbang, dan pantau tanda bahaya setiap minggu." },
  kuning: { judul: "KUNING: Risiko Tinggi Preeklampsia (Profilaksis dan Rujuk Terencana)", kelas: "bg-[#fff1d6] text-[#7a5200]",
    nakes: "Rujuk terencana ke dokter/Sp.OG untuk pertimbangan profilaksis: aspirin dosis rendah 80-150 mg/hari (paling efektif bila dimulai sebelum 16 minggu) dan kalsium 1.000-1.500 mg/hari, merujuk PNPK. Keputusan, dosis, dan pemberian oleh dokter. Jadwal ANC dirapatkan otomatis.",
    ibu: "Risiko tinggi preeklampsia. Anda perlu diperiksa dokter kandungan dan dikontrol lebih sering; jadwal kontrol dirapatkan. Jangan minum obat atau suplemen pencegahan tanpa arahan dokter." },
  merah: { judul: "MERAH: Suspek Preeklampsia / Gawat Darurat (Rujuk Segera)", kelas: "bg-[#b3141a] text-white",
    nakes: "RUJUK SEGERA ke fasilitas rujukan (PONEK / rumah sakit) untuk evaluasi diagnosis dan tata laksana kegawatdaruratan obstetri. Tata laksana awal sebelum rujukan oleh tenaga medis sesuai PNPK.",
    ibu: "Ada tanda yang perlu penanganan segera. Segera ke rumah sakit atau IGD terdekat sekarang, jangan menunggu jadwal kontrol." },
};

const n = (x) => (x === "" || x === null || x === undefined || Number.isNaN(+x) ? null : +x);
const lv = (x) => DIPSTIK.indexOf(x);

// Pratinjau real-time. Database menghitung ulang dengan aturan yang sama saat menyimpan.
export function nilaiKlinis(d) {
  const gw = n(d.gw), sys = n(d.sys), dia = n(d.dia), usia = n(d.usia), partus = n(d.partus);
  const map = sys !== null && dia !== null ? (sys + 2 * dia) / 3 : null;
  const imt = n(d.berat) && n(d.tb) ? n(d.berat) / (n(d.tb) / 100) ** 2 : null;
  const dini = gw !== null && gw < 20, lanjut = gw !== null && gw >= 20;
  const ht = (sys !== null && sys >= 140) || (dia !== null && dia >= 90);
  const krisis = (sys !== null && sys >= 160) || (dia !== null && dia >= 110);

  const tinggi = TINGGI_ITEMS.filter(([k]) => d.ft?.[k]).map((x) => x[1]);
  if (d.janin === "multipel") tinggi.push("Kehamilan multipel (kembar ≥ 2)");
  const sedang = [];
  if (usia !== null && usia >= 35) sedang.push(`Usia ibu ${usia} tahun (≥ 35)`);
  if (partus === 0) sedang.push("Nulipara / primigravida (P0)");
  if (d.konsepsi === "art") sedang.push("Konsepsi dengan IVF / bayi tabung");
  SEDANG_ITEMS.forEach(([k, l]) => { if (d.fs?.[k]) sedang.push(l); });
  if (imt !== null && imt >= 30) sedang.push(`IMT ${imt.toFixed(1)} kg/m² (≥ 30)`);
  if (dini && map !== null && map >= 90) sedang.push(`MAP ${map.toFixed(1)} mmHg (≥ 90) pada usia kehamilan < 20 minggu`);

  const prot = lv(d.protein) >= 2 || (n(d.upcr) !== null && n(d.upcr) >= 0.3);
  const komb = !!d.uta_abn || !!d.plgf_abn || (n(d.pappa) !== null && n(d.pappa) < 0.4);
  const gejala = GEJALA_ITEMS.filter(([k]) => d.gj?.[k]).map((x) => x[1]);
  const sflt = n(d.sflt);

  const merah = [], kuning = [], peringatan = [];
  if (krisis) merah.push("TD ≥ 160/110 mmHg: krisis hipertensi / kemungkinan preeklampsia berat");
  if (lanjut && ht && !krisis) merah.push("TD ≥ 140/90 mmHg pada usia kehamilan ≥ 20 minggu: suspek hipertensi gestasional/preeklampsia (konfirmasi ulang TD)");
  if (lanjut && gejala.length) merah.push("Red flag: " + gejala.join("; "));
  if (prot && ht) merah.push("Proteinuria (≥ +1 atau rasio P/K ≥ 0,3) disertai hipertensi");
  if (n(d.trombosit) !== null && n(d.trombosit) < 100000) merah.push(`Trombosit ${n(d.trombosit)}/µL (< 100.000)`);
  if (n(d.kreat) !== null && n(d.kreat) > 1.1) merah.push(`Kreatinin serum ${n(d.kreat)} mg/dL (> 1,1)`);
  if ((n(d.sgot) !== null && n(d.sgot) >= 80) || (n(d.sgpt) !== null && n(d.sgpt) >= 80)) merah.push("SGOT/SGPT ≥ 2× batas atas normal (≥ 80 U/L)");
  if (lanjut && sflt !== null && sflt > 85) merah.push(`Rasio sFlt-1/PlGF ${sflt} (> 85: sangat tinggi)`);

  tinggi.forEach((x) => kuning.push("Faktor risiko tinggi: " + x));
  if (sedang.length >= 2) kuning.push(`${sedang.length} faktor risiko sedang: ${sedang.join("; ")}`);
  if (MAP_SENDIRI_KUNING && dini && map !== null && map >= 90 && sedang.length < 2) kuning.push(`MAP ${map.toFixed(1)} mmHg (≥ 90) pada usia kehamilan < 20 minggu`);
  if (komb) kuning.push("Skrining kombinasi trimester 1 abnormal (UtA-PI / PlGF / PAPP-A)");
  if (lanjut && sflt !== null && sflt > 38 && sflt <= 85) kuning.push(`Rasio sFlt-1/PlGF ${sflt} (> 38: risiko tinggi)`);

  if (sedang.length === 1 && !kuning.length && !merah.length) peringatan.push("1 faktor risiko sedang: belum memenuhi kriteria rujuk, pantau dan modifikasi faktor risiko: " + sedang[0]);
  if (n(d.djj) !== null && (n(d.djj) < 110 || n(d.djj) > 160)) peringatan.push(`DJJ ${n(d.djj)} x/menit di luar 110 sampai 160: evaluasi kesejahteraan janin`);
  if (lanjut && n(d.tfu) !== null && Math.abs(n(d.tfu) - gw) > 2) peringatan.push(`TFU ${n(d.tfu)} cm tidak sesuai usia kehamilan ${gw} minggu (selisih > 2 cm): pertimbangkan USG pertumbuhan janin (deteksi IUGR)`);
  if (d.edema) peringatan.push("Edema non-dependen (wajah/tangan): evaluasi kemungkinan preeklampsia");
  if (lanjut && prot && !ht) peringatan.push("Proteinuria tanpa hipertensi: konfirmasi (rasio protein/kreatinin atau 24 jam) dan rujuk dalam 48 jam sesuai alur PNPK");
  if (lv(d.protein) === 2) peringatan.push("Protein urin +1: PNPK menganjurkan konfirmasi dengan rasio protein/kreatinin atau pengumpulan 24 jam");

  const warna = merah.length ? "merah" : kuning.length ? "kuning" : "hijau";
  return { warna, alasan: warna === "merah" ? merah : warna === "kuning" ? kuning : [], merah, kuning, peringatan, sedang, tinggi, map, imt, krisis };
}
