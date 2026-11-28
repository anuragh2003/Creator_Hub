import { forwardRef, useState } from "react";
import type { InputHTMLAttributes } from "react";
import { Eye, EyeOff } from "lucide-react";
import type { LucideIcon } from "lucide-react";

interface AuthInputProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  error?: string;
  hint?: string;
  icon?: LucideIcon;
}

const AuthInput = forwardRef<HTMLInputElement, AuthInputProps>(
  ({ label, error, hint, icon: Icon, type = "text", className = "", id, ...props }, ref) => {
    const [passwordVisible, setPasswordVisible] = useState(false);
    const inputId = id ?? label.toLowerCase().replace(/[^a-z0-9]+/g, "-");
    const isPassword = type === "password";
    const inputType = isPassword && passwordVisible ? "text" : type;
    const descriptionId = `${inputId}-description`;

    return (
      <div className="auth-field">
        <label className="auth-label" htmlFor={inputId}>{label}</label>
        <div className={`auth-input-wrap ${error ? "has-error" : ""}`}>
          {Icon && <Icon aria-hidden="true" className="auth-input-icon" size={18} />}
          <input
            ref={ref}
            id={inputId}
            type={inputType}
            className={`auth-input ${Icon ? "has-icon" : ""} ${isPassword ? "has-toggle" : ""} ${className}`}
            aria-invalid={Boolean(error)}
            aria-describedby={error || hint ? descriptionId : undefined}
            {...props}
          />
          {isPassword && (
            <button
              type="button"
              className="password-toggle"
              onClick={() => setPasswordVisible((visible) => !visible)}
              aria-label={passwordVisible ? "Hide password" : "Show password"}
              aria-pressed={passwordVisible}
            >
              {passwordVisible ? <EyeOff size={17} /> : <Eye size={17} />}
            </button>
          )}
        </div>
        {(error || hint) && (
          <p
            id={descriptionId}
            className={`auth-field-note ${error ? "is-error" : ""}`}
            role={error ? "alert" : undefined}
          >
            {error || hint}
          </p>
        )}
      </div>
    );
  }
);

AuthInput.displayName = "AuthInput";
export default AuthInput;
