import type { ButtonHTMLAttributes, ReactNode } from "react";
import Loader from "../common/Loader";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "outline" | "ghost" | "danger";
  size?: "sm" | "md" | "lg";
  isLoading?: boolean;
  children: ReactNode;
}

const variantClasses = {
  primary: "bg-[var(--brand-action)] text-[var(--brand-action-text)] hover:bg-[var(--brand-action-hover)] focus:ring-[var(--brand)]",
  secondary: "bg-indigo-600 text-white hover:bg-indigo-700 focus:ring-indigo-500",
  outline: "border border-[var(--brand)] text-[var(--brand)] hover:bg-[var(--brand-wash)] focus:ring-[var(--brand)]",
  ghost: "text-[var(--muted)] hover:bg-[var(--brand-wash)] hover:text-[var(--brand)] focus:ring-[var(--brand)]",
  danger: "bg-[var(--danger-action)] text-white hover:bg-[var(--danger-action-hover)] focus:ring-[var(--danger)]",
};

const sizeClasses = {
  sm: "px-3 py-1.5 text-sm",
  md: "px-4 py-2 text-sm",
  lg: "px-6 py-3 text-base",
};

export default function Button({
  variant = "primary",
  size = "md",
  isLoading = false,
  children,
  className = "",
  disabled,
  ...props
}: ButtonProps) {
  return (
    <button
      className={`inline-flex items-center justify-center gap-2 font-medium rounded-xl transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-[var(--paper)] disabled:opacity-60 disabled:cursor-not-allowed ${variantClasses[variant]} ${sizeClasses[size]} ${className}`}
      disabled={disabled || isLoading}
      {...props}
    >
      {isLoading && <Loader size="sm" />}
      {children}
    </button>
  );
}
