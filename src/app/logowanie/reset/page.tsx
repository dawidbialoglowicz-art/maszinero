import type { Metadata } from "next";
import { ResetRequestForm } from "@/components/AuthForms";

export const metadata: Metadata = { title: "Nie pamiętasz hasła?", robots: { index: false } };

export default function Page() {
  return (
    <div className="wrap auth">
      <div className="page-head">
        <h1>Nie pamiętasz hasła?</h1>
        <p className="muted" style={{ margin: 0 }}>Podaj e-mail konta. Wyślemy link, którym ustawisz nowe hasło.</p>
      </div>
      <ResetRequestForm />
    </div>
  );
}
