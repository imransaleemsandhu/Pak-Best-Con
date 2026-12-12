const BASE = "http://same-origin.invalid";

/**
 * A redirect target from user input (e.g. `?next=`) is accepted only as a same-origin path. Browsers strip tabs and
 * newlines and treat "\" like "/", so "/\t/evil.com" or "/\\evil.com" would become "//evil.com" — anything with
 * whitespace, control characters or backslashes is refused, and the parsed URL must stay on this origin.
 */
export function safeRedirectPath(next: string | null | undefined, fallback: string): string {
  if (!next || next.length > 2048 || !next.startsWith("/") || next.startsWith("//")) return fallback;
  // eslint-disable-next-line no-control-regex
  if (/[\u0000-\u001f\u007f\s\\]/.test(next)) return fallback;
  try {
    const url = new URL(next, BASE);
    if (url.origin !== BASE) return fallback;
    return `${url.pathname}${url.search}${url.hash}`;
  } catch {
    return fallback;
  }
}
