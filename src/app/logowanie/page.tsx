import type { Metadata } from "next";
import { LoginForm } from "@/components/AuthForms";

export const metadata: Metadata = { title: "Logowanie" };

export default async function Page({ searchParams }: PageProps<"/logowanie">) {
  const sp = await searchParams;
  const next = sp.next;
  return (
    <div className="wrap auth">
      <div className="page-head"><h1>Zaloguj się</h1></div>
      {sp.wylogowano === "wszedzie" && <p className="alert ok" role="status">Wylogowaliśmy Cię ze wszystkich urządzeń.</p>}
      <LoginForm next={typeof next === "string" ? next : "/"} />
    </div>
  );
}
