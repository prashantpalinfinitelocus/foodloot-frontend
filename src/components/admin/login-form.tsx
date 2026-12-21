"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition, type FormEvent } from "react";

import { adminLoginAction } from "@/actions/admin/auth.actions";
import { ADMIN_ROUTES } from "@/constants/admin";

import { AdminButton } from "./button";
import { Field, TextInput } from "./form";

export function LoginForm() {
  const router = useRouter();
  const [error, setError] = useState<string>();
  const [pending, start] = useTransition();

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const email = String(form.get("email") ?? "");
    const password = String(form.get("password") ?? "");
    setError(undefined);
    start(async () => {
      const result = await adminLoginAction(email, password);
      if (!result.ok) return setError(result.error.message);
      router.replace(ADMIN_ROUTES.home);
      router.refresh();
    });
  };

  return (
    <form onSubmit={submit} className="flex flex-col gap-5" noValidate>
      <Field label="Work email" htmlFor="admin-email">
        <TextInput id="admin-email" name="email" type="email" autoComplete="username" placeholder="you@infinitelocus.com" required />
      </Field>
      <Field label="Password" htmlFor="admin-password" error={error}>
        <TextInput id="admin-password" name="password" type="password" autoComplete="current-password" required invalid={Boolean(error)} />
      </Field>
      <AdminButton type="submit" loading={pending} className="h-12">
        {pending ? "Logging in" : "Log in"}
      </AdminButton>
    </form>
  );
}
