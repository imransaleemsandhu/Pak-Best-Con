"use client";

import { useCallback, useEffect, useRef, useState } from "react";

/**
 * Cloudflare Turnstile widget (explicit rendering). The token it produces is single-use: forms send it with the
 * request and call `reset()` afterwards so the next attempt gets a fresh token. Verification happens on the server
 * (src/lib/turnstile.ts); without NEXT_PUBLIC_TURNSTILE_SITE_KEY nothing renders (development only — production
 * servers refuse protected requests when the secret is missing).
 */
export const TURNSTILE_SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY ?? "";
export const turnstileEnabled = TURNSTILE_SITE_KEY.length > 0;

const SCRIPT_SRC = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";

interface TurnstileApi {
  render(el: HTMLElement, options: Record<string, unknown>): string;
  reset(id: string): void;
  remove(id: string): void;
}
declare global {
  interface Window {
    turnstile?: TurnstileApi;
  }
}

let scriptPromise: Promise<TurnstileApi> | null = null;
function loadScript(): Promise<TurnstileApi> {
  if (window.turnstile) return Promise.resolve(window.turnstile);
  scriptPromise ??= new Promise<TurnstileApi>((resolve, reject) => {
    const script = document.createElement("script");
    script.src = SCRIPT_SRC;
    script.async = true;
    script.defer = true;
    script.onload = () => (window.turnstile ? resolve(window.turnstile) : reject(new Error("turnstile missing")));
    script.onerror = () => {
      scriptPromise = null;
      reject(new Error("turnstile script failed"));
    };
    document.head.appendChild(script);
  });
  return scriptPromise;
}

interface Props {
  action: "login" | "register" | "password-reset" | "admin-login" | "enquiry";
  onToken(token: string | null): void;
  /** Changing this value discards the current token and fetches a new one (tokens are single-use). */
  resetSignal: number;
  className?: string;
}

export function Turnstile({ action, onToken, resetSignal, className }: Props) {
  const container = useRef<HTMLDivElement>(null);
  const widgetId = useRef<string | null>(null);
  const tokenCallback = useRef(onToken);
  useEffect(() => {
    tokenCallback.current = onToken;
  }, [onToken]);

  useEffect(() => {
    if (!turnstileEnabled || !container.current) return;
    let cancelled = false;
    loadScript()
      .then((api) => {
        if (cancelled || !container.current) return;
        widgetId.current = api.render(container.current, {
          sitekey: TURNSTILE_SITE_KEY,
          action,
          theme: "light",
          size: "flexible",
          appearance: "interaction-only",
          "refresh-expired": "auto",
          callback: (token: string) => tokenCallback.current(token),
          "expired-callback": () => tokenCallback.current(null),
          "error-callback": () => tokenCallback.current(null),
        });
      })
      .catch(() => tokenCallback.current(null));
    return () => {
      cancelled = true;
      if (widgetId.current && window.turnstile) window.turnstile.remove(widgetId.current);
      widgetId.current = null;
    };
  }, [action]);

  useEffect(() => {
    if (resetSignal === 0) return;
    tokenCallback.current(null);
    if (widgetId.current && window.turnstile) window.turnstile.reset(widgetId.current);
  }, [resetSignal]);

  if (!turnstileEnabled) return null;
  return <div ref={container} className={className} data-testid="turnstile" />;
}

/** Client-side message when a protected form is submitted before the widget produced a token. */
export const TURNSTILE_PENDING = "Please wait for the security check to finish, then try again.";

/**
 * Form helper: render `<Turnstile action=… {...gate.widget} />`, then on submit `const token = await gate.take()` —
 * it waits up to 15 s for the widget (a fast submit should not fail just because the check is still running).
 * `false` means no token arrived (show TURNSTILE_PENDING); otherwise send `token` (null when Turnstile is not
 * configured) and call `gate.reset()` once the server has answered.
 */
export function useTurnstileGate() {
  const token = useRef<string | null>(null);
  const waiters = useRef<Array<(t: string) => void>>([]);
  const [resetSignal, setResetSignal] = useState(0);

  const onToken = useCallback((t: string | null) => {
    token.current = t;
    if (t) for (const resolve of waiters.current.splice(0)) resolve(t);
  }, []);

  const take = useCallback(async (timeoutMs = 15_000): Promise<string | null | false> => {
    if (!turnstileEnabled) return null;
    if (token.current) return token.current;
    return new Promise<string | false>((resolve) => {
      const timer = window.setTimeout(() => {
        waiters.current = waiters.current.filter((w) => w !== done);
        resolve(false);
      }, timeoutMs);
      const done = (t: string) => {
        window.clearTimeout(timer);
        resolve(t);
      };
      waiters.current.push(done);
    });
  }, []);

  const reset = useCallback(() => {
    token.current = null;
    setResetSignal((n) => n + 1);
  }, []);
  return { widget: { onToken, resetSignal }, take, reset };
}
