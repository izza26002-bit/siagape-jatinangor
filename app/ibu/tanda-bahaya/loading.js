export default function Loading() {
  return (
    <main className="space-y-4 animate-pulse">
      <div className="h-4 w-24 rounded bg-[#f3d1df]" />
      <div className="h-8 w-64 rounded-lg bg-[#f3d1df]" />
      <div className="h-4 w-full max-w-md rounded bg-[#f8e6ee]" />
      <div className="mt-6 space-y-3 rounded-2xl border border-[#f3d1df] bg-white p-5">
        <div className="h-10 w-full rounded-lg bg-[#fdf2f6]" />
        <div className="h-10 w-full rounded-lg bg-[#fdf2f6]" />
        <div className="h-10 w-full rounded-lg bg-[#fdf2f6]" />
      </div>
    </main>
  );
}
