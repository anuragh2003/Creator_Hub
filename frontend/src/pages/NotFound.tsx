import { Link } from "react-router-dom";

export default function NotFound() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-[var(--paper)] p-6 text-[var(--ink)]">
      <div className="text-center max-w-md">
        <div className="mb-4 text-8xl font-black text-[var(--brand)]">404</div>
        <h1 className="mb-2 text-2xl font-bold text-[var(--ink)]">Page Not Found</h1>
        <p className="mb-8 text-[var(--muted)]">
          The requested page does not exist or has been moved.
        </p>
        <Link
          to="/"
          className="inline-block rounded-xl bg-[var(--brand-action)] px-6 py-3 font-medium text-[var(--brand-action-text)] transition-colors hover:bg-[var(--brand-action-hover)]"
        >
          Return Home
        </Link>
      </div>
    </div>
  );
}
