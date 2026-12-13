"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Eye, EyeOff } from "lucide-react";
import { forwardRef, useState, type ComponentProps } from "react";
import { useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Field, FormMessage } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Turnstile, TURNSTILE_PENDING, useTurnstileGate } from "@/components/ui/turnstile";
import { adminLoginSchema, loginSchema, registerSchema, type LoginInput, type RegisterInput } from "@/lib/validation/auth";
import type { ActionResult } from "@/lib/errors";
import { adminLoginAction, loginAction, registerAction } from "./actions";

export const PasswordInput = forwardRef<HTMLInputElement, ComponentProps<"input">>(function PasswordInput(props, ref) {
  const [show, setShow] = useState(false);
  return (
    <Input
      ref={ref}
      type={show ? "text" : "password"}
      {...props}
      trailing={
        <button type="button" onClick={() => setShow((s) => !s)} className="pointer-events-auto -mr-1 flex size-9 items-center justify-center rounded-md text-muted hover:text-ink" aria-label={show ? "Hide password" : "Show password"} aria-pressed={show}>
          {show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
        </button>
      }
    />
  );
});

/** Applies server field errors to the form and returns the general message. */
function applyErrors(res: ActionResult<unknown>, setError: (k: never, e: { message: string }) => void): string | null {
  if (res.ok) return null;
  for (const [k, v] of Object.entries(res.fieldErrors ?? {})) setError(k as never, { message: v[0] ?? "" });
  return res.error;
}

export function LoginForm({ next, area = "CUSTOMER" }: { next?: string; area?: "CUSTOMER" | "ADMIN" }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const form = useForm<LoginInput>({ resolver: zodResolver(area === "ADMIN" ? adminLoginSchema : loginSchema), defaultValues: { email: "", password: "" } });
  const { register, handleSubmit, formState } = form;
  const gate = useTurnstileGate();
  const onSubmit = handleSubmit(async () => {
    setError(null);
    const token = await gate.take();
    if (token === false) return void setError(TURNSTILE_PENDING);
    const values = form.getValues();
    const res = area === "ADMIN" ? await adminLoginAction(values, token) : await loginAction(values, next, token);
    gate.reset();
    if (!res.ok) {
      setError(applyErrors(res, form.setError as never));
      form.resetField("password");
      return;
    }
    router.replace(res.data.redirectTo);
    router.refresh();
  });
  return (
    <form onSubmit={onSubmit} noValidate className="space-y-4">
      {error && <FormMessage>{error}</FormMessage>}
      <Field label={area === "ADMIN" ? "E-mail or username" : "E-mail"} required error={formState.errors.email?.message}>
        {area === "ADMIN" ? (
          <Input type="text" autoComplete="username" autoCapitalize="none" spellCheck={false} autoFocus {...register("email")} />
        ) : (
          <Input type="email" inputMode="email" autoComplete="email" autoFocus {...register("email")} />
        )}
      </Field>
      <Field label="Password" required error={formState.errors.password?.message}>
        <PasswordInput autoComplete="current-password" {...register("password")} />
      </Field>
      {area === "CUSTOMER" && (
        <div className="flex justify-end">
          <Link href="/forgot-password" className="text-sm font-semibold text-brand hover:underline">
            Forgot password?
          </Link>
        </div>
      )}
      <Turnstile action={area === "ADMIN" ? "admin-login" : "login"} {...gate.widget} />
      <Button type="submit" size="lg" block loading={formState.isSubmitting}>
        Sign in
      </Button>
    </form>
  );
}

export function RegisterForm({ next }: { next?: string }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const form = useForm<RegisterInput>({ resolver: zodResolver(registerSchema), defaultValues: { name: "", email: "", phone: "", password: "", confirmPassword: "" } });
  const { register, handleSubmit, formState } = form;
  const e = formState.errors;
  const gate = useTurnstileGate();
  const onSubmit = handleSubmit(async () => {
    setError(null);
    const token = await gate.take();
    if (token === false) return void setError(TURNSTILE_PENDING);
    const res = await registerAction(form.getValues(), next, token);
    gate.reset();
    if (!res.ok) return void setError(applyErrors(res, form.setError as never));
    router.replace(res.data.redirectTo);
    router.refresh();
  });
  return (
    <form onSubmit={onSubmit} noValidate className="space-y-4">
      {error && <FormMessage>{error}</FormMessage>}
      <Field label="Full name" required error={e.name?.message}>
        <Input autoComplete="name" autoFocus {...register("name")} />
      </Field>
      <Field label="E-mail" required error={e.email?.message}>
        <Input type="email" inputMode="email" autoComplete="email" {...register("email")} />
      </Field>
      <Field label="Mobile number" error={e.phone?.message} hint="Optional — helps us confirm orders. Phone numbers are not verified by SMS yet.">
        <Input type="tel" inputMode="tel" autoComplete="tel" placeholder="0300 1234567" {...register("phone")} />
      </Field>
      <Field label="Password" required error={e.password?.message} hint="At least 10 characters, including a letter and a number.">
        <PasswordInput autoComplete="new-password" {...register("password")} />
      </Field>
      <Field label="Confirm password" required error={e.confirmPassword?.message}>
        <PasswordInput autoComplete="new-password" {...register("confirmPassword")} />
      </Field>
      <Turnstile action="register" {...gate.widget} />
      <Button type="submit" size="lg" block loading={formState.isSubmitting}>
        Create account
      </Button>
      <p className="text-center text-xs text-muted">
        By creating an account you agree to our{" "}
        <Link href="/terms" className="underline">
          terms
        </Link>{" "}
        and{" "}
        <Link href="/privacy" className="underline">
          privacy policy
        </Link>
        .
      </p>
    </form>
  );
}
