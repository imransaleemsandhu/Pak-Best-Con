/**
 * Quiet placeholder for products without supplied photography: the product name on the neutral photo tile.
 * Deliberately not a picture: we never borrow or fake product imagery. (`accent` is accepted for API compatibility
 * but not shown: company colours are not used as decoration in the storefront.)
 */
export function ProductImageFallback({ name, label }: { name: string; accent?: string; label?: string }) {
  return (
    <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-tile p-6 text-center" role="img" aria-label={`${name}, photo coming soon`}>
      <span className="line-clamp-3 max-w-[16ch] text-base font-semibold leading-snug text-ink-soft">{name}</span>
      <span className="text-xs text-muted">{label ? `${label} · ` : ""}Photo coming soon</span>
    </div>
  );
}
