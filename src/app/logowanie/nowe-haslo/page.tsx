import type { Metadata } from "next";
import Link from "next/link";
import { NewPasswordForm } from "@/components/AuthForms";
import { findValidResetToken } from "@/lib/password-reset";

export const metadata: Metadata = { title: "Ustaw nowe hasło", robots: { index: false }, referrer: "no-referrer" };

export default async function Page({ searchParams }: PageProps<"/logowanie/nowe-haslo">) {
  const raw = (await searchParams).token;
  const token = typeof raw === "string" ? raw : "";
  const valid = await findValidResetToken(token);
  return (
    <div className="wrap auth">
      <div className="page-head"><h1>Ustaw nowe hasło</h1></div>
      {valid ? (
        <NewPasswordForm token={token} />
      ) : (
        <div className="form-card">
          <p className="alert err" role="alert">Ten link wygasł albo został już użyty.</p>
          <p style={{ margin: 0, fontSize: 14 }}><Link className="link-btn" href="/logowanie/reset">Wyślij nowy link</Link></p>
        </div>
      )}
    </div>
  );
}
