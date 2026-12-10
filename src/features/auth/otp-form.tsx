"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Field, FormMessage } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { otpCodeSchema, type OtpCodeInput } from "@/lib/validation/auth";
import { resendOtpAction, verifyOtpAction } from "./actions";

/** E-mail verification before the first session, customer or admin area. */
export type OtpFlow = "CUSTOMER" | "ADMIN";

const verify = (flow: OtpFlow, values: OtpCodeInput) => verifyOtpAction(flow, values);
const resendCode = (flow: OtpFlow) => resendOtpAction(flow);

function secondsUntil(iso: string): number {
  return Math.max(0, Math.ceil((new Date(iso).getTime() - Date.now()) / 1000));
}

/** E-mail OTP entry: 6-digit code, verify, and resend with a visible cooldown. All rules are enforced on the server. */
export function OtpForm({ flow, resendAvailableAt }: { flow: OtpFlow; resendAvailableAt: string }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [resendAt, setResendAt] = useState(resendAvailableAt);
  const [wait, setWait] = useState(() => secondsUntil(resendAvailableAt));
  const [resending, setResending] = useState(false);
  const form = useForm<OtpCodeInput>({ resolver: zodResolver(otpCodeSchema), defaultValues: { code: "" } });
  const { register, handleSubmit, formState } = form;

  useEffect(() => {
    const id = window.setInterval(() => setWait(secondsUntil(resendAt)), 1000);
    return () => window.clearInterval(id);
  }, [resendAt]);

  const onSubmit = handleSubmit(async (values) => {
    setError(null);
    setNotice(null);
    const res = await verify(flow, values);
    if (!res.ok) {
      setError(res.error);
      form.resetField("code");
      form.setFocus("code");
      return;
    }
    router.replace(res.data.redirectTo);
    router.refresh();
  });

  async function resend() {
    setError(null);
    setNotice(null);
    setResending(true);
    const res = await resendCode(flow);
    setResending(false);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    setNotice(res.message ?? "A new code has been sent.");
    const next = new Date(Date.now() + 60_000).toISOString();
    setResendAt(next);
    setWait(secondsUntil(next));
    form.resetField("code");
    form.setFocus("code");
  }

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-4">
      {error && <FormMessage>{error}</FormMessage>}
      {notice && <FormMessage tone="success">{notice}</FormMessage>}
      <Field label="Verification code" required error={formState.errors.code?.message} hint="6 digits, valid for 5 minutes.">
        <Input
          type="text"
          inputMode="numeric"
          autoComplete="one-time-code"
          pattern="[0-9 ]*"
          maxLength={7}
          autoFocus
          spellCheck={false}
          className="font-mono text-lg tracking-[0.3em]"
          {...register("code")}
        />
      </Field>
      <Button type="submit" size="lg" block loading={formState.isSubmitting}>
        Verify e-mail
      </Button>
      <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-ink-soft">
        <span>Didn&apos;t get it? Check spam, or</span>
        <Button type="button" variant="ghost" onClick={resend} disabled={wait > 0 || resending} loading={resending} aria-live="polite">
          {wait > 0 ? `Resend code in ${wait}s` : "Resend code"}
        </Button>
      </div>
    </form>
  );
}
