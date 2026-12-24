import Horizon from "@/components/Horizon";

export default function Loading() {
  return (
    <main className="loading-screen" role="status">
      <Horizon />
      <p>Loading portfolio…</p>
    </main>
  );
}
