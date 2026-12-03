import Link from "next/link";
import KiaViewer from "./KiaViewer";

const BAB = [
  ["1. Apa itu preeklampsia?", [
    "Komplikasi kehamilan berupa tekanan darah tinggi (≥ 140/90 mmHg) yang muncul setelah usia kehamilan 20 minggu, sering disertai protein dalam urin atau tanda gangguan organ lain (ginjal, hati, otak, trombosit).",
    "Bisa tanpa gejala di awal, tetapi dapat memburuk dengan cepat menjadi eklampsia (kejang) atau sindrom HELLP. Karena itu pemeriksaan kehamilan yang teratur sangat penting.",
    "Preeklampsia juga dapat muncul setelah melahirkan, sehingga pemantauan tidak berhenti saat bayi lahir.",
  ], "PNPK Hipertensi dalam Kehamilan 2026; artikel Ditjen Kesehatan Lanjutan"],
  ["2. Siapa yang berisiko?", [
    "Risiko tinggi (cukup salah satu): pernah preeklampsia, hipertensi kronis, diabetes, penyakit ginjal, penyakit autoimun/lupus, kehamilan kembar, sindrom antifosfolipid.",
    "Risiko sedang (bila ada 2 atau lebih): kehamilan pertama, usia ≥ 35 tahun, obesitas sebelum hamil, jarak kehamilan > 10 tahun, kehamilan dengan bayi tabung atau obat induksi ovulasi, pasangan baru, riwayat preeklampsia pada ibu atau saudara perempuan, tekanan darah atau protein urin yang sudah tinggi di awal.",
    "Ibu dengan 1 risiko tinggi atau 2 risiko sedang disarankan memeriksakan kehamilan, melahirkan, dan kontrol nifas di rumah sakit (rujuk terencana). Skrining dilakukan tenaga kesehatan; fitur skrining di aplikasi ini hanya membantu.",
  ], "Lembar Skrining Preeklampsia Buku KIA 2024; PNPK 2026"],
  ["3. Tanda bahaya yang harus segera diperiksakan", [
    "Nyeri kepala hebat, pandangan kabur, nyeri ulu hati atau perut kanan atas, mual muntah hebat, bengkak mendadak di wajah atau tangan, sesak napas, jumlah urin berkurang, gerakan janin berkurang (kurang dari 10 kali dalam 12 jam setelah minggu ke-24).",
    "Kejang, penurunan kesadaran, atau perdarahan: langsung ke IGD.",
    "Gambar tanda bahaya tiap trimester ada di Buku KIA (halaman 8, 17, dan 20 pada edisi yang kami baca).",
  ], "Buku KIA 2024; PNPK 2026; artikel Ditjen Kesehatan Lanjutan"],
  ["4. Yang dapat Ibu lakukan setiap hari", [
    "Periksa kehamilan sesuai jadwal; Buku KIA menganjurkan minimal 6 kali oleh dokter atau bidan (termasuk dengan dokter dan USG).",
    "Minum tablet tambah darah / multivitamin setiap hari sesuai anjuran dan bawa Buku KIA setiap kontrol.",
    "Makan bergizi seimbang: porsi kecil tapi sering, banyak sayur dan buah. Pola makan seperti DASH (sayur, buah, biji-bijian, susu rendah lemak) membantu tekanan darah. Hindari garam berlebihan; batas Buku KIA paling banyak 1 sendok teh per hari.",
    "Aktivitas fisik ringan sampai sedang (misalnya jalan cepat, senam hamil, yoga) bila tidak ada larangan dokter. Tanyakan ke dokter atau bidan jenis dan lamanya.",
    "Tidur cukup (malam paling sedikit 6 sampai 7 jam dan tidur siang 1 sampai 2 jam), kelola stres, dan minta dukungan suami atau keluarga.",
    "Tidak merokok, tidak terpapar asap rokok, dan tidak minum alkohol.",
    "Istirahat total di rumah tidak terbukti mencegah preeklampsia; jangan membatasi aktivitas tanpa saran dokter.",
  ], "Buku KIA 2024; PNPK 2026"],
  ["5. Obat dan suplemen pencegahan", [
    "Pada ibu berisiko tinggi, dokter dapat memberikan aspirin dosis rendah dan/atau kalsium. Aspirin paling efektif bila dimulai sebelum usia kehamilan 16 minggu.",
    "Jangan membeli atau meminum obat ini sendiri. Dosis, waktu, dan keamanannya ditentukan dokter berdasarkan kondisi Ibu. Jangan minum obat tanpa resep dokter selama hamil.",
  ], "PNPK 2026; Buku KIA 2024"],
  ["6. Pemeriksaan yang mungkin dilakukan", [
    "Pengukuran tekanan darah di setiap kunjungan (dengan alat dan cara yang benar: duduk tenang 5 menit, ukuran manset sesuai).",
    "Pemeriksaan protein urin, tes darah (trombosit, fungsi hati dan ginjal), serta USG untuk memantau pertumbuhan janin dan aliran darah plasenta.",
    "Ibu berisiko tinggi biasanya dikontrol lebih sering: tiap 2 minggu mulai usia kehamilan 20 minggu dan tiap minggu mulai 28 minggu, dengan USG pertumbuhan janin tiap 4 minggu.",
  ], "PNPK 2026; artikel Ditjen Kesehatan Lanjutan"],
  ["7. Bila sudah terdiagnosis dan setelah melahirkan", [
    "Penanganan bergantung pada berat penyakit dan usia kehamilan: pemantauan ketat, obat penurun tekanan darah, pencegah kejang, dan persalinan pada waktu yang tepat. Semua keputusan ini dibuat dokter.",
    "Kunjungan nifas pada 7 hari pertama setelah melahirkan, dan tetap waspada terhadap tanda bahaya sampai masa nifas selesai.",
    "Persiapkan persalinan sejak trimester kedua: tempat bersalin (rumah sakit bila berisiko), pendamping, biaya, kendaraan, dan donor darah (daftar periksa ada di Buku KIA).",
  ], "PNPK 2026; Buku KIA 2024"],
];

export default function EdukasiPage() {
  return (
    <main className="mx-auto max-w-3xl px-5 py-8">
      <Link href="/dashboard/ibu" className="text-sm font-semibold text-[#c2185b]">← Dasbor</Link>
      <h1 className="mt-2 text-2xl font-bold">Edukasi pencegahan preeklampsia</h1>
      <p className="mb-6 text-[#6c5d69]">Ringkasan dari PNPK Hipertensi dalam Kehamilan, Buku KIA 2024, dan artikel Kementerian Kesehatan.</p>

      <div className="mb-6 rounded-xl bg-[#fde4e4] p-4 text-[#a4161a]">
        <b>Ada tanda bahaya?</b> Segera ke puskesmas atau IGD. <Link href="/ibu/tanda-bahaya" className="font-bold underline">Catat pantauan mingguan</Link>
      </div>

      <div className="space-y-3">
        {BAB.map(([judul, poin, sumber], i) => (
          <details key={judul} open={i === 0} className="rounded-xl border border-[#e4dfe8] bg-white p-4">
            <summary className="cursor-pointer font-semibold">{judul}</summary>
            <ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-relaxed">{poin.map((x) => <li key={x}>{x}</li>)}</ul>
            <p className="mt-3 text-xs text-[#6c5d69]">Sumber: {sumber}</p>
          </details>
        ))}
      </div>

      <h2 className="mb-3 mt-10 text-lg font-bold">Dokumen resmi Buku KIA 2024</h2>
      <KiaViewer />

      <h2 className="mb-3 mt-10 text-lg font-bold">Video edukasi</h2>
      <div className="aspect-video overflow-hidden rounded-xl border border-[#e4dfe8]">
        <iframe className="size-full" src="https://www.youtube-nocookie.com/embed/ozXZRuphQ2E" title="Video edukasi preeklampsia"
          loading="lazy" allow="accelerometer; encrypted-media; picture-in-picture" allowFullScreen />
      </div>
      <p className="mt-1 text-xs text-[#6c5d69]">Jika video tidak tampil, <a className="underline" href="https://youtu.be/ozXZRuphQ2E" target="_blank" rel="noopener">buka di YouTube</a>.</p>

      <h2 className="mb-3 mt-10 text-lg font-bold">Bacaan lanjutan</h2>
      <ul className="space-y-2 text-sm">
        <li><a className="font-semibold text-[#c2185b] underline" target="_blank" rel="noopener" href="https://keslan.kemkes.go.id/view_artikel/4194/mengenal-preeklampsia">Mengenal Preeklampsia</a> (Ditjen Kesehatan Lanjutan, Kemenkes, 2025)</li>
        <li><a className="font-semibold text-[#c2185b] underline" target="_blank" rel="noopener" href="https://keslan.kemkes.go.id/view_artikel/3999/deteksi-dini-preeklamsia">Deteksi Dini Preeklamsia</a> (Ditjen Kesehatan Lanjutan, Kemenkes, 2025)</li>
      </ul>

      <p className="mt-10 text-xs text-[#6c5d69]">Materi ini bersifat edukasi umum, bukan pengganti pemeriksaan dan nasihat dokter atau bidan. Tata laksana preeklampsia, termasuk obat, harus selalu dikonsultasikan dengan dokter.</p>
    </main>
  );
}
