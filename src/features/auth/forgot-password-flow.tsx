"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useForm, type FieldValues, type Path, type UseFormSetError } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Field, FormMessage } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Turnstile, TURNSTILE_PENDING, useTurnstileGate } from "@/components/ui/turnstile";
import { generateOtpSchema, newPasswordSchema, otpCodeSchema, type NewPasswordInput, type OtpCodeInput } from "@/lib/validation/auth";
import { PasswordInput } from "./auth-forms";

/**
 * Forgot password in two dialogs on the existing page:
 *   e-mail → POST /api/auth/generate-otp → dialog 1 "Verify Your Email" (6-digit code, 60 s resend countdown)
 *   → POST /api/auth/verify-otp → dialog 2 "Reset Your Password" → POST /api/auth/reset-password → /login.
 * The password dialog opens only after the server verified the code and issued a single-use reset authorization;
 * every rule (expiry, attempts, cooldown, single use) is enforced on the server.
 */

type ApiResult = { success: boolean; message: string; code?: string; fieldErrors?: Record<string, string[]>; [key: string]: unknown };

async function postJson(url: string, body: unknown): Promise<ApiResult> {
  try {
    const res = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    const data = (await res.json().catch(() => null)) as ApiResult | null;
    return data ?? { success: false, message: "Something went wrong. Please try again." };
  } catch {
    return { success: false, message: "Could not reach the server. Check your internet connection and try again." };
  }
}

function applyFieldErrors<T extends FieldValues>(result: ApiResult, setError: UseFormSetError<T>, map: Record<string, Path<T>>) {
  for (const [key, messages] of Object.entries(result.fieldErrors ?? {})) {
    const field = map[key];
    if (field && messages[0]) setError(field, { message: messages[0] });
  }
}

const RESEND_SECONDS = 60;

interface Challenge {
  email: string;
  otpId: string;
  maskedEmail: string;
  expiresInMinutes: number;
}

export function ForgotPasswordFlow() {
  const router = useRouter();
  const [challenge, setChallenge] = useState<Challenge | null>(null);
  const [resetToken, setResetToken] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const form = useForm<{ email: string }>({ resolver: zodResolver(generateOtpSchema), defaultValues: { email: "" } });
  const gate = useTurnstileGate();

  const onSubmit = form.handleSubmit(async ({ email }) => {
    setError(null);
    const turnstileToken = await gate.take();
    if (turnstileToken === false) return void setError(TURNSTILE_PENDING);
    const res = await postJson("/api/auth/generate-otp", { email, turnstileToken });
    gate.reset();
    if (!res.success) {
      applyFieldErrors(res, form.setError, { email: "email" });
      return void setError(res.message);
    }
    setResetToken(null);
    setChallenge({ email, otpId: String(res.otpId), maskedEmail: String(res.maskedEmail), expiresInMinutes: Number(res.expiresInMinutes) });
  });

  return (
    <>
      <form onSubmit={onSubmit} noValidate className="space-y-4">
        {error && <FormMessage>{error}</FormMessage>}
        <Field label="E-mail" required error={form.formState.errors.email?.message}>
          <Input type="email" inputMode="email" autoComplete="email" autoFocus {...form.register("email")} />
        </Field>
        <Turnstile action="password-reset" {...gate.widget} />
        <Button type="submit" size="lg" block loading={form.formState.isSubmitting}>
          Send verification code
        </Button>
      </form>

      <Dialog open={Boolean(challenge) && !resetToken} onOpenChange={(open) => !open && setChallenge(null)}>
        {challenge && !resetToken && (
          <DialogContent title="Verify Your Email" description="We have sent a verification code to your email address." size="sm">
            <VerifyOtpStep
              challenge={challenge}
              onResent={(next) => setChallenge(next)}
              onVerified={(token) => setResetToken(token)}
            />
          </DialogContent>
        )}
      </Dialog>

      <Dialog
        open={Boolean(challenge && resetToken)}
        onOpenChange={(open) => {
          if (!open) {
            setResetToken(null);
            setChallenge(null);
          }
        }}
      >
        {challenge && resetToken && (
          <DialogContent title="Reset Your Password" description={`Choose a new password for ${challenge.maskedEmail}.`} size="sm">
            <ResetPasswordStep
              challenge={challenge}
              resetToken={resetToken}
              onCancel={() => {
                setResetToken(null);
                setChallenge(null);
              }}
              onDone={() => {
                setResetToken(null);
                setChallenge(null);
                router.replace("/login?reset=1");
              }}
            />
          </DialogContent>
        )}
      </Dialog>
    </>
  );
}

function VerifyOtpStep({ challenge, onResent, onVerified }: { challenge: Challenge; onResent: (c: Challenge) => void; onVerified: (resetToken: string) => void }) {
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [resendAt, setResendAt] = useState(() => Date.now() + RESEND_SECONDS * 1000);
  const [secondsLeft, setSecondsLeft] = useState(RESEND_SECONDS);
  const [resending, setResending] = useState(false);
  const form = useForm<OtpCodeInput>({ resolver: zodResolver(otpCodeSchema), defaultValues: { code: "" } });
  const gate = useTurnstileGate();

  // Resend cooldown (the server enforces it too). Counts down to a deadline, so it stays correct in throttled
  // background tabs; the interval stops at zero and is cleared when the dialog closes or the code is resent.
  useEffect(() => {
    const id = window.setInterval(() => {
      const left = Math.max(0, Math.ceil((resendAt - Date.now()) / 1000));
      setSecondsLeft(left);
      if (left === 0) window.clearInterval(id);
    }, 1000);
    return () => window.clearInterval(id);
  }, [resendAt]);

  const onSubmit = form.handleSubmit(async ({ code }) => {
    setError(null);
    setNotice(null);
    const res = await postJson("/api/auth/verify-otp", { otpId: challenge.otpId, otp: code });
    if (!res.success) {
      setError(res.message);
      form.resetField("code");
      form.setFocus("code");
      return;
    }
    onVerified(String(res.resetToken));
  });

  async function resend() {
    setError(null);
    setNotice(null);
    const turnstileToken = await gate.take();
    if (turnstileToken === false) return void setError(TURNSTILE_PENDING);
    setResending(true);
    const res = await postJson("/api/auth/generate-otp", { email: challenge.email, turnstileToken });
    gate.reset();
    setResending(false);
    if (!res.success) return void setError(res.message);
    onResent({ ...challenge, otpId: String(res.otpId), expiresInMinutes: Number(res.expiresInMinutes) });
    setNotice("A new code has been sent. Earlier codes no longer work.");
    setResendAt(Date.now() + RESEND_SECONDS * 1000);
    setSecondsLeft(RESEND_SECONDS);
    form.resetField("code");
    form.setFocus("code");
  }

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-4">
      <p className="text-sm text-ink-soft">
        If an account uses <strong className="font-semibold text-ink">{challenge.maskedEmail}</strong>, the 6-digit code is on its way. It expires in{" "}
        {challenge.expiresInMinutes} minutes.
      </p>
      {error && <FormMessage>{error}</FormMessage>}
      {notice && <FormMessage tone="success">{notice}</FormMessage>}
      <Field label="Verification code" required error={form.formState.errors.code?.message} hint="Enter the 6 digits from the e-mail.">
        <Input
          type="text"
          inputMode="numeric"
          autoComplete="one-time-code"
          pattern="[0-9 ]*"
          maxLength={7}
          autoFocus
          spellCheck={false}
          className="font-mono text-lg tracking-[0.3em]"
          {...form.register("code")}
        />
      </Field>
      <Turnstile action="password-reset" {...gate.widget} />
      <Button type="submit" size="lg" block loading={form.formState.isSubmitting}>
        Verify OTP
      </Button>
      <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-ink-soft">
        <span>Didn&apos;t get it? Check spam, or</span>
        <Button type="button" variant="ghost" onClick={resend} disabled={secondsLeft > 0 || resending || form.formState.isSubmitting} loading={resending}>
          <span aria-live="polite">{secondsLeft > 0 ? `Resend OTP in ${secondsLeft} seconds` : "Resend OTP"}</span>
        </Button>
      </div>
    </form>
  );
}

function ResetPasswordStep({ challenge, resetToken, onCancel, onDone }: { challenge: Challenge; resetToken: string; onCancel: () => void; onDone: () => void }) {
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);
  const form = useForm<NewPasswordInput>({ resolver: zodResolver(newPasswordSchema), defaultValues: { newPassword: "", confirmPassword: "" } });
  const e = form.formState.errors;

  const onSubmit = form.handleSubmit(async (values) => {
    setError(null);
    const res = await postJson("/api/auth/reset-password", { email: challenge.email, otpId: challenge.otpId, resetToken, ...values });
    if (!res.success) {
      applyFieldErrors(res, form.setError, { newPassword: "newPassword", confirmPassword: "confirmPassword" });
      return void setError(res.message);
    }
    // Show the confirmation, then close the dialog and go to sign in.
    setDone(`${res.message}. Redirecting to sign in…`);
    window.setTimeout(onDone, 1500);
  });

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-4">
      {error && <FormMessage>{error}</FormMessage>}
      {done && <FormMessage tone="success">{done}</FormMessage>}
      <Field label="New Password" required error={e.newPassword?.message} hint="At least 10 characters, including a letter and a number.">
        <PasswordInput autoComplete="new-password" autoFocus {...form.register("newPassword")} />
      </Field>
      <Field label="Confirm New Password" required error={e.confirmPassword?.message}>
        <PasswordInput autoComplete="new-password" {...form.register("confirmPassword")} />
      </Field>
      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <Button type="button" variant="secondary" onClick={onCancel} disabled={form.formState.isSubmitting || Boolean(done)}>
          Cancel
        </Button>
        <Button type="submit" loading={form.formState.isSubmitting} disabled={Boolean(done)}>
          Reset Password
        </Button>
      </div>
    </form>
  );
}
