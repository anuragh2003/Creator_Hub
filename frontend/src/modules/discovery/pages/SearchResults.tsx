import { useSearchParams } from "react-router-dom";

export default function SearchResults() {
  const [searchParams] = useSearchParams();
  const query = searchParams.get("q") ?? "";

  return (
    <div>
      <h1 className="mb-6 text-2xl font-bold text-[var(--ink)]">
        Search results for <span className="text-[var(--brand)]">&quot;{query}&quot;</span>
      </h1>
      <p className="text-[var(--muted)]">
        Search and discovery features are being developed by Member 3.
      </p>
    </div>
  );
}
