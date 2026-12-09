/**
 * Neutral branded panel for products without supplied photography.
 * Deliberately not a photo: we never borrow or fake product imagery.
 */
export function ProductImageFallback({ name, accent, label }: { name: string; accent: string; label?: string }) {
  const initials = name
    .split(/\s+/)
    .filter((w) => /^[A-Za-z]/.test(w))
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join("");
  return (
    <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 overflow-hidden bg-mist" role="img" aria-label={`${name} — photo coming soon`}>
      <div className="absolute inset-0 bg-grid opacity-70" aria-hidden />
      <div className="absolute -bottom-16 -right-16 size-48 rounded-full opacity-20 blur-2xl" style={{ background: accent }} aria-hidden />
      <span className="relative flex size-20 items-center justify-center rounded-2xl border border-line bg-white font-display text-2xl font-bold shadow-card" style={{ color: accent }}>
        {initials}
      </span>
      <span className="relative text-xs font-medium text-muted">{label ? `${label} · ` : ""}Photo coming soon</span>
    </div>
  );
}
