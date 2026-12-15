import Link from "next/link";

export default function NotFound() {
  return (
    <main className="wrap flex min-h-svh flex-col items-start justify-center gap-(--sp-5)">
      <p className="t-mono text-faint">404</p>
      <h1 className="t-display-l">Nothing here.</h1>
      <p className="handwritten -rotate-2 text-xl">wrong turn, happens to the best of us</p>
      <Link href="/" className="btn t-label mt-(--sp-4)" data-variant="outline">
        <span className="btn-face">Back home</span>
        <span className="btn-wipe" aria-hidden="true">
          Back home
        </span>
      </Link>
    </main>
  );
}
