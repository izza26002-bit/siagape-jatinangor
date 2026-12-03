// Pemetaan status rujukan di UI ke nilai kolom status_rs di database
export const STATUS_RS = {
  baru: ["Menunggu", "bg-[#fff1d6] text-[#7a5200]"],
  diterima: ["Diterima - Perlu Tindakan", "bg-[#fde4e4] text-[#a4161a]"],
  selesai: ["Selesai / Rujuk Balik", "bg-[#e3f4ea] text-[#1f7a4d]"],
};
export const labelRS = (s) => STATUS_RS[s]?.[0] || s;
export const kelasRS = (s) => STATUS_RS[s]?.[1] || "bg-[#eee] text-[#444]";
export const RISIKO = {
  tinggi: ["Tinggi", "bg-[#fde4e4] text-[#a4161a]"],
  sedang: ["Sedang", "bg-[#fff1d6] text-[#7a5200]"],
  rendah: ["Rendah", "bg-[#e3f4ea] text-[#1f7a4d]"],
};
export const hariIni = () => new Date().toLocaleDateString("sv-SE"); // YYYY-MM-DD zona waktu setempat
export const usiaMinggu = (h) => (h ? Math.max(0, Math.floor((Date.now() - new Date(h).getTime()) / (7 * 864e5))) : null);
export const fmtTgl = (t) => new Date(t + "T00:00:00").toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" });
export const selisihHari = (a, b) => Math.round((new Date(b + "T00:00:00") - new Date(a + "T00:00:00")) / 864e5);
export const Badge = ({ k, t }) => <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold ${k}`}>{t}</span>;
