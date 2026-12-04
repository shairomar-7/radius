"use client";

import { useActionState, useRef } from "react";
import { login } from "../actions";

export default function LoginForm({ demoEmail, demoPassword }: { demoEmail: string; demoPassword: string }) {
  const [state, action, pending] = useActionState(login, undefined);
  const formRef = useRef<HTMLFormElement>(null);

  const useDemo = () => {
    const f = formRef.current;
    if (!f) return;
    (f.elements.namedItem("email") as HTMLInputElement).value = demoEmail;
    (f.elements.namedItem("password") as HTMLInputElement).value = demoPassword;
    f.requestSubmit();
  };

  return (
    <main className="screen-content login-screen">
      <div className="wordmark login-wordmark">
        <span className="logo-mark">R</span>radius
      </div>
      <section className="intro login-intro">
        <p className="overline">Your neighborhood, your people</p>
        <h1>
          Welcome
          <br />
          <em>back.</em>
        </h1>
        <p>Small groups that already meet every week, right around the corner.</p>
      </section>

      <form ref={formRef} action={action} className="login-form">
        <label className="field">
          <span>Email</span>
          <input name="email" type="email" autoComplete="email" required defaultValue={state?.email ?? ""} placeholder="you@example.com" />
        </label>
        <label className="field">
          <span>Password</span>
          <input name="password" type="password" autoComplete="current-password" required placeholder="••••••••" />
        </label>
        {state?.error && (
          <p className="form-error" role="alert">
            {state.error}
          </p>
        )}
        <button type="submit" className="primary-button wide" disabled={pending}>
          {pending ? "Logging in…" : "Log in"}
        </button>
      </form>

      <div className="or-divider">
        <span>or</span>
      </div>
      <button type="button" className="demo-login" onClick={useDemo} disabled={pending}>
        <span className="gen-avatar" style={{ width: 38, height: 38, fontSize: 14, background: "hsl(150 42% 86%)", color: "hsl(150 38% 27%)" }}>
          OS
        </span>
        <span>
          <strong>Continue as Omar</strong>
          <small>Demo account · host &amp; regular in Williamsburg</small>
        </span>
      </button>
    </main>
  );
}
