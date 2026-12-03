"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { Badge, kelasRS, labelRS } from "@/lib/ui";
import { AvatarRS } from "@/components/ilustrasi";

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

  if (!pesanBaru && !ruj) return null;
  return (
    <div className="space-y-3">
      {pesanBaru && (
        <Link href="/konsultasi" className="sp-masuk flex items-center gap-2 rounded-2xl bg-[#fff1d6] p-3 text-sm font-bold text-[#7a5200]">
          <span className="size-2.5 animate-pulse rounded-full bg-[#c2185b]" />Ada pesan baru dari tenaga kesehatan. Buka →</Link>
      )}
      {ruj && (
        <section className="sp-masuk flex gap-3 rounded-3xl bg-white p-4 shadow-sm">
          <AvatarRS className="size-12 shrink-0" />
          <div className="min-w-0">
            <p className="text-xs font-bold text-[#7a6573]">Status rujukan Anda</p>
            <p className="font-extrabold">{ruj.rs?.nama || "Rumah sakit"}</p>
            <p className="mt-1"><Badge k={kelasRS(ruj.status_rs)} t={labelRS(ruj.status_rs)} /> {ruj.jenis === "emergensi" && <Badge k="bg-[#b3141a] text-white" t="Emergensi" />}</p>
            {ruj.catatan_rs && <p className="mt-1 text-sm text-[#6c5d69]">Catatan RS: {ruj.catatan_rs}</p>}
            <p className="mt-1 text-[11px] text-[#9a8794]">Diperbarui otomatis.</p>
          </div>
        </section>
      )}
    </div>
  );
}
