"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { Badge, kelasRS, labelRS } from "@/lib/ui";

export default function IbuLive({ userId }) {
  const sb = useMemo(() => createClient(), []);
  const [ruj, setRuj] = useState(null);
  const [pesanBaru, setPesanBaru] = useState(false);

  const load = useCallback(async () => {
    const { data } = await sb.from("rujukan")
      .select("id,jenis,status_rs,catatan_rs,rs:faskes!tujuan_rs_id(nama)")
      .eq("pasien_id", userId).order("created_at", { ascending: false }).limit(1);
    setRuj(data?.[0] || null);
  }, [sb, userId]);

  useEffect(() => {
    load();
    const ch = sb.channel("ibu-" + userId)
      .on("postgres_changes", { event: "*", schema: "public", table: "rujukan", filter: `pasien_id=eq.${userId}` }, load)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "pesan_konsultasi", filter: `penerima_id=eq.${userId}` }, () => setPesanBaru(true))
      .subscribe();
    return () => { sb.removeChannel(ch); };
  }, [sb, userId, load]);

  return (
    <div className="space-y-3">
      {pesanBaru && (
        <Link href="/konsultasi" className="block rounded-lg bg-[#fff1d6] p-3 text-sm font-semibold text-[#7a5200]">Ada pesan baru dari tenaga kesehatan. Buka konsultasi →</Link>
      )}
      {ruj && (
        <section className="rounded-xl border border-[#e4dfe8] bg-white p-4">
          <h2 className="font-semibold">Status rujukan Anda</h2>
          <p className="mt-1 text-sm">{ruj.rs?.nama || "Rumah sakit"} · <Badge k={kelasRS(ruj.status_rs)} t={labelRS(ruj.status_rs)} /></p>
          {ruj.catatan_rs && <p className="mt-1 text-sm text-[#6c5d69]">Catatan rumah sakit: {ruj.catatan_rs}</p>}
          <p className="mt-1 text-xs text-[#6c5d69]">Diperbarui otomatis.</p>
        </section>
      )}
    </div>
  );
}
