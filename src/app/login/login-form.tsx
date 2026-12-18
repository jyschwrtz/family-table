"use client";

import { useActionState } from "react";
import { ArrowRight } from "lucide-react";
import { signIn } from "@/app/login/actions";

export default function LoginForm() {
  const [state, formAction, pending] = useActionState(signIn, {});

  return (
    <form className="login-form" action={formAction}>
      <label className="form-field">
        <span>Email address</span>
        <input
          autoComplete="email"
          name="email"
          required
          type="email"
          placeholder="you@example.com"
        />
      </label>
      <label className="form-field">
        <span>Password</span>
        <input
          autoComplete="current-password"
          name="password"
          required
          type="password"
          placeholder="Your password"
        />
      </label>
      {state.error && (
        <p className="form-feedback is-error" role="alert">
          {state.error}
        </p>
      )}
      <button className="primary-button login-submit" disabled={pending} type="submit">
        <span>{pending ? "Signing in…" : "Sign in to your table"}</span>
        {!pending && <ArrowRight size={17} aria-hidden="true" />}
      </button>
    </form>
  );
}
