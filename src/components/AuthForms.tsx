"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { changePassword, login, register, requestPasswordReset, resetPassword } from "@/lib/actions";

/** Pole hasła z przyciskiem „Pokaż”, żeby łatwiej było sprawdzić, co się wpisało. */
export function PasswordField({ id, name = id, label, autoComplete, hint, minLength }: {
  id: string; name?: string; label: string; autoComplete: string; hint?: string; minLength?: number;
}) {
  const [shown, setShown] = useState(false);
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <div className="pw">
        <input id={id} name={name} type={shown ? "text" : "password"} autoComplete={autoComplete} minLength={minLength} maxLength={200} required />
        <button type="button" className="link-btn" onClick={() => setShown((s) => !s)} aria-controls={id} aria-pressed={shown}>
          {shown ? "Ukryj" : "Pokaż"}
        </button>
      </div>
      {hint && <span className="hint">{hint}</span>}
    </div>
  );
}

export function LoginForm({ next }: { next: string }) {
  const [state, action, pending] = useActionState(login, undefined);
  return (
    <form action={action} className="form-card">
      {state?.error && <p className="alert err" role="alert">{state.error}</p>}
      <input type="hidden" name="next" value={next} />
      <div className="field"><label htmlFor="email">E-mail</label><input id="email" name="email" type="email" autoComplete="email" required defaultValue={state?.fields?.email} /></div>
      <PasswordField id="password" label="Hasło" autoComplete="current-password" />
      <p style={{ margin: "-6px 0 0", fontSize: 14 }}><Link className="link-btn" href="/logowanie/reset">Nie pamiętasz hasła?</Link></p>
      <button className="btn btn-signal" disabled={pending}>{pending ? "Logowanie…" : "Zaloguj się"}</button>
      <p className="muted" style={{ margin: 0, fontSize: 14 }}>Nie masz konta? <Link className="link-btn" href={`/rejestracja?next=${encodeURIComponent(next)}`}>Załóż konto</Link></p>
    </form>
  );
}

export function RegisterForm({ next }: { next: string }) {
  const [state, action, pending] = useActionState(register, undefined);
  const v = state?.fields ?? {};
  const [type, setType] = useState(v.accountType ?? "PRIVATE");
  return (
    <form action={action} className="form-card">
      {state?.error && <p className="alert err" role="alert">{state.error}</p>}
      <input type="hidden" name="next" value={next} />
      <div className="seg" role="radiogroup" aria-label="Rodzaj konta">
        <label><input type="radio" name="accountType" value="PRIVATE" checked={type === "PRIVATE"} onChange={() => setType("PRIVATE")} /> Osoba prywatna</label>
        <label><input type="radio" name="accountType" value="COMPANY" checked={type === "COMPANY"} onChange={() => setType("COMPANY")} /> Firma</label>
      </div>
      <div className="field"><label htmlFor="name">Imię i nazwisko</label><input id="name" name="name" autoComplete="name" required defaultValue={v.name} /></div>
      {type === "COMPANY" && (
        <div className="cols">
          <div className="field"><label htmlFor="companyName">Nazwa firmy</label><input id="companyName" name="companyName" autoComplete="organization" required defaultValue={v.companyName} /></div>
          <div className="field"><label htmlFor="nip">NIP</label><input id="nip" name="nip" className="mono" inputMode="numeric" required defaultValue={v.nip} placeholder="1234567890" /></div>
        </div>
      )}
      <div className="field"><label htmlFor="email">E-mail</label><input id="email" name="email" type="email" autoComplete="email" required defaultValue={v.email} /></div>
      <div className="field"><label htmlFor="phone">Telefon</label><input id="phone" name="phone" type="tel" autoComplete="tel" defaultValue={v.phone} placeholder="+48 600 000 000" /><span className="hint">Pokazujemy go kupującym w Twoich ogłoszeniach.</span></div>
      <PasswordField id="password" label="Hasło" autoComplete="new-password" minLength={8} hint="Co najmniej 8 znaków." />
      <button className="btn btn-signal" disabled={pending}>{pending ? "Zakładanie konta…" : "Załóż konto"}</button>
      <p className="muted" style={{ margin: 0, fontSize: 14 }}>Masz już konto? <Link className="link-btn" href={`/logowanie?next=${encodeURIComponent(next)}`}>Zaloguj się</Link></p>
    </form>
  );
}

export function ResetRequestForm() {
  const [state, action, pending] = useActionState(requestPasswordReset, undefined);
  if (state?.fields?.sent) {
    return (
      <div className="form-card">
        <p className="alert ok" role="status">{state.fields.sent}</p>
        <p className="muted" style={{ margin: 0, fontSize: 14 }}>Nie widzisz wiadomości? Sprawdź folder spam albo <Link className="link-btn" href="/logowanie/reset">wyślij ponownie</Link>.</p>
        <p style={{ margin: 0, fontSize: 14 }}><Link className="link-btn" href="/logowanie">Wróć do logowania</Link></p>
      </div>
    );
  }
  return (
    <form action={action} className="form-card">
      {state?.error && <p className="alert err" role="alert">{state.error}</p>}
      <div className="field"><label htmlFor="email">E-mail konta</label><input id="email" name="email" type="email" autoComplete="email" required defaultValue={state?.fields?.email} /></div>
      <button className="btn btn-signal" disabled={pending}>{pending ? "Wysyłanie…" : "Wyślij link"}</button>
      <p className="muted" style={{ margin: 0, fontSize: 14 }}>Pamiętasz hasło? <Link className="link-btn" href="/logowanie">Zaloguj się</Link></p>
    </form>
  );
}

export function NewPasswordForm({ token }: { token: string }) {
  const [state, action, pending] = useActionState(resetPassword, undefined);
  return (
    <form action={action} className="form-card">
      {state?.error && <p className="alert err" role="alert">{state.error}</p>}
      <input type="hidden" name="token" value={token} />
      <PasswordField id="password" label="Nowe hasło" autoComplete="new-password" minLength={8} hint="Co najmniej 8 znaków." />
      <PasswordField id="password2" label="Powtórz nowe hasło" autoComplete="new-password" minLength={8} />
      <button className="btn btn-signal" disabled={pending}>{pending ? "Zapisywanie…" : "Ustaw hasło i zaloguj"}</button>
    </form>
  );
}

export function ChangePasswordForm() {
  const [state, action, pending] = useActionState(changePassword, undefined);
  return (
    <form action={action} className="form-card" key={state?.fields?.saved ? "saved" : "form"}>
      <h2 style={{ margin: 0, fontSize: 18 }}>Zmiana hasła</h2>
      {state?.error && <p className="alert err" role="alert">{state.error}</p>}
      {state?.fields?.saved && <p className="alert ok" role="status">Hasło zmienione. Inne urządzenia zostały wylogowane.</p>}
      <PasswordField id="currentPassword" label="Obecne hasło" autoComplete="current-password" />
      <PasswordField id="newPassword" name="password" label="Nowe hasło" autoComplete="new-password" minLength={8} hint="Co najmniej 8 znaków." />
      <PasswordField id="newPassword2" name="password2" label="Powtórz nowe hasło" autoComplete="new-password" minLength={8} />
      <button className="btn btn-signal" disabled={pending} style={{ justifySelf: "start" }}>{pending ? "Zapisywanie…" : "Zmień hasło"}</button>
    </form>
  );
}
