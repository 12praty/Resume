import { cn } from "@/lib/cn";

export type Strength = "empty" | "weak" | "fair" | "strong";

export function scorePassword(value: string): Strength {
  if (!value) return "empty";
  let score = 0;
  if (value.length >= 8) score += 1;
  if (value.length >= 12) score += 1;
  if (/[A-Z]/.test(value) && /[a-z]/.test(value)) score += 1;
  if (/\d/.test(value)) score += 1;
  if (/[^A-Za-z0-9]/.test(value)) score += 1;
  if (score <= 2) return "weak";
  if (score <= 3) return "fair";
  return "strong";
}

const labels: Record<Strength, string> = {
  empty: "Use 8+ characters with mixed case, numbers, and symbols",
  weak: "Weak — try a longer password with mixed case",
  fair: "Fair — add numbers or symbols",
  strong: "Strong password"
};

export function PasswordStrength({ value }: { value: string }) {
  const strength = scorePassword(value);
  const filled =
    strength === "empty" ? 0 : strength === "weak" ? 1 : strength === "fair" ? 2 : 3;

  return (
    <div className="mt-2 space-y-1.5">
      <div className="flex gap-1">
        {[0, 1, 2].map((i) => (
          <span
            key={i}
            className={cn(
              "h-1 flex-1 rounded-full transition-colors",
              i < filled
                ? strength === "weak"
                  ? "bg-[var(--error)]"
                  : strength === "fair"
                    ? "bg-[var(--warning)]"
                    : "bg-[var(--success)]"
                : "bg-surface-3"
            )}
          />
        ))}
      </div>
      <p
        className={cn(
          "text-[11px]",
          strength === "weak" && "text-[var(--error)]",
          strength === "fair" && "text-[var(--warning)]",
          strength === "strong" && "text-[var(--success)]",
          strength === "empty" && "text-fg-subtle"
        )}
      >
        {labels[strength]}
      </p>
    </div>
  );
}
