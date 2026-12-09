export default function Footer() {
  return (
    <footer className="mt-auto border-t border-[var(--line)] bg-[var(--surface)] py-8 text-[var(--muted)]">
      <div className="mx-auto max-w-6xl px-6 text-center text-sm">
        <p>© {new Date().getFullYear()} Creators Hub. Built with care by the team.</p>
      </div>
    </footer>
  );
}
