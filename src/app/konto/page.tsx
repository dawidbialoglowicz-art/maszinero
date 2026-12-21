import type { Metadata } from "next";
import Link from "next/link";
import { requireUser } from "@/lib/session";
import { logoutEverywhere } from "@/lib/actions";
import { ProfileForm } from "@/components/ProfileForm";
import { ChangePasswordForm } from "@/components/AuthForms";

export const metadata: Metadata = { title: "Moje konto" };

export default async function Page({ searchParams }: PageProps<"/konto">) {
  const user = await requireUser("/konto");
  const resetDone = (await searchParams).haslo === "zmienione";
  return (
    <div className="wrap auth">
      <div className="page-head">
        <h1>Moje konto</h1>
        <p className="muted" style={{ margin: 0 }}>{user.email}{user.companyName ? ` · ${user.companyName}` : ""}{user.verified ? " · ✓ zweryfikowany dealer" : ""}</p>
      </div>
      {resetDone && <p className="alert ok" role="status">Nowe hasło ustawione. Jesteś zalogowany, a inne urządzenia zostały wylogowane.</p>}
      <ProfileForm name={user.name} phone={user.phone ?? ""} />
      <ChangePasswordForm />
      <form action={logoutEverywhere} className="form-card">
        <h2 style={{ margin: 0, fontSize: 18 }}>Bezpieczeństwo</h2>
        <p className="muted" style={{ margin: 0, fontSize: 14 }}>Zgubiony telefon albo logowanie na cudzym komputerze? Wyloguj konto ze wszystkich przeglądarek naraz.</p>
        <button className="btn btn-ghost" type="submit" style={{ justifySelf: "start" }}>Wyloguj ze wszystkich urządzeń</button>
      </form>
      <p className="muted" style={{ fontSize: 14 }}><Link className="link-btn" href="/moje">Moje ogłoszenia i aukcje</Link> · <Link className="link-btn" href="/obserwowane">Obserwowane</Link></p>
    </div>
  );
}
