"use client";

import { useActionState } from "react";
import type { AuthState } from "@/lib/auth/actions";

type Props = {
  action: (previous: AuthState, form: FormData) => Promise<AuthState>;
  submitLabel: string;
  passwordAutoComplete: "current-password" | "new-password";
  passwordHint?: string;
};

export function AuthForm({ action, submitLabel, passwordAutoComplete, passwordHint }: Props) {
  const [state, submit, pending] = useActionState(action, {});

  return (
    <form action={submit} className="stack">
      <label className="field">
        الإيميل
        <input name="email" type="email" dir="ltr" autoComplete="email" required defaultValue={state.email} />
      </label>
      <label className="field">
        كلمة السر
        <input
          name="password"
          type="password"
          dir="ltr"
          autoComplete={passwordAutoComplete}
          required
          aria-describedby={passwordHint && "password-hint"}
        />
        {passwordHint && (
          <span id="password-hint" className="hint">
            {passwordHint}
          </span>
        )}
      </label>
      {state.error && (
        <p className="error" role="alert">
          {state.error}
        </p>
      )}
      <button className="button" disabled={pending}>
        {pending ? "لحظة..." : submitLabel}
      </button>
    </form>
  );
}
