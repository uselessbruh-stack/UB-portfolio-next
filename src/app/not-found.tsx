import Link from "next/link";
export default function NotFound() {
  return (
    <main className="loading-screen">
      <p className="eyebrow">404 · Lost in orbit</p>
      <h1>Nothing in this corner of space.</h1>
      <Link className="button primary" href="/">
        Back to the portfolio
      </Link>
    </main>
  );
}
