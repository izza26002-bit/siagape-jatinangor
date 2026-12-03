import SkriningPasien from "@/components/SkriningPasien";

export default async function Page({ params }) {
  const { pasienId } = await params;
  return <SkriningPasien pasienId={pasienId} mode="nakes" />;
}
