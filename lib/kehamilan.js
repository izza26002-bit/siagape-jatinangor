// File: lib/kehamilan.js

export function hitungProgresKehamilan(hphtString) {
  if (!hphtString) return null;

  const hpht = new Date(hphtString);
  const hariIni = new Date();
  
  // Reset jam ke 00:00:00 agar akurat per hari
  hpht.setHours(0, 0, 0, 0);
  hariIni.setHours(0, 0, 0, 0);

  const selisihMs = hariIni.getTime() - hpht.getTime();
  const totalHari = Math.floor(selisihMs / (1000 * 60 * 60 * 24));

  if (totalHari < 0) return null;

  const minggu = Math.floor(totalHari / 7);
  const hari = totalHari % 7;

  // Hitung HPL (Rumus Naegele: HPHT + 280 hari)
  const hpl = new Date(hpht);
  hpl.setDate(hpl.getDate() + 280);

  // Persentase kehamilan (maksimal 40 minggu = 280 hari)
  const persen = Math.min(100, Math.max(0, Math.round((totalHari / 280) * 100)));

  // Tentukan Trimester
  let trimester = 1;
  if (minggu >= 28) trimester = 3;
  else if (minggu >= 14) trimester = 2;

  // Data perbandingan ukuran & perkembangan janin per rentang minggu
  const infoJanin = getInfoPerkembangan(minggu);

  return {
    minggu,
    hari,
    totalHari,
    persen,
    trimester,
    hplFormatted: hpl.toLocaleDateString("id-ID", {
      day: "numeric",
      month: "long",
      year: "numeric",
    }),
    ...infoJanin,
  };
}

function getInfoPerkembangan(minggu) {
  if (minggu <= 4) {
    return {
      ukuran: "Biji Wijen",
      ikon: "🌱",
      panjang: "± 0,2 cm",
      berat: "< 1 gram",
      deskripsi: "Embrio mulai menempel kuat di dinding rahim dan kantung ketuban mulai terbentuk.",
    };
  }
  if (minggu <= 8) {
    return {
      ukuran: "Buah Raspberry",
      ikon: "🫐",
      panjang: "± 1,6 cm",
      berat: "± 1 gram",
      deskripsi: "Jantung kecil janin mulai berdetak teratur dan bakal lengan serta kaki mulai muncul.",
    };
  }
  if (minggu <= 12) {
    return {
      ukuran: "Jeruk Nipis",
      ikon: "🍋",
      panjang: "± 5,4 cm",
      berat: "± 14 gram",
      deskripsi: "Organ vital mulai terbentuk sempurna dan jari-jari tangan serta kaki sudah terpisah.",
    };
  }
  if (minggu <= 16) {
    return {
      ukuran: "Buah Alpukat",
      ikon: "🥑",
      panjang: "± 11,6 cm",
      berat: "± 100 gram",
      deskripsi: "Janin mulai bisa menggerakkan otot wajah, mengisap jempol, dan tulang mulai mengeras.",
    };
  }
  if (minggu <= 20) {
    return {
      ukuran: "Buah Pisang",
      ikon: "🍌",
      panjang: "± 25 cm",
      berat: "± 300 gram",
      deskripsi: "Gerakan janin mulai terasa jelas oleh Ibu dan indra pendengaran mulai berkembang.",
    };
  }
  if (minggu <= 24) {
    return {
      ukuran: "Bonggol Jagung",
      ikon: "🌽",
      panjang: "± 30 cm",
      berat: "± 600 gram",
      deskripsi: "Paru-paru janin mulai memproduksi surfaktan dan pola tidur janin mulai terbentuk.",
    };
  }
  if (minggu <= 28) {
    return {
      ukuran: "Terong Ungu",
      ikon: "🍆",
      panjang: "± 37 cm",
      berat: "± 1 kg",
      deskripsi: "Mata janin sudah bisa membuka dan berkedip, serta merespons suara dari luar perut.",
    };
  }
  if (minggu <= 32) {
    return {
      ukuran: "Buah Kelapa",
      ikon: "🥥",
      panjang: "± 42 cm",
      berat: "± 1,7 kg",
      deskripsi: "Lapisan lemak di bawah kulit bertambah untuk menjaga suhu tubuh janin tetap hangat.",
    };
  }
  if (minggu <= 36) {
    return {
      ukuran: "Buah Melon",
      ikon: "🍈",
      panjang: "± 47 cm",
      berat: "± 2,6 kg",
      deskripsi: "Kepala janin mulai turun ke arah panggul dan sistem pencernaan siap bekerja.",
    };
  }
  return {
    ukuran: "Buah Semangka",
    ikon: "🍉",
    panjang: "± 51 cm",
    berat: "± 3,3 kg",
    deskripsi: "Janin sudah matang sempurna dan siap lahir ke dunia kapan saja. Tetap pantau tanda persalinan!",
  };
}
