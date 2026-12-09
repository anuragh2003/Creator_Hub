import type { ReactNode } from "react";

interface CardProps {
  children: ReactNode;
  className?: string;
  onClick?: () => void;
}

export default function Card({ children, className = "", onClick }: CardProps) {
  return (
    <div
      onClick={onClick}
      className={`rounded-2xl border border-[var(--line)] bg-[var(--surface)] text-[var(--ink)] shadow-sm ${
        onClick ? "cursor-pointer hover:shadow-md hover:border-[var(--brand)] transition-all" : ""
      } ${className}`}
    >
      {children}
    </div>
  );
}
