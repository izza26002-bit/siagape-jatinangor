import { fmtTgl } from "@/lib/ui";

// Template pesan pengingat kunjungan ANC (dipakai untuk notifikasi dalam aplikasi dan tautan WhatsApp)
export function templatePengingat({ nama, jadwal, late }) {
  const kepala = `Halo Ibu ${nama}, ini pengingat dari tenaga kesehatan SiagaPE.`;
  const isi = jadwal
    ? late
      ? ` Jadwal kontrol kehamilan Ibu pada ${fmtTgl(jadwal.tanggal_rencana)} (minggu ke-${jadwal.minggu_kehamilan ?? "-"}) belum terlaksana. Mohon segera datang ke fasilitas kesehatan atau hubungi kami untuk menjadwalkan ulang.`
      : ` Jadwal kontrol kehamilan Ibu: ${fmtTgl(jadwal.tanggal_rencana)} (minggu ke-${jadwal.minggu_kehamilan ?? "-"}). Jangan lupa membawa Buku KIA.`
    : " Mohon hubungi kami untuk menjadwalkan kontrol kehamilan Ibu.";
  return `${kepala}${isi} Bila ada sakit kepala berat, pandangan kabur, nyeri ulu hati, atau gerakan bayi berkurang, segera ke IGD tanpa menunggu jadwal.`;
}

export function waLink(no, teks) {
  const d = (no || "").replace(/\D/g, "");
  const n = d.startsWith("0") ? "62" + d.slice(1) : d;
  return `https://wa.me/${n}?text=${encodeURIComponent(teks)}`;
}
