# Maszinero.pl

Ogłoszenia i aukcje maszyn przemysłowych w Polsce. Serwis prowadzi [3core.pl](https://3core.pl).

**Trzy działy:**
1. **Maszyny na sprzedaż**: ogłoszenia z ceną stałą (obrabiarki CNC, prasy, lasery, wtryskarki, sprężarki, wózki, suwnice i inne).
2. **Aukcje**: licytacja z limitem (system podbija za licytującego), ukryta cena minimalna, dogrywka 2 minuty po ofercie w ostatniej chwili.
3. **Maszyny w cenie złomu**: tylko maszyny z ceną najwyżej 2 zł za kilogram masy. Próg pilnuje serwer przy dodawaniu ogłoszenia (`src/lib/scrap.ts`).

**Stack:** Next.js 16 (App Router, Server Actions), React 19, PostgreSQL + Prisma 6, sesja JWT w ciasteczku (bcrypt), zdjęcia w Vercel Blob.

## Co działa

- Wyszukiwarka i filtry: kategoria, województwo, sposób sprzedaży, stan, cena, rok, godziny pracy, tylko dealerzy, VAT, tylko cena złomu. Do tego sortowanie i stronicowanie.
- Strona maszyny: galeria, dane techniczne (godziny pracy, sterowanie, masa, cena za kg, numer seryjny), cena netto i brutto, szacunkowa rata leasingu. Kontakt do sprzedawcy pobierany dopiero po kliknięciu.
- Aukcje: panel licytacji z odliczaniem, historia ofert z ukrytymi nazwiskami, automatyczne odświeżanie. Po zakończeniu sprzedawca widzi dane kupującego, a zwycięzca kontakt do sprzedawcy.
- Konta: osoba prywatna albo firma (NIP ze sprawdzeniem sumy kontrolnej). Limit 8 nieudanych logowań na 15 minut.
- Logowanie: reset hasła linkiem z e-maila (jednorazowy, ważny godzinę, najwyżej 3 na godzinę, w bazie tylko skrót tokenu), zmiana hasła w koncie, „Wyloguj ze wszystkich urządzeń”, przycisk „Pokaż” przy haśle. Zmiana lub reset hasła wylogowuje pozostałe urządzenia.
- Dodawanie ogłoszeń i aukcji: do 20 zdjęć, zmniejszanych w przeglądarce do 2000 px. Na Vercelu trafiają prosto do Vercel Blob, z pominięciem limitu 4,5 MB na żądanie.
- Moje ogłoszenia i aukcje, obserwowane, konto (telefon jest wymagany do licytowania).
- SEO: sitemap.xml, robots.txt, metadane. Nagłówki bezpieczeństwa.

## Uruchomienie lokalne

```bash
cp .env.example .env        # uzupełnij DATABASE_URL, DIRECT_URL i SESSION_SECRET
npm install
npm run db:migrate          # tworzy tabele
DEMO_PASSWORD=demo12345 npm run db:seed   # opcjonalnie: dane demo (4 konta, 14 maszyn, 4 aukcje)
npm run dev                 # http://localhost:3000
```

Bez `BLOB_READ_WRITE_TOKEN` zdjęcia zapisują się lokalnie w katalogu `uploads/`. Bez `RESEND_API_KEY` e-maile (np. link do resetu hasła) lokalnie wypisują się w konsoli serwera.

## Testy

```bash
npm run lint && npm run typecheck
DATABASE_URL=postgresql://…/maszinero_test npm test   # 86 testów jednostkowych + 15 testów na bazie (licytacje, reset hasła)
npm run build && npm run db:seed && npm run test:e2e  # 12 scenariuszy end-to-end w Playwright
```

Testy licytacji uruchamiają się tylko wtedy, gdy nazwa bazy w `DATABASE_URL` zawiera „test”, bo czyszczą swoje dane. Obejmują też równoczesne oferty 12 licytujących. CI na GitHubie (`.github/workflows/ci.yml`) uruchamia całość przy każdym PR.

## Wdrożenie (Vercel + Neon + domena z Hostingera)

1. **Baza danych.** Załóż darmowe konto na [neon.tech](https://neon.tech) i utwórz projekt w regionie Frankfurt (`eu-central-1`). Skopiuj dwa adresy: *pooled* (do `DATABASE_URL`) i *direct* (do `DIRECT_URL`).
2. **Vercel.** Na [vercel.com](https://vercel.com) zaloguj się przez GitHub, wybierz *Add New → Project* i zaimportuj repozytorium `maszinero`.
3. **Zmienne środowiskowe** (*Settings → Environment Variables*):
   - `DATABASE_URL`, `DIRECT_URL`: adresy z Neon,
   - `SESSION_SECRET`: losowy ciąg min. 32 znaki (`openssl rand -base64 32`),
   - `CRON_SECRET`: drugi losowy ciąg (zabezpiecza zadanie zamykające aukcje),
   - `SITE_URL`: `https://maszinero.pl`,
   - `RESEND_API_KEY`: klucz z [resend.com](https://resend.com) do wysyłki e-maili (reset hasła). Najpierw dodaj w Resend domenę `maszinero.pl` i wpisz w Hostingerze rekordy DNS, które Resend pokaże. Bez klucza reset hasła na produkcji pokazuje komunikat, że jest chwilowo niedostępny,
   - `MAIL_FROM`: nadawca, domyślnie `Maszinero.pl <no-reply@maszinero.pl>`,
   - `FREE_UNTIL`: ostatni dzień okresu bez opłat, np. `2027-04-30` (6 miesięcy od startu). Strona główna i formularz dodawania pokazują wtedy datę. Bez tej zmiennej piszą „przez pierwsze 6 miesięcy”, a po tej dacie cennik pokazuje zwykłe ceny.
4. **Zdjęcia.** *Storage → Create → Blob*. Vercel sam doda `BLOB_READ_WRITE_TOKEN`.
5. **Deploy.** Build sam uruchamia migracje bazy (`prisma migrate deploy`). Uwaga: podglądy PR-ów też je uruchamiają, więc dla podglądów ustaw osobną bazę (w Neon gałąź `preview`).
6. **Dane demo na produkcji.** Seed jest tam zablokowany. Jeśli chcesz pokazać serwis z przykładami, uruchom go ze swojego komputera: `ALLOW_DEMO_SEED=1 DEMO_PASSWORD=<silne hasło> DATABASE_URL=<z Neon> npm run db:seed`. Przed startem usuń konta `demo-*@maszinero.pl`.
7. **Domena maszinero.pl.** W Vercelu: *Settings → Domains → Add* i wpisz `maszinero.pl` oraz `www.maszinero.pl`. Potem w panelu Hostingera (*Domeny → maszinero.pl → DNS / Nameservers*):
   - usuń istniejące rekordy **A** i **CNAME** dla `@` i `www`,
   - dodaj rekord **A**: nazwa `@`, wartość `76.76.21.21`,
   - dodaj rekord **CNAME**: nazwa `www`, wartość `cname.vercel-dns.com`.

   Jeśli Vercel przy dodawaniu domeny pokaże inne wartości, użyj tych z Vercela. Propagacja DNS trwa od kilku minut do kilku godzin, a certyfikat HTTPS Vercel wystawi automatycznie.

Aukcje zamykają się same przy wyświetlaniu stron. Dodatkowo raz na dobę robi to Vercel Cron (`vercel.json`). Na płatnym planie Vercela możesz ustawić częstszy harmonogram.

## Administracja (na razie bez panelu)

- Oznaczenie zweryfikowanego dealera: `UPDATE "User" SET verified = true WHERE email = '…';`
- Rola administratora: `UPDATE "User" SET role = 'ADMIN' WHERE email = '…';` (przygotowane pod panel i aukcje prowadzone przez 3core.pl)

## Co dalej

- Aukcje prowadzone przez 3core.pl jako dom aukcyjny: model danych jest gotowy (`mode`, `buyerPremiumBp`, `depositAmount`), brakuje panelu i płatności wadium.
- Powiadomienia e-mail (przebicie oferty, koniec aukcji, wygrana), np. przez Resend.
- Panel administratora: weryfikacja dealerów, moderacja ogłoszeń.
- Płatności za pakiety (Przelewy24 / Stripe) po okresie startowym (`FREE_UNTIL`). Cennik na stronie jest na razie informacyjny.
- Potwierdzanie adresu e-mail przy rejestracji i logowanie przez Google.
- Edycja ogłoszeń, regulamin i polityka prywatności (RODO). Treść prawna musi przygotować lub sprawdzić prawnik.
- Wynajem powierzchni przemysłowych jako osobny dział (`/hale`).
