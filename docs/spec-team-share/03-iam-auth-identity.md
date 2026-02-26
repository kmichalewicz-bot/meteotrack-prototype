# #10 Auth & Identity System - Specyfikacja szczegolowa

> **Status**: DRAFT → DDD v1 (zaktualizowany o architekture heksagonalna)
> **Priorytet**: P0 - Fundament calego systemu
> **Zrodlo prawdy**: Ten plik + `master-spec.md` + `ddd-architecture.md`
> **Bounded Context**: `iam` (`packages/contexts/iam/`) — patrz sekcja 7.9
> **Platforma**: Web + Mobile (iOS/Android)
> **Uzytkownicy**: Wszyscy (rolnicy, rodzina, doradcy, partnerzy, pracownicy)

---

## 1. Zakres aplikacji

Auth & Identity System to **fundament calej platformy Meteotrack**. Kazda z pozostalych 70 aplikacji korzysta z tego systemu. Odpowiada za:

- Rejestracje nowych uzytkownikow
- Logowanie (wiele metod)
- Zarzadzanie sesjami i urzadzeniami
- Multi-Factor Authentication (MFA) dla wrazliwych operacji
- Odzyskiwanie dostepu
- Zaproszenia dla rodziny (link do dostepu bez rejestracji)
- Enterprise SSO
- Usuwanie konta (3-fazowy soft delete: dezaktywacja → anonimizacja → purge)
- Zaproszenia do farm (z walidacja unikalnosci email per konto)
- Przelaczanie kontekstu miedzy kontami (cross-account farm access)
- Audit logging wszystkich operacji auth
- Integracje z RBAC per Farm (dostarczanym przez #11 Account & Farm Manager)

### Granica odpowiedzialnosci

| Odpowiada Auth (#10) | Odpowiada Account & Farm Manager (#11) |
|----------------------|----------------------------------------|
| Kim jestes? (autentykacja) | Co mozesz robic? (autoryzacja per farm) |
| Sesje, tokeny, urzadzenia | RBAC, role, uprawnienia |
| Logowanie, rejestracja | Profil uzytkownika, dane osobowe |
| MFA, password reset | Farm membership, farm switcher |
| WorkOS SDK integration | WorkOS User Management API |
| Usuwanie konta (3-fazowe) | — |
| Zaproszenia do farm, team_accounts claims | Farm membership management |
| Audit log auth events | Audit log business events |

---

## 2. Grupy uzytkownikow i metody logowania

### 2.1 Matryca grup

| Grupa uzytkownikow | user_type | Metoda logowania | WorkOS komponent | Priorytet |
|-------------------|-----------|-----------------|------------------|-----------|
| **Rolnicy (glowna baza)** | `farmer` | Magic Link (email) + opcjonalne haslo | AuthKit | P0 |
| **Rodzina rolnika** | `family` | Magic Link (SMS/email) od wlasciciela | Magic Auth | P0 |
| **Starsi rolnicy** | `farmer` | Magic Link (SMS) - zero friction | Magic Auth + Twilio | P0 |
| **Power users** | `farmer` | Email + haslo | AuthKit | P1 |
| **Doradcy / Agronomi** | `advisor` | Magic Link (email) lub haslo | AuthKit | P1 |
| **Firmy B2B (z SSO)** | `company` | Enterprise SSO (SAML/OIDC) — auto-detection | Enterprise SSO | P1 |
| **Firmy B2B (bez SSO)** | `company` | Magic Link (email) + rejestracja | AuthKit | P1 |
| **Partnerzy (resellerzy)** | `partner` | Magic Link (email) + rejestracja | AuthKit | P1 |
| **Pracownicy Meteotrack** | `staff` | Google Workspace SSO — auto-detection | SSO | P1 |
| **Enterprise (duze gospodarstwa)** | `farmer` | SSO firmy + MFA | SSO + MFA | P2 |

### 2.2 Priorytet metod logowania

| # | Nazwa techniczna | Nazwa w UI (PL) | Priorytet | Dla kogo | Implementacja |
|---|-----------------|-----------------|-----------|----------|---------------|
| 1 | Magic Link (Email) | **"Wyslij link do logowania"** | P0 | Wszyscy rolnicy | WorkOS Magic Auth, 15 min |
| 2 | Magic Link (SMS) | **"Wyslij kod SMS"** | P0 | Starsi rolnicy, mobile-first | Twilio + WorkOS, 5 min |
| 3 | Email + Password | **"Zaloguj sie haslem"** | P1 | Power users | WorkOS AuthKit, bcrypt |
| 4 | Enterprise SSO | **"Logowanie firmowe"** | P1 | Firmy, partnerzy | SAML 2.0, OIDC via WorkOS |
| 5 | Phone OTP | **"Jednorazowy kod SMS"** | P2 | Backup verification | Twilio Verify |
| 6 | Google Workspace SSO | **"Zaloguj przez Google"** | P1 | Pracownicy Meteotrack | WorkOS SSO |

---

## 3. Jezyk UI - slownik dla rolnikow

> **Zasada**: Zadnego angielskiego zargonu w interfejsie.
> Wszystkie techniczne terminy maja polskie odpowiedniki + krotki opis (tooltip/podpis).
> Angielskie nazwy (Magic Link, SSO, MFA) uzywamy TYLKO w dokumentacji technicznej i kodzie.

| Termin techniczny | W interfejsie (PL) | Tooltip / podpis dla uzytkownika |
|-------------------|---------------------|----------------------------------|
| **Magic Link** | **Link do logowania** | "Wyslemy Ci link na email lub SMS - kliknij go i jestes zalogowany. Bez hasla!" |
| **Magic Link (SMS)** | **Kod SMS** | "Dostaniesz SMS z kodem. Wpisz go tutaj i jestes zalogowany." |
| **MFA / 2FA** | **Dodatkowa weryfikacja** | "Dla Twojego bezpieczenstwa musimy potwierdzic, ze to Ty. Wyslemy kod na telefon." |
| **OTP** | **Jednorazowy kod** | "Kod wazny przez 5 minut. Jesli nie dotarl, kliknij 'Wyslij ponownie'." |
| **SSO** | **Logowanie firmowe** | "Zaloguj sie przez system Twojej firmy (np. Google, Microsoft)." |
| **Session** | **Sesja** | (nie pokazujemy userin - po prostu "Jestes zalogowany") |
| **Device trust** | **Zaufane urzadzenie** | "Na tym urzadzeniu nie bedziemy prosic o ponowne logowanie przez 90 dni." |
| **Family invite** | **Zaproszenie dla rodziny** | "Wyslij link do bliskiej osoby - dostanie dostep do Twojego gospodarstwa bez rejestracji." |
| **Password reset** | **Zmiana hasla** | "Wyslemy link do ustawienia nowego hasla na Twoj email." |
| **Audit log** | **Historia aktywnosci** | "Zobacz kto i kiedy logowal sie do konta." |
| **Phone verification** | **Weryfikacja numeru** | "Wyslemy SMS z kodem na Twoj telefon, zeby potwierdzic numer." |
| **Verification level** | **Poziom weryfikacji** | (nie pokazujemy userowi bezposrednio — wplywa na dostepne funkcje) |

---

## 4. Flows uzytkownika

### 4.0 Zasada: jeden ekran logowania (domain-based routing)

Wszystkie typy uzytkownikow uzywaja **tego samego** ekranu logowania na `app.getmeteotrack.com`.
System automatycznie rozpoznaje typ uzytkownika po domenie email i kieruje do odpowiedniej metody logowania:

| Domena email | Routing | Flow |
|---|---|---|
| `@getmeteotrack.com` | Google Workspace SSO (automatyczny redirect) | 4.6 Pracownik Meteotrack |
| Domena skonfigurowana w WorkOS (np. `@laboratorium-xyz.pl`) | Enterprise SSO (automatyczny redirect) | 4.7 Firma B2B (SSO) |
| Kazdy inny email / numer telefonu | Magic Link lub haslo | 4.1-4.5 Klient (rolnik, doradca, firma, partner) |

> **Jak to dziala**: Uzytkownik wpisuje email w jedno pole na ekranie logowania.
> System sprawdza domene i automatycznie wybiera metode logowania.
> Nie ma osobnych URL-i, osobnych portali ani koniecznosci klikania "Logowanie firmowe".
> Link "Logowanie firmowe" pozostaje jako fallback dla edge cases (np. nowa domena jeszcze nieskonfigurowana).

### 4.1 Rejestracja nowego rolnika

```
EKRAN: Ekran powitalny
   [Logo Meteotrack]
   "Inteligentne rolnictwo zaczyna sie tutaj"

   [Pole: "Podaj email lub numer telefonu"]
   [Przycisk: "Zaloz darmowe konto"]  (primary, zielony, 48px height)

   Podpis pod przyciskiem (szary, 14px):
   "Wyslemy Ci link do logowania - bez hasla, jedno klikniecie"

   ---
   "Masz juz konto?" [Link: "Zaloguj sie"]
   ---
   Dolna nota: "Darmowe konto do 50 ha. Bez karty kredytowej."

   FLOW:
   1. Uzytkownik wpisuje email lub telefon
   2. Walidacja formatu (inline, natychmiast)
      - Email: regex + "Czy chodzilo o ...@gmail.com?" (sugestie literowek)
      - Telefon: +48 prefix, 9 cyfr
   3. System wysyla:
      - Email -> link do logowania (15 min waznosci)
      - Telefon -> SMS z 6-cyfrowym kodem (5 min waznosci)
   4. EKRAN: "Sprawdz [email/telefon]"
      - Email: "Wyslalismy link na j***@gmail.com. Kliknij go, zeby sie zalogowac."
      - SMS: "Wyslalismy kod SMS na +48 ***456. Wpisz go ponizej."
        [Pole: _ _ _ _ _ _ ] (6 cyfr, auto-focus, auto-submit po 6 cyfrach)
   5. Po weryfikacji -> konto w WorkOS
   6. Redirect do Smart Onboarding (#12) -> EKRAN: "Kim jestes?" (patrz 4.1.1)
   7. Dalsze kroki onboardingu zalezne od wyboru (patrz 4.1.2)
   8. Weryfikacja numeru telefonu (patrz 4.1.3):
      - Rolnik: dobrowolna (moze pominac, ale ograniczony dostep)
      - Doradca / Firma / Partner: obowiazkowa
```

#### 4.1.1 EKRAN: "Kim jestes?" (segmentacja przy rejestracji)

```
EKRAN: Segmentacja uzytkownika
   "Powiedz nam kim jestes, zeby lepiej dopasowac Meteotrack do Twoich potrzeb."
   Podpis (szary, 14px): "Mozesz to zmienic pozniej w ustawieniach."

   Uklad: 2x2 siatka kart (mobile: 1 kolumna, 4 wiersze)
   Kazda karta: ikona + tytul + krotki opis (korzysci, nie funkcje!)
   Styl kart: white bg, border 1px soil.100, radius 12px, padding 24px
   Tlo ekranu: soil.50 (cream)
   Ikony: PLACEHOLDER emoji (docelowo custom SVG — patrz 9.1a)

   ┌─────────────────────────────────┐  ┌─────────────────────────────────┐
   │  🌾                              │  │  🧑‍🔬                              │
   │  Rolnik                          │  │  Doradca / Agronom              │
   │                                  │  │                                  │
   │  "Prowadze gospodarstwo i chce   │  │  "Pomagam rolnikom i chce       │
   │   lepiej zarzadzac swoimi        │  │   zarzadzac wieloma              │
   │   polami, glebami i plonami."    │  │   gospodarstwami z jednego      │
   │                                  │  │   miejsca."                     │
   └─────────────────────────────────┘  └─────────────────────────────────┘

   ┌─────────────────────────────────┐  ┌─────────────────────────────────┐
   │  🏢                              │  │  🤝                              │
   │  Firma                           │  │  Partner                        │
   │                                  │  │                                  │
   │  "Reprezentuje firme dzialajaca  │  │  "Sprzedaje produkty rolnikom   │
   │   w branzy rolnej (laboratorium, │  │   i chce oferowac im rowniez    │
   │   producent nawozow, sklep       │  │   Meteotrack."                  │
   │   rolniczy, integrator)."        │  │                                  │
   └─────────────────────────────────┘  └─────────────────────────────────┘

   UWAGA: Pracownicy Meteotrack (@getmeteotrack.com) NIE widza tego ekranu.
   System automatycznie rozpoznaje ich po domenie email i kieruje
   do onboardingu wewnetrznego (patrz 4.6).

   UX:
   - Klikniecie karty = zaznaczenie (zielona ramka + ptaszek)
   - Mozna wybrac TYLKO jedna opcje
   - [Przycisk: "Dalej"] (primary, aktywny po wyborze)
   - Brak opcji "Pomin" - segmentacja jest wymagana (ale mozna zmienic pozniej)

   ZACHOWANIE PO WYBORZE:
   - Wybor zapisuje pole `user_type` w profilu uzytkownika:
     'farmer' | 'advisor' | 'company' | 'partner'
   - Determinuje kolejne ekrany onboardingu (4.1.2)
   - Determinuje domyslny dashboard i menu
   - NIE blokuje dostepu do zadnych funkcji (to nie paywall)
```

#### 4.1.2 Co sie dzieje po wyborze "Kim jestes?"

> **Zasada progressive data collection**: Auth (#10) zbiera MINIMUM danych
> potrzebnych do utworzenia konta i wstepnej klasyfikacji.
> Pelny onboarding (wywiad strategiczny, charakterystyka gospodarstwa,
> konfiguracja dashboardu) odbywa sie w **#12 Smart Onboarding**.
> Dane biznesowe (NIP do faktur, adres, hektary) zbierane sa **trigger-based**
> w trakcie uzywania aplikacji — patrz #11 Account & Farm Manager.

```
WYBOR: "Rolnik"
   Auth (#10) zbiera:
   - Nic dodatkowego — konto juz utworzone, user_type zapisany
   Redirect -> #12 Smart Onboarding (pelny flow onboardingu rolnika:
   nazwa gospodarstwa, wskazanie pola na mapie, personalizacja dashboardu)

   Dane zbierane POZNIEJ (progressive profiling, #11):
   - NIP -> przy pierwszej fakturze
   - Szacunkowa powierzchnia -> przy zblizeniu do limitu freemium (50 ha)
   - Adres -> przy zamowieniu z Marketplace
   - Preferencje -> w Settings, kiedykolwiek

WYBOR: "Doradca / Agronom"
   Auth (#10) zbiera:
   - Nic dodatkowego — konto juz utworzone, user_type zapisany
   Redirect -> #12 Smart Onboarding (pelny flow onboardingu doradcy:
   specjalizacja, "mam klientow" vs "chce przetestowac", farma demo)

   Dane zbierane POZNIEJ (progressive profiling, #11):
   - Numer doradcy ARiMR -> w profilu, opcjonalnie
   - Dane firmy / dzialalnosci -> w profilu, opcjonalnie

WYBOR: "Firma"
   Auth (#10) zbiera (1 ekran — minimum do weryfikacji przez admina):
   1. [Pole: "NIP"]  (wymagane)
      -> Walidacja client-side: 10 cyfr + suma kontrolna (wagi [6,5,7,2,3,4,5,6,7])
      -> Auto-lookup GUS BIR1 (~500ms):
         ┌──────────────────────────────────────────┐
         │  ✅ Znaleziono firme:                     │
         │  AGRO-LAB Sp. z o.o.                     │
         │  ul. Polna 15, 26-600 Radom              │
         │                                           │
         │  [Przycisk: "Tak, to moja firma"]        │
         │  [Link: "To nie moja firma"]             │
         └──────────────────────────────────────────┘
      -> "Tak, to moja firma":
         Pole "Nazwa firmy" auto-wypelnione (read-only, szare tlo)
         Adres, forma prawna, kody PKD zapisane w tle (nie pokazujemy userowi)
         nip_verified: true
      -> "To nie moja firma":
         "Sprawdz NIP i sprobuj ponownie"
         Lub: [Link: "Wpisz nazwe firmy recznie"] (fallback)
      -> GUS niedostepny:
         Fallback: [Pole: "Nazwa firmy"] pojawia sie reczne, nip_verified: false
   2. "Co chcesz robic w Meteotrack?" (checkboxy):
      [x] Przyjmowac zamowienia od rolnikow
      [x] Udostepniac wyniki badan
      [ ] Oferowac produkty w marketplace
      [ ] Integracja API
   -> Oczekiwanie na aktywacje przez admin Meteotrack
      EKRAN: "Dzieki za rejestracje! Sprawdzimy Twoje dane i aktywujemy
             konto w ciagu 24h. Wyslemy email gdy bedzie gotowe."

   Dane zbierane POZNIEJ (przy aktywacji — admin kontaktuje sie telefonicznie/emailem):
   - Osoba kontaktowa, stanowisko
   - Dodatkowe informacje o dzialalnosci
   - (Typ dzialalnosci, adres, forma prawna — juz mamy z GUS!)
   -> Po aktywacji: redirect do #12 Smart Onboarding (flow firmowy)

WYBOR: "Partner"
   Auth (#10) zbiera (1 ekran — minimum do weryfikacji przez admina):
   1. [Pole: "NIP"]  (opcjonalne)
      -> Jesli wpisany: ta sama walidacja + auto-lookup GUS co Firma (patrz wyzej)
      -> Pod polem: [Link: "Nie mam firmy — dzialalam jako osoba prywatna"]
         Klikniecie linka:
         - Pole NIP znika
         - Pojawia sie [Pole: "Imie i nazwisko"] (wymagane)
         - Nota: "OK! Mozesz wspolpracowac z Meteotrack jako osoba prywatna.
                  Jesli zalozysz firme, dodasz NIP pozniej w ustawieniach."
         - W bazie: partner_type: 'individual'
      -> Jesli NIP podany i potwierdzony z GUS:
         - Nazwa firmy auto-wypelniona (read-only)
         - W bazie: partner_type: 'company'
   2. "Jak chcesz wspolpracowac z Meteotrack?" (checkboxy):
      [x] Polecam Meteotrack moim klientom (afiliacja)
      [x] Sprzedaje produkty rolnikom i chce oferowac Meteotrack
      [ ] Chce integrowac Meteotrack z moimi uslugami
   -> Oczekiwanie na aktywacje + przypisanie opiekuna
      EKRAN: "Dzieki za rejestracje! Sprawdzimy Twoje dane
             i przypisemy Ci opiekuna z naszego zespolu.
             Odezwiemy sie w ciagu 48h."

   Dane zbierane POZNIEJ (przy aktywacji — opiekun kontaktuje sie):
   - Region dzialania
   - Portfolio produktow / uslug
   - Sposob wspolpracy z rolnikami
   -> Po aktywacji: redirect do #12 Smart Onboarding (flow partnerski)
```

#### 4.1.2a Komponent: walidacja NIP + auto-lookup GUS

```
UZYCIE: Firma (4.1.2) i Partner (4.1.2) — ten sam komponent UI

WALIDACJA CLIENT-SIDE (natychmiastowa, bez API):
   1. Format: dokladnie 10 cyfr (auto-strip spacji i myslnikow)
   2. Suma kontrolna: wagi [6, 5, 7, 2, 3, 4, 5, 6, 7]
      -> suma (cyfra[i] * waga[i]) mod 11 === cyfra[9]
   3. Jesli bledny: "Nieprawidlowy NIP — sprawdz cyfry" (inline, czerwony)

AUTO-LOOKUP GUS BIR1 (po przejsciu walidacji):
   API: https://wyszukiwarkaregon.stat.gov.pl/wsBIR/UslugaBIRzewnworkedR.svc
   Klucz: darmowy (rejestracja na stat.gov.pl)
   Czas odpowiedzi: ~500ms

   Odpowiedz GUS zawiera:
   - Nazwa pelna firmy
   - Adres (ulica, kod pocztowy, miasto, wojewodztwo)
   - REGON
   - Kody PKD (glowna dzialalnosc)
   - Forma prawna (sp. z o.o., JDG, S.A., ...)
   - Status: aktywna / zawieszona / wykreslona

   MAPOWANIE PKD -> typ dzialalnosci (automatyczne):
   | PKD | Typ w Meteotrack |
   |-----|------------------|
   | 71.20.B | Laboratorium badania gleby |
   | 20.15.Z | Producent nawozow |
   | 46.75.Z | Dystrybutor srodkow chemicznych |
   | 47.76.Z | Sklep rolniczy |
   | 62.01.Z / 62.02.Z | Integrator technologiczny |
   | Inny | Do manualnej klasyfikacji |

   EDGE CASES:
   - GUS API niedostepne: fallback do recznego wpisania nazwy, nip_verified: false
   - NIP poprawny ale firma wykreslona: "Ta firma jest wykreslona z rejestru.
     Sprawdz NIP lub skontaktuj sie z nami."
   - NIP poprawny ale firma zawieszona: pozwalamy kontynuowac,
     admin weryfikuje przy aktywacji
   - NIP zagraniczny (Partner z EU): walidacja przez VIES API, format: CC+NIP
     (np. CZ12345678), nazwa + status VAT

DANE ZAPISYWANE W FIRESTORE (collection: organizations/{orgId}):
   nip: string                    // NIP (10 cyfr)
   nip_verified: boolean          // czy zweryfikowany przez GUS
   gus_data: {                    // surowe dane z GUS (cache)
     nazwa: string
     adres: string
     regon: string
     pkd_main: string
     forma_prawna: string
     status: 'active' | 'suspended' | 'deleted'
     fetched_at: Timestamp
   } | null
   company_name: string           // z GUS lub wpisane recznie
   company_type?: string          // wyliczony z PKD lub manualny
```

#### 4.1.3 Weryfikacja numeru telefonu (progressive verification)

```
KONTEKST: Po wyborze "Kim jestes?" (4.1.1) i uzupelnieniu danych (4.1.2),
           system prosi o weryfikacje numeru telefonu.
           Narzedzie: WorkOS MFA SMS (koszt $0, w ramach AuthKit).

ZASADY WERYFIKACJI per user_type:

| Typ uzytkownika | Weryfikacja telefonu | Uzasadnienie |
|-----------------|:--------------------:|--------------|
| Rolnik          | Dobrowolna           | Niska bariera wejscia; ograniczony dostep bez weryfikacji |
| Doradca         | Obowiazkowa          | Zarzadza danymi wielu gospodarstw |
| Firma           | Obowiazkowa          | Dostep do danych biznesowych |
| Partner         | Obowiazkowa          | Sprzedaz i polecenia — wymaga zweryfikowanej tozsamosci |
| Pracownik       | Obowiazkowa          | Numer potrzebny do alertow, support, innych aplikacji |
| Rodzina         | Obowiazkowa          | Bezpieczenstwo — dostep do danych gospodarstwa |

EKRAN: Weryfikacja numeru telefonu (Doradca / Firma / Partner)
   "Potwierdz swoj numer telefonu"
   Podpis (szary, 14px): "Wyslemy Ci kod SMS, zeby potwierdzic numer.
   Uzywamy go tez do powiadomien i odzyskiwania konta."

   [Pole: "Numer telefonu"]  (prefilled +48, walidacja: 9 cyfr)
   [Przycisk: "Wyslij kod SMS"]  (primary)

   -> Po kliknieciu:
   EKRAN: "Wpisz kod z SMS"
   "Wyslalismy 6-cyfrowy kod na +48 ***456"
   [Pole: _ _ _ _ _ _ ]  (6 cyfr, auto-focus, auto-submit po 6 cyfrach)
   [Link: "Wyslij ponownie"] (aktywny po 60s, odliczanie: "Wyslij ponownie za 45s")
   [Link: "Zmien numer telefonu"] (wraca do poprzedniego ekranu)

   Limity:
   - Max 3 wyslania kodu na 1 numer / 15 min
   - Max 5 prob wpisania kodu -> blokada numeru na 30 min
   - Kod wazny 5 minut
   - Jeden numer telefonu moze byc przypisany TYLKO do jednego konta

   Po weryfikacji:
   - phone_verified: true
   - verification_level: 'full'
   - Redirect do nastepnego kroku onboardingu lub Dashboard

EKRAN: Weryfikacja numeru telefonu (Rolnik — dobrowolna)
   Naglowek: "Rolnik to Rolnik ;)"
   Podpis (soil.700, 16px):
   "Wiele funkcji Meteotrack jest bezplatnych na zawsze — tylko dla rolnikow.
    Potwierdz numer, zebysmy wiedzieli, ze trafily w dobre rece."

   Tekst wyswietlany TYLKO dla user_type: 'farmer'.
   Klucze i18n: verification.phone.farmer_why.title / .subtitle

   [Pole: "Numer telefonu"]  (prefilled +48)
   [Przycisk: "Wyslij kod SMS"]  (primary)

   [Link: "Pomin na razie"]  (secondary, szary)
   Podpis pod linkiem: "Mozesz to zrobic pozniej w ustawieniach.
   Niektore funkcje beda ograniczone do czasu weryfikacji."

   Jesli rolnik pomija:
   - phone_verified: false
   - verification_level: 'basic'
   - W aplikacji pojawia sie subtelny baner:
     "Zweryfikuj numer telefonu, zeby odblokowac wszystkie funkcje"
     [Przycisk: "Zweryfikuj teraz"]

TABELA OGRANICZEN DLA NIEZWERYFIKOWANYCH KONT (verification_level: 'basic'):

| Funkcja | Niezweryfikowany | Zweryfikowany |
|---------|:---:|:---:|
| Przegladanie dashboardu | ✅ | ✅ |
| Dodawanie pol (mapa) | ✅ (max 2 pola) | ✅ (bez limitu) |
| Dane pogodowe | ✅ (podstawowe) | ✅ (pelne) |
| Analiza gleby | ❌ | ✅ |
| Zaproszenie rodziny | ❌ | ✅ |
| Copilot AI | ❌ | ✅ |
| Powiadomienia SMS | ❌ | ✅ |
| Eksport danych | ❌ | ✅ |
| Zamowienia w Marketplace | ❌ | ✅ |

> **UWAGA: Tabela ograniczen do rewizji** po specyfikacji kluczowych aplikacji
> (szczegolnie #14 Copilot, #23 Soil Analysis, #64-66 Marketplace).
> Docelowe limity moga sie zmienic na podstawie specyfikacji tych aplikacji.

IMPLEMENTACJA TECHNICZNA (WorkOS MFA SMS):
   1. Po zakonczeniu onboardingu (4.1.2) -> wywolanie WorkOS MFA Enrollment
   2. WorkOS wysyla SMS z kodem (6 cyfr) przez Twilio (konfiguracja w WorkOS)
   3. Uzytkownik wpisuje kod -> WorkOS MFA Verify
   4. Sukces -> update profilu: phone_verified = true
   5. Numer telefonu zapisany w WorkOS + Firestore (UserAuth.phone)

   WorkOS MFA SMS:
   - Koszt: $0 (wliczone w AuthKit, do 1M MAU za darmo)
   - Dostarczanie SMS: przez Twilio (konfigurowane w WorkOS dashboard)
   - Wsparcie: +48 (Polska), +380 (Ukraina), inne EU
   - Backup: jesli SMS nie dotrze w 60s, opcja "Wyslij ponownie" lub "Zadzwon do mnie"
```

### 4.2 Logowanie - Link do logowania (primary flow)

```
EKRAN: Logowanie
   [Logo Meteotrack]

   [Pole: "Email lub numer telefonu"]

   [Przycisk: "Wyslij link do logowania"]  (primary)
   Podpis: "Klikniesz link w emailu i jestes zalogowany"

   ---
   "Wolisz haslo?" [Link: "Zaloguj sie haslem"]
   ---
   "Konto firmowe?" [Link: "Logowanie firmowe"]

   FLOW po kliknieciu "Wyslij link":
   1. Walidacja email/telefonu (inline)
   2. Rate limiting check (WorkOS built-in, niewidoczne dla usera)
   3. Email -> link do logowania | Telefon -> SMS z kodem
   4. EKRAN: "Sprawdz [email/SMS]"
      - Email: "Wyslalismy link na jan.k***@gmail.com"
        "Kliknij link w wiadomosci, zeby sie zalogowac."
        "Nie widzisz? Sprawdz folder SPAM."
      - SMS: "Wyslalismy kod na +48 ***456"
        [Pole: _ _ _ _ _ _ ]
      - [Link: "Wyslij ponownie"] (aktywny po 60s, z odliczaniem: "Wyslij ponownie za 45s")
      - [Link: "Uzyj innej metody"]
   5. Klikniecie linku / wpisanie kodu -> walidacja -> sesja 30 dni
   6. Redirect do ostatniej aktywnej aplikacji lub Dashboard

   EDGE CASES:
   - Link wygasl (po 15 min): "Link wygasl. [Wyslij nowy link]" (jedno klikniecie)
   - Zly kod SMS: "Nieprawidlowy kod. Pozostalo prob: 3" -> po 5 probach lock 15 min
   - Konto nie istnieje: "Nie znalezlismy konta. [Zaloz darmowe konto]"
```

### 4.3 Logowanie - Email + Haslo

```
EKRAN: Logowanie haslem
   [Logo Meteotrack]

   [Pole: "Email"]
   [Pole: "Haslo"]  (z ikonka oka - toggle widocznosci)
   [Checkbox: "Zapamietaj mnie na tym urzadzeniu"]
     Tooltip: "Nie bedziemy prosic o logowanie przez 90 dni na tym urzadzeniu"

   [Przycisk: "Zaloguj sie"]  (primary)

   [Link: "Nie pamietam hasla"]
   ---
   [Link: "Zaloguj sie linkiem (bez hasla)"]  (powrot do primary flow)
     Podpis: "Wyslemy link na email - jedno klikniecie i jestes zalogowany"

   FLOW:
   1. Walidacja credentials via WorkOS AuthKit
   2. Jesli MFA wlaczone -> ekran dodatkowej weryfikacji:
      "Dla Twojego bezpieczenstwa wyslalismy kod na +48 ***456"
      [Pole: _ _ _ _ _ _ ]
   3. Device trust check (90 dni)
   4. Sesja 30-dniowa
```

### 4.4 Zaproszenie dla rodziny

```
KONTEKST: Wlasciciel gospodarstwa (#11) klika "Zapros bliska osobe"

EKRAN: Zaproszenie
   "Daj dostep bliskiej osobie do Twojego gospodarstwa"
   "Osoba dostanie link - kliknie go i bedzie mogla korzystac z Meteotrack
    bez rejestracji i bez hasla."

   [Pole: "Email lub telefon osoby"]
   [Wybor roli]:
     ( ) Pomocnik - "Moze przegladac dane i dodawac wpisy"  (= Worker)
     ( ) Obserwator - "Moze tylko przegladac dane"           (= Viewer)

   [Przycisk: "Wyslij zaproszenie"]

   Po wyslaniu:
   "Zaproszenie wyslane na +48 ***456. Wazne przez 3 dni."
   "Mozesz je cofnac w zakladce 'Uzytkownicy'."

   FLOW:
   1. Wlasciciel podaje email lub telefon + wybiera role
   2. System generuje link z zaproszeniem (72h waznosci)
   3. Link wysylany SMS lub email
   4. Odbiorca klika link
   5. EKRAN dla odbiorcy:
      "Jan Kowalski zaprasza Cie do gospodarstwa 'Kowalski - Radom'."
      "Kliknij ponizej, zeby dolaczyc."
      [Przycisk: "Dolacz do gospodarstwa"]
   6. Auto-rejestracja z user_type: 'family'
   7. EKRAN: Obowiazkowa weryfikacja numeru telefonu
      "Potwierdz swoj numer telefonu, zeby dolaczyc do gospodarstwa"
      Podpis: "Dla bezpieczenstwa musimy potwierdzic Twoja tozsamosc
               zanim uzyskasz dostep do danych gospodarstwa."
      [Pole: "Numer telefonu"]  (prefilled jesli zaproszenie bylo na telefon)
      [Przycisk: "Wyslij kod SMS"]
      -> Standardowy flow weryfikacji (patrz 4.1.3)
      -> Weryfikacja jest OBOWIAZKOWA — nie mozna pominac
   8. Po weryfikacji: phone_verified = true, dostep do gospodarstwa

   AUDIT LOG (wewnetrzny, niewidoczny dla usera):
   "User 'Tomek Kowalski' registered via family invite
    from Owner 'Jan Kowalski' for Farm 'Gospodarstwo Kowalski'
    with role 'Worker'. Date: 2026-03-15"
```

### 4.5 Logowanie firmowe (Enterprise SSO)

```
EKRAN: Logowanie firmowe
   [Logo Meteotrack]

   "Zaloguj sie przez system swojej firmy"
   Podpis: "Uzyj konta firmowego (np. Google, Microsoft) jesli Twoja
            firma jest polaczona z Meteotrack."

   [Pole: "Email firmowy"]
   [Przycisk: "Kontynuuj"]

   FLOW:
   1. System rozpoznaje domene (np. @agro-holding.pl)
   2. Przekierowanie do systemu logowania firmy (np. Microsoft, Google)
   3. Logowanie w systemie firmy (poza Meteotrack)
   4. Powrot do Meteotrack z potwierdzeniem
   5. Auto-utworzenie konta jesli nowy uzytkownik
   6. Przypisanie do gospodarstw na podstawie konfiguracji firmy

   JESLI DOMENA NIEROZPOZNANA:
   "Nie znalezlismy firmy powiazanej z ta domena."
   "Sprobuj [zalogowac sie linkiem] lub skontaktuj sie z administratorem firmy."
```

### 4.6 Pracownik Meteotrack (Google Workspace SSO — auto-detection)

```
KONTEKST: Nowy pracownik Meteotrack dostaje konto @getmeteotrack.com w Google Workspace.
           Nie potrzebuje zadnej rejestracji - system automatycznie go rozpoznaje po domenie.

EKRAN: Standardowy ekran logowania (ten sam co dla rolnikow!)
   [Pole: "Email lub numer telefonu"]  -> wpisuje jan@getmeteotrack.com

   System rozpoznaje domene @getmeteotrack.com -> automatyczny redirect do Google SSO.
   Pracownik NIE musi klikac "Logowanie firmowe" — routing jest automatyczny.
   Jesli juz zalogowany w Chrome = auto-redirect, zero klikniec.

   FLOW:
   1. Pracownik wpisuje email w standardowe pole logowania
   2. System wykrywa domene @getmeteotrack.com (domain-based routing, patrz 4.0)
   3. Automatyczny redirect do Google Sign-In
   4. Google potwierdza tozsamosc (MFA wymuszone przez Google Workspace)
   5. Powrot do Meteotrack:

      NOWY PRACOWNIK (pierwsze logowanie):
        a) Auto-utworzenie konta z user_type: 'staff'
        b) EKRAN: "Witaj w Meteotrack! Jaka jest Twoja rola?"
           ( ) Sales — "Pracuje z rolnikami w terenie"
           ( ) Ops — "Zarzadzam platforma i infrastruktura"
           ( ) Support — "Pomagam klientom rozwiazywac problemy"
           ( ) Admin — "Zarzadzam zespolem i uprawnieniami"
        c) EKRAN: "Podaj swoj numer telefonu"
           "Numer jest potrzebny do alertow systemowych, powiadomien
            z innych aplikacji i kontaktu z klientami."
           [Pole: "Numer telefonu"]  (prefilled +48, wymagane)
           [Przycisk: "Wyslij kod SMS"]
           -> Standardowy flow weryfikacji SMS (patrz 4.1.3)
           -> Weryfikacja jest OBOWIAZKOWA dla pracownikow
           -> Po weryfikacji: phone_verified = true
        d) Na podstawie wyboru roli system przypisuje:
           - Sales -> Panel Sales + CRM (#52) + funkcja "Zaloz konto klientowi" (4.9)
           - Ops -> Ops Dashboard + monitoring + deploymenty
           - Support -> Contact Center (#53) + podglad kont klientow
           - Admin -> Admin Panel + zarzadzanie zespolem + wszystkie panele
        e) Kazdy pracownik dostaje podglad gospodarstw klientow (read-only, z auditem)

      ISTNIEJACY PRACOWNIK:
        a) Sesja 8h (krotsza niz rolnicy - bezpieczenstwo wewnetrzne)
        b) Redirect do ostatniego panelu

   SESJA PRACOWNIKA vs ROLNIKA:
   | Parametr         | Rolnik      | Pracownik Meteotrack |
   |------------------|-------------|----------------------|
   | Czas sesji       | 30 dni      | 8 godzin             |
   | Device trust     | 90 dni      | Brak (logowanie codziennie) |
   | MFA              | Opcjonalne  | Wymuszone przez Google Workspace |
   | Audit log        | Podstawowy  | Rozszerzony (kazda akcja na danych klienta) |
```

### 4.7 Firma B2B z wlasnym SSO (Enterprise SSO — auto-detection)

```
KONTEKST: Firma partnerska (laboratorium, producent nawozow, integrator)
           chce dac swoim pracownikom dostep do portalu Meteotrack.
           Firma ma wlasny Identity Provider (Okta, Azure AD, Google Workspace).

SETUP (jednorazowy, robi admin Meteotrack + IT admin firmy):
   1. Admin Meteotrack tworzy "Organizacje" w WorkOS dla firmy
   2. IT admin firmy konfiguruje polaczenie SSO (SAML/OIDC)
      - Podaje metadata URL swojego IdP (np. Okta, Azure AD)
      - WorkOS generuje ACS URL i Entity ID
   3. Domena firmy dodana do tabeli routingu (patrz 4.0)
   4. Testowe logowanie
   5. Gotowe - pracownicy firmy moga sie logowac

FLOW pracownika firmy (codzienne logowanie):
   EKRAN: Standardowy ekran logowania (ten sam co dla rolnikow!)
   [Pole: "Email lub numer telefonu"]  -> wpisuje anna@laboratorium-xyz.pl

   System rozpoznaje domene @laboratorium-xyz.pl -> automatyczny redirect do SSO firmy.
   Pracownik NIE musi klikac "Logowanie firmowe" — routing jest automatyczny.

   FLOW:
   1. Pracownik wpisuje email w standardowe pole logowania
   2. System wykrywa skonfigurowana domene (domain-based routing, patrz 4.0)
   3. Automatyczny redirect do IdP firmy
   4. Logowanie w systemie firmy (poza Meteotrack)
   5. Powrot do Meteotrack:
      - NOWY PRACOWNIK FIRMY (pierwsze logowanie):
        a) Auto-utworzenie konta z user_type: 'company'
        b) Dostep TYLKO do Partner Portal (#45):
           - Wyniki badan (laboratorium)
           - Oferty / cenniki (producent nawozow)
           - Status zamowien
        c) BRAK dostepu do danych rolnikow (izolacja!)
      - ISTNIEJACY:
        a) Sesja 24h
        b) Redirect do Partner Portal

   UPRAWNIENIA FIRMY B2B:
   | Typ firmy          | Widzi                        | Nie widzi              |
   |--------------------|------------------------------|------------------------|
   | Laboratorium       | Wyniki badan, statusy prob   | Dane rolnikow, pola    |
   | Producent nawozow  | Zamowienia, cenniki          | Wyniki badan, pola     |
   | Integrator tech.   | API docs, sandbox            | Dane produkcyjne       |
   | Firma M&A          | Dane przejmowanego podmiotu  | Inne gospodarstwa      |

   UWAGA: Firmy BEZ wlasnego SSO (mniejsze firmy) rejestruja sie przez
   standardowy flow 4.1 i wybieraja "Firma" na ekranie "Kim jestes?" (4.1.1).
   Ten flow (4.7) dotyczy TYLKO firm z Enterprise SSO.
```

### 4.8 Doradca rolniczy / Agronom

```
KONTEKST: Niezalezny doradca lub agronom zarzadzajacy wieloma gospodarstwami.
           NIE jest rolnikiem, NIE jest pracownikiem firmy.
           Potrzebuje dostepu do wielu farm z jednego konta.

REJESTRACJA:
   Standardowa rejestracja (4.1) -> ekran "Kim jestes?" (4.1.1) -> wybiera "Doradca"
   -> Onboarding doradcy (4.1.2 -> #12 Smart Onboarding)

LOGOWANIE:
   - Identyczne jak rolnika (link na email lub haslo)
   - Po zalogowaniu: Farm Switcher z lista gospodarstw klientow
   - Kazda farma klienta z osobnymi uprawnieniami (RBAC per farm)

DOSTEP DO GOSPODARSTW (po rejestracji doradca ma 0 farm):
   a) ZAPROSZENIE OD ROLNIKA:
      Rolnik w swoim koncie (#11) -> "Dodaj doradce"
      -> Podaje email doradcy -> Doradca dostaje zaproszenie
      -> Po akceptacji: rola "Manager" na farmie rolnika
      -> Doradca widzi farme w swoim Farm Switcher

   b) FARMA DEMO (do testow):
      Podczas onboardingu moze wybrac "Chce najpierw przetestowac"
      -> System tworzy farme demo (10 ha, freemium)
      Limit: 1 farma demo per konto

DASHBOARD DORADCY (po zalogowaniu):
   ┌─────────────────────────────────────────────────────────┐
   │  🏠 Wszystkie gospodarstwa (5)              ▼           │
   ├─────────────────────────────────────────────────────────┤
   │                                                         │
   │   Kowalski - Radom (Manager)           156 ha          │
   │   Nowak - Kielce (Manager)              80 ha          │
   │   Wisniewski - Lublin (Manager)        230 ha          │
   │   Agro-Holding Mazury (Manager)        420 ha          │
   │   Moja farma demo (Admin)               10 ha          │
   │                                                         │
   │   Laczna powierzchnia: 896 ha                          │
   │   ──────────────────────────────────────────────       │
   │   📊 Raport zbiorczy    📋 Porownanie farm             │
   │                                                         │
   └─────────────────────────────────────────────────────────┘
```

### 4.9 Funkcja: Zaloz konto klientowi (Sales pre-provisioning)

```
KONTEKST: To NIE jest osobny auth flow — to funkcja dostepna w panelu Sales
           dla pracownikow Meteotrack z rola "Sales" (logowanie przez 4.6).

           Handlowiec terenowy jedzie do rolnika, pomaga zalozyc konto,
           prezentuje platforme. Loguje sie przez Google Workspace SSO (4.6),
           a nastepnie uzywa tej funkcji w swoim panelu CRM.

KTO MA DOSTEP: Pracownicy @getmeteotrack.com z rola "Sales" (wybrana w 4.6)

EKRAN w panelu Sales (#52):
   [Przycisk: "Zaloz konto nowemu klientowi"]

   [Pole: "Email lub telefon rolnika"]
   [Pole: "Imie i nazwisko"]
   [Pole: "Szacunkowa powierzchnia (ha)"]
   [Pole: "Region"]

   [Przycisk: "Wyslij zaproszenie"]

   FLOW:
   1. System tworzy konto pre-provisioned (status: "zaproszone")
   2. Rolnik dostaje SMS/email:
      "Jan z Meteotrack zaprasza Cie do darmowego konta.
       Kliknij link, zeby zaczac: [LINK]"
   3. Rolnik klika -> od razu w onboardingu (konto juz istnieje, omija rejestracje)
   4. Handlowiec widzi w CRM: "Kowalski - zaproszony, oczekuje"
   5. Po aktywacji przez rolnika: "Kowalski - aktywny"

   AUDIT LOG:
   "Account for 'Jan Kowalski' pre-provisioned by Sales 'Adam Nowak'.
    Channel: field-visit. Date: 2026-03-15"

   UPRAWNIENIA HANDLOWCA:
   - Moze tworzyc konta rolnikom (pre-provisioning)
   - NIE ma dostepu do danych rolnikow po ich aktywacji
   - Widzi TYLKO: status konta (aktywny/nieaktywny), plan, ha
   - Pelny dostep do Sales CRM (#52)
```

### 4.10 Odzyskiwanie dostepu

```
FLOW A: Uzytkownik bez hasla (loguje sie linkiem)
   1. "Nie moge sie zalogowac" -> "Wyslij nowy link do logowania" (jedno klikniecie)
   2. Jesli email/telefon nieaktualny:
      "Nie masz dostepu do tego emaila/telefonu?"
      [Link: "Skontaktuj sie z nami"] -> formularz z opisem problemu

FLOW B: Uzytkownik z haslem
   1. "Nie pamietam hasla" -> "Wyslemy link do ustawienia nowego hasla"
   2. EKRAN nowego hasla:
      [Pole: "Nowe haslo"]
      [Pole: "Powtorz haslo"]
      Wymagania (pokazane na zywo, zielone ptaszki):
        ✅ Minimum 8 znakow
        ✅ Co najmniej 1 duza litera
        ✅ Co najmniej 1 cyfra
   3. Po zmianie: "Haslo zmienione. Wylogowano ze wszystkich urzadzen."

FLOW C: Zablokowane konto
   1. Po 5 nieudanych probach:
      "Konto chwilowo zablokowane ze wzgledow bezpieczenstwa."
      "Sprobuj za 15 minut lub [zaloguj sie linkiem na email]."
   2. Po 3 blokadach:
      "Wielokrotne nieudane proby logowania."
      "Skontaktuj sie z nami: pomoc@getmeteotrack.com lub 800-XXX-XXX"
```

### 4.11 Usuwanie konta (Soft Delete — 3-fazowy proces manualny)

> **RODO/GDPR Art. 17**: Prawo do usuniecia danych ("prawo do bycia zapomnianym").
> Implementacja jako 3-fazowy proces z potwierdzeniem na kazdym etapie.
> **EU Reg. 1107/2009 Art. 67**: Zapisy rolnicze (zabiegi, plany nawozowe) musza byc
> przechowywane przez 3 lata — nawet jesli uzytkownik usunie konto.
> **UODO**: Brak czesciowych imion/nazw po anonimizacji — pelne czyszczenie danych osobowych.

#### 4.11.1 Fazy usuwania konta

```
PHASE 1: DEZAKTYWACJA (odwracalna)
   Kto moze zainicjowac:
   - Wlasciciel konta (self)
   - Pracownik Meteotrack z uprawnieniem staff.users.manage

   Akcje:
   1. account_status: 'active' → 'pending_deletion'
   2. Firebase Auth: disabled (blokada logowania)
   3. deletion_requested_at: Timestamp (teraz)
   4. deletion_requested_by: uid osoby inicjujacej

   Efekt:
   - Uzytkownik nie moze sie zalogowac
   - Dane pozostaja nienaruszone
   - Mozna cofnac (Phase 1 reversal)

   Cloud Function: requestAccountDeletion

PHASE 1 REVERSAL: PRZYWROCENIE KONTA (cofniecie dezaktywacji)
   Kto moze cofnac:
   - Wlasciciel konta (self — jesli ma aktywna sesje lub przez support)
   - Pracownik Meteotrack z uprawnieniem staff.users.manage

   Akcje:
   1. account_status: 'pending_deletion' → 'active'
   2. Firebase Auth: enabled (przywrocenie logowania)
   3. Czyszczenie pol: deletion_requested_at, deletion_requested_by

   Cloud Function: cancelAccountDeletion

PHASE 2: ANONIMIZACJA (NIEODWRACALNE!)
   Kto moze wykonac:
   - Wlasciciel konta (self — wymaga jawnego potwierdzenia)
   - Pracownik Meteotrack z uprawnieniem staff.users.manage

   Akcje:
   1. Hard delete danych osobowych z dokumentu users/{uid}:
      - email → usuniety
      - phone → usuniety
      - display_name → usuniety
      - photo_url → usuniety
   2. Anonimizacja zdenormalizowanych referencji:
      - farm_members[].display_name → "Usuniety uzytkownik"
      - farm_members[].email → usuniety
      - invitations[].invited_by_name → "Usuniety uzytkownik"
   3. Firebase Auth user: DELETED (nie disabled — pelne usuniecie)
   4. account_status: 'pending_deletion' → 'anonymized'
   5. anonymized_at: Timestamp (teraz)

   Zachowane dane (retencja prawna):
   - Rekordy historyczne (zabiegi, plany nawozowe) z autorem "Usuniety uzytkownik"
   - Audit logs (2 lata retencji)
   - Dokument users/{uid} z account_status: 'anonymized' (bez danych osobowych)

   Cloud Function: executeAccountAnonymization

PHASE 3: PURGE (ostateczne usuniecie — staff only)
   Kto moze wykonac:
   - TYLKO pracownik Meteotrack z uprawnieniem admin.full_access

   Warunek:
   - account_status == 'anonymized'
   - Minela wymagana retencja prawna (3 lata dla zapisow rolniczych)

   Akcje:
   1. Usuniecie dokumentu users/{uid}
   2. Usuniecie wszystkich wpisow farm_members[] dla tego uid

   Cloud Function: purgeAnonymizedAccount
```

#### 4.11.2 Frontend: Usuwanie konta (Settings > Profile)

```
SEKCJA: "Usuwanie konta" (na dole zakladki Profil w Ustawieniach)

STAN: account_status == 'active'
   Tekst: "Jesli chcesz usunac swoje konto, najpierw je dezaktywujemy.
           Bedziesz mogl je przywrocic przed trwala anonimizacja danych."
   [Przycisk: "Dezaktywuj konto"]  (destructive, czerwony border)

   Po kliknieciu -> DIALOG POTWIERDZENIA:
   "Czy na pewno chcesz dezaktywowac konto?"
   "Po dezaktywacji nie bedziesz mogl sie logowac.
    Mozesz przywrocic konto w dowolnym momencie kontaktujac sie z nami."
   [Przycisk: "Tak, dezaktywuj"]  [Link: "Anuluj"]

STAN: account_status == 'pending_deletion'
   Tekst ostrzezenia (zolte tlo, field.warning):
   "Twoje konto zostalo dezaktywowane [data].
    Mozesz je przywrocic lub przejsc do trwalego usuniecia danych."

   [Przycisk: "Przywroc konto"]  (primary, zielony)

   --- separator ---

   Tekst (czerwone tlo, field.danger):
   "UWAGA: Anonimizacja danych jest NIEODWRACALNA.
    Wszystkie Twoje dane osobowe (email, telefon, imie) zostana trwale usuniete.
    Historia zabiegow i planow zostanie zachowana z autorem 'Usuniety uzytkownik'."

   [Przycisk: "Anonimizuj moje dane"]  (destructive, czerwony)

   Po kliknieciu -> DIALOG z JAWNYM POTWIERDZENIEM:
   "Wpisz 'USUN MOJE DANE' aby potwierdzic:"
   [Pole tekstowe]
   [Przycisk: "Potwierdzam — usun dane trwale"]  (disabled do momentu wpisania frazy)
```

### 4.12 Przelaczanie kontekstu miedzy kontami (cross-account farm access)

> **Kontekst**: Uzytkownik moze byc czlonkiem farm nalezacych do roznych kont (accounts).
> Np. doradca zaproszony do farm kilku roznych rolnikow. Kazda farma nalezy do innego konta.
> System musi poprawnie rozpoznawac kontekst konta przy operacjach na farmie.

#### 4.12.1 Mechanizm cross-account access

```
CUSTOM CLAIM: team_accounts
   Dodawany do Firebase Auth token przy akceptacji zaproszenia do farmy.
   Zawartosc: tablica account_id kont, do ktorych farm uzytkownik ma dostep.
   Przyklad: { team_accounts: ['acc_abc123', 'acc_def456'] }

   Aktualizacja claim:
   - acceptFarmInvitation: dodaje account_id do team_accounts (jesli nowy)
   - removeFarmMember: usuwa account_id z team_accounts
     (tylko gdy to ostatnie membership na danym koncie)

RESOLVE ACCOUNT ID:
   Funkcja resolveAccountId() (backend) rozwiazuje kontekst konta:
   1. Staff impersonation: priorytet najwyzszy (__impersonate_uid)
   2. Farm context override: __account_id z requestu
   3. Default: uid wywolujacego

   Walidacja __account_id override:
   - Sprawdza czy account_id jest w team_accounts custom claim wywolujacego
   - LUB czy wywolujacy jest staff (@getmeteotrack.com)
   - Odrzuca jesli brak uprawnien

FIRESTORE RULES (nowa funkcja):
   isAccountOwnerOrTeamMember(accountId):
     return request.auth.uid == accountId
            || accountId in request.auth.token.team_accounts;
```

#### 4.12.2 Frontend: FarmContext i auto-inject

```
FarmContext (React context):
   - Wykrywa farmy cross-account (farm.account_id != currentUser.uid)
   - Ustawia __account_id override przez setFarmAccountId()
   - Czysci override przy przelaczeniu na wlasna farme

firebase-callable.ts (wrapper na Cloud Functions):
   - Auto-inject __account_id do kazdego wywolania Cloud Function
   - Priorytet:
     1. Impersonation context (staff) — najwyzszy
     2. Farm context (__account_id z FarmContext) — dla team members
     3. Brak override — domyslnie uid wywolujacego
```

### 4.13 Flow zaproszenia dla nowych uzytkownikow (invitation deep link)

> **Kontekst**: Istniejacy uzytkownik zaprasza nowa osobe do farmy.
> Zaproszony dostaje link, ktory prowadzi do uproszczonej rejestracji.

```
URL ZAPROSZENIA:
   https://app.getmeteotrack.com/login?invite=INV_ID&farm=FARM_ID&account=ACC_ID

FLOW:
   1. Login page wykrywa parametry URL: invite, farm, account
   2. Zapisuje do sessionStorage jako 'meteotrack_pending_invite':
      { invite_id: INV_ID, farm_id: FARM_ID, account_id: ACC_ID }
   3. Uzytkownik loguje sie / rejestruje normalnie (Magic Link / haslo)
   4. Po autentykacji:
      a) System wykrywa pending invite w sessionStorage
      b) Redirect do: /register/verify-phone?role=invited
         - POMIJA ekran "Kim jestes?" (4.1.1) — rola wynika z zaproszenia
         - POMIJA onboarding (#12) — nie potrzebny dla zaproszonych
      c) Weryfikacja numeru telefonu (obowiazkowa)
   5. Po weryfikacji telefonu:
      a) Wywolanie acceptFarmInvitation() z danymi z sessionStorage
      b) Force refresh Firebase token (nowe custom claims: team_accounts)
      c) Czyszczenie sessionStorage (meteotrack_pending_invite)
      d) Redirect do /dashboard (farma z zaproszenia jako aktywna)

EDGE CASES:
   - Zaproszenie wygaslo: "To zaproszenie wygaslo. Popros o nowe zaproszenie."
   - Zaproszenie juz zaakceptowane: "To zaproszenie zostalo juz wykorzystane."
   - Email juz istnieje na innej farmie tego konta: "Ten adres email
     jest juz uzywany w tym gospodarstwie. Skontaktuj sie z wlascicielem."
```

### 4.14 Unikalnosc email per konto (zaproszenia do farm)

> **Zasada**: W obrebie jednego konta (account) kazdy adres email moze wystepowac
> tylko raz — we wszystkich farmach tego konta lacznie.
> Zapobiega to duplikatom czlonkow i zaproszen w ramach jednego konta.

```
WALIDACJA:
   inviteFarmMember:
   1. Pobiera WSZYSTKIE farmy w koncie (account_id)
   2. Sprawdza czy email juz istnieje wsrod:
      - Aktywnych czlonkow (farm_members[].email) DOWOLNEJ farmy w koncie
      - Oczekujacych zaproszen (invitations[].email) DOWOLNEJ farmy w koncie
   3. Jesli duplikat:
      Blad: "Ten adres email jest juz uzywany w Twoim koncie
             (farma: [nazwa_farmy]). Uzyj innego adresu."

   acceptFarmInvitation:
   1. Ponowna walidacja unikalnosci email (race condition guard)
   2. Sprawdza WSZYSTKIE farmy w koncie (account_id) zaproszenia
   3. Jesli duplikat (ktos zdazyl zaakceptowac wczesniej):
      Blad: "Ten adres email jest juz zarejestrowany w tym koncie."

UZASADNIENIE:
   - Jeden uzytkownik = jeden email per konto
   - Zapobiega sytuacji gdzie ta sama osoba jest zaproszona wielokrotnie
     pod roznym emailem / na rozne farmy tego samego konta
   - NIE blokuje tego samego email na roznych kontach
     (doradca moze byc czlonkiem farm roznych kont)
```

---

## 5. Zarzadzanie sesjami

### 5.1 Parametry sesji per typ uzytkownika

| Parametr | Rolnik / Rodzina | Doradca | Pracownik Meteotrack | Partner B2B |
|----------|:----------------:|:-------:|:--------------------:|:-----------:|
| **Czas sesji** | 30 dni | 30 dni | 8 godzin | 24 godziny |
| **Device trust** | 90 dni | 90 dni | Brak | 30 dni |
| **Max urzadzen** | 5 | 5 | 3 | 2 |
| **MFA na logowaniu** | Nie | Nie | Przez Google Workspace | Przez IdP firmy |
| **Audit level** | Podstawowy | Podstawowy | Rozszerzony | Podstawowy |

### 5.2 Parametry wspolne

| Parametr | Wartosc | Uzasadnienie |
|----------|---------|--------------|
| **Link do logowania (email) expiry** | 15 minut | Bezpieczenstwo vs UX |
| **Kod SMS expiry** | 5 minut | Krotszy bo latwiejszy do przechwycenia |
| **Zaproszenie dla rodziny expiry** | 72 godziny | Czas na przekazanie |
| **Token refresh** | Co 1 godzine (silent) | Bezszwowe odswiezanie |
| **Session storage** | HttpOnly Secure Cookie (web) / Keychain (iOS) / Keystore (Android) | Best practices per platforma |

### 5.3 MFA - kiedy wymagane

| Operacja | MFA wymagane | Metoda |
|----------|:------------:|--------|
| Zwykle logowanie | Nie | - |
| Zmiana hasla | Tak | OTP (email/SMS) |
| Zmiana emaila | Tak | OTP na stary email |
| Usuwanie konta | Tak | OTP + potwierdzenie tekstowe |
| Transfer ownership farmy | Tak | OTP + potwierdzenie |
| Zmiana planu billing | Tak | OTP |
| Eksport danych (RODO) | Tak | OTP |
| Dodanie uzytkownika Admin | Tak | OTP |

### 5.4 Zarzadzanie urzadzeniami

```
EKRAN: Twoje urzadzenia (w Settings)

   Aktualne urzadzenie:
   [iPhone 15 Pro - Safari]  ✅ Teraz aktywne
   Ostatnia aktywnosc: teraz
   Lokalizacja: Warszawa, PL

   Inne urzadzenia:
   [Samsung Galaxy S23 - Chrome]
   Ostatnia aktywnosc: 2 dni temu
   Lokalizacja: Radom, PL
   [Przycisk: "Wyloguj"]

   [MacBook Pro - Firefox]
   Ostatnia aktywnosc: 5 dni temu
   Lokalizacja: Warszawa, PL
   [Przycisk: "Wyloguj"]

   ---
   [Przycisk: "Wyloguj ze wszystkich urzadzen"]  (destructive, czerwony)
```

---

## 6. Bezpieczenstwo

### 6.1 Wbudowane (WorkOS)

| Feature | Status | Opis |
|---------|--------|------|
| Rate limiting | Automatyczne | Ochrona przed brute force |
| Brute force protection | Automatyczne | Blokada po nieudanych probach |
| Device fingerprinting | Automatyczne | Rozpoznawanie znanych urzadzen |
| CSRF protection | Automatyczne | Token-based |
| XSS protection | Automatyczne | Sanityzacja inputow |

### 6.2 Do implementacji

| Feature | Priorytet | Opis |
|---------|-----------|------|
| **Suspicious login alerts** | P1 | Email + push przy logowaniu z nowego urzadzenia/lokalizacji |
| **Session revocation** | P1 | Owner moze uniewazniac sesje swoich family members |
| **IP whitelisting** | P2 | Opcja dla enterprise tier |
| **Geo-fencing** | P3 | Alerty przy logowaniu spoza PL/EU |
| **Login history** | P1 | Lista ostatnich logowan z detalami |

### 6.3 Polityka hasel (dla metody email+haslo)

| Regula | Wartosc |
|--------|---------|
| Minimalna dlugosc | 8 znakow |
| Wymagane | 1 duza litera + 1 cyfra |
| Blokada po nieudanych probach | 5 prob -> 15 min lock |
| Historia hasel | Ostatnie 5 (nie mozna powtorzyc) |
| Wygasanie | Brak (nie wymuszamy rotacji) |
| Compromised password check | WorkOS built-in (HaveIBeenPwned) |

---

## 7. Architektura techniczna

> **DDD**: Cala logika auth zaimplementowana w bounded context `iam`
> (`packages/contexts/iam/`) wedlug wzorca heksagonalnego (porty i adaptery).
> Patrz sekcja 7.9 po szczegolowe mapowanie spec → kod.

### 7.1 Stack

| Warstwa | Technologia | Rola |
|---------|-------------|------|
| **Identity Provider** | WorkOS | Centralna obsluga auth |
| **Web SDK** | `@workos-inc/authkit-nextjs` lub `@workos-inc/node` | Integracja web |
| **Mobile SDK** | WorkOS REST API + custom SDK wrapper | iOS (Swift) / Android (Kotlin) |
| **Session store** | Firebase Auth Custom Tokens + Firestore | Sesje, device trust |
| **SMS delivery** | Twilio | Magic Link SMS, OTP |
| **Email delivery** | SendGrid (Twilio) | Magic Link email, alerty |
| **Audit log store** | Firestore (collection: `audit_logs`) | Wszystkie eventy auth |
| **Cache** | Firebase Realtime DB lub Memorystore (Redis) | Rate limiting, session cache |
| **NIP validation** | GUS BIR1 API (REGON) + VIES (EU) | Auto-lookup firm po NIP, $0 |
| **Form config** | Firestore (collection: `config/forms/*`) | Schema-driven forms, admin-editable |
| **Translations (i18n)** | Firestore (collection: `config/i18n/{locale}`) | Osobny system, per-locale |
| **Config versioning** | Firestore (subcollection: `config/forms/{id}/versions/*`) | Pelny audit + rollback |

### 7.2 Flow diagram - Token Management

```
┌──────────────────────────────────────────────────────────────────────┐
│                    AUTH TOKEN FLOW                                     │
├──────────────────────────────────────────────────────────────────────┤
│                                                                       │
│  CLIENT (Web/Mobile)                                                  │
│  ┌────────────────────┐                                               │
│  │ 1. Login request   │                                               │
│  │    (email/magic/   │                                               │
│  │     sso)           │                                               │
│  └─────────┬──────────┘                                               │
│            │                                                          │
│            ▼                                                          │
│  ┌────────────────────┐     ┌────────────────────┐                    │
│  │ 2. WorkOS AuthKit  │────►│ 3. WorkOS validates │                   │
│  │    (redirect)      │     │    + returns tokens │                   │
│  └────────────────────┘     └─────────┬──────────┘                    │
│                                       │                               │
│                                       ▼                               │
│  ┌────────────────────────────────────────────────────────────┐       │
│  │ 4. Meteotrack API Gateway (Cloud Function)                 │       │
│  │    - Weryfikuje WorkOS access token                        │       │
│  │    - Pobiera farm_memberships z Firestore                  │       │
│  │    - Generuje Firebase Custom Token z claims:              │       │
│  │      { uid, workos_id, farms: [{id, role}], active_farm }  │       │
│  │    - Zwraca: { firebase_token, user_profile, farms }       │       │
│  └─────────┬──────────────────────────────────────────────────┘       │
│            │                                                          │
│            ▼                                                          │
│  ┌────────────────────┐                                               │
│  │ 5. Client stores:  │                                               │
│  │    - Firebase token │                                              │
│  │      (auth state)  │                                               │
│  │    - Active farm   │                                               │
│  │      context       │                                               │
│  │    - User profile  │                                               │
│  │      (cache)       │                                               │
│  └────────────────────┘                                               │
│                                                                       │
│  KAZDY KOLEJNY REQUEST:                                               │
│  Authorization: Bearer <firebase_token>                               │
│  X-Farm-Context: <active_farm_id>                                     │
│                                                                       │
└──────────────────────────────────────────────────────────────────────┘
```

### 7.3 Firestore Data Model

> **DDD**: Ponizsze interfejsy Firestore sa **modelem persystencji** (infrastruktura).
> Logika biznesowa zyje w **domain entities** (`User` AggregateRoot, `Session` Entity)
> w `packages/contexts/iam/src/domain/`. Adapter `FirestoreUserRepository` mapuje
> miedzy domena a Firestore. Patrz sekcja 7.9.6.

```typescript
// Collection: users/{userId}
interface UserAuth {
  id: string;                    // Firebase UID
  workos_id: string;             // WorkOS user ID
  email: string;
  phone?: string;                // numer telefonu (format: +48XXXXXXXXX)
  phone_verified: boolean;       // czy numer zweryfikowany przez SMS (WorkOS MFA)
  verification_level: 'basic' | 'full';  // basic = bez tel., full = tel. zweryfikowany
  user_type: 'farmer' | 'advisor' | 'company' | 'partner' | 'staff' | 'family';
  staff_role?: 'sales' | 'ops' | 'support' | 'admin';  // tylko dla staff
  partner_type?: 'company' | 'individual';             // tylko dla partner
  auth_method: 'magic_link' | 'password' | 'sso';
  mfa_enabled: boolean;
  created_at: Timestamp;
  last_login: Timestamp;
  login_count: number;
  account_status: AccountStatus;
  deletion_requested_at?: Timestamp;   // kiedy zainicjowano usuwanie konta (Phase 1)
  deletion_requested_by?: string;      // uid osoby ktora zainicjowala (self lub staff)
  anonymized_at?: Timestamp;           // kiedy wykonano anonimizacje (Phase 2)
}

type AccountStatus = 'active' | 'suspended' | 'pending_deletion' | 'anonymized' | 'deleted';

// Collection: users/{userId}/devices/{deviceId}
interface TrustedDevice {
  id: string;
  device_name: string;           // "iPhone 15 Pro"
  browser?: string;              // "Safari 17"
  os: string;                    // "iOS 17.4"
  fingerprint: string;           // WorkOS device fingerprint
  trusted_at: Timestamp;
  trusted_until: Timestamp;      // +90 days
  last_used: Timestamp;
  ip_address: string;
  location?: {
    city: string;
    country: string;
  };
}

// Collection: users/{userId}/sessions/{sessionId}
interface AuthSession {
  id: string;
  device_id: string;
  workos_session_id: string;
  created_at: Timestamp;
  expires_at: Timestamp;         // +30 days
  last_activity: Timestamp;
  ip_address: string;
  active: boolean;
}

// Collection: audit_logs/{logId}
interface AuthAuditLog {
  id: string;
  user_id: string;
  event_type:
    | 'login_success'
    | 'login_failed'
    | 'logout'
    | 'register'
    | 'password_reset'
    | 'mfa_challenge'
    | 'mfa_success'
    | 'mfa_failed'
    | 'session_revoked'
    | 'device_trusted'
    | 'device_removed'
    | 'family_invite_sent'
    | 'family_invite_accepted'
    | 'sso_login'
    | 'suspicious_login'
    | 'phone_verification_sent'
    | 'phone_verification_success'
    | 'phone_verification_failed'
    | 'phone_verification_skipped'    // tylko rolnik (dobrowolna)
    | 'account_deletion_requested'    // Phase 1: dezaktywacja konta
    | 'account_deletion_cancelled'    // cofniecie Phase 1
    | 'account_anonymized'            // Phase 2: anonimizacja danych (NIEODWRACALNE)
    | 'account_purged';               // Phase 3: usuniecie dokumentu (staff only)
  timestamp: Timestamp;
  ip_address: string;
  user_agent: string;
  device_id?: string;
  farm_id?: string;
  metadata: Record<string, unknown>;  // dodatkowe dane per event type
}
```

### 7.4 API Endpoints (Cloud Functions)

> **DDD**: Endpointy auth sa zaimplementowane jako Cloud Functions w `ctx-iam`
> i re-eksportowane przez API Gateway (`packages/api-gateway/`).
> Nowy routing: `/api/v1/iam/*`. Stary routing `/api/auth/*` zachowany dla kompatybilnosci.
> Kazdy endpoint wywoluje odpowiedni Command/Query Handler (CQRS) — patrz 7.9.5.

```
POST   /api/auth/magic-link          # Wyslij magic link (email/SMS)
POST   /api/auth/magic-link/verify   # Weryfikuj magic link token
POST   /api/auth/login               # Login email+haslo
POST   /api/auth/register            # Rejestracja nowego usera
POST   /api/auth/logout              # Wylogowanie (invalidate session)
POST   /api/auth/logout-all          # Wylogowanie ze wszystkich urzadzen
POST   /api/auth/refresh             # Odswiez token
POST   /api/auth/mfa/challenge       # Rozpocznij MFA challenge
POST   /api/auth/mfa/verify          # Weryfikuj MFA kod

POST   /api/auth/password/reset      # Wyslij link reset hasla
POST   /api/auth/password/change     # Zmien haslo (wymaga MFA)

POST   /api/auth/family/invite       # Wyslij family magic link
GET    /api/auth/family/invite/:token # Weryfikuj family invite

GET    /api/auth/devices             # Lista zaufanych urzadzen
DELETE /api/auth/devices/:id         # Usun zaufane urzadzenie

GET    /api/auth/sessions            # Lista aktywnych sesji
DELETE /api/auth/sessions/:id        # Uniewaznij sesje

POST   /api/auth/nip/validate         # Walidacja checksum + auto-lookup GUS BIR1
GET    /api/auth/nip/lookup/:nip     # Lookup GUS po NIP (cache 24h)

POST   /api/auth/phone/send-code     # Wyslij kod weryfikacyjny SMS (WorkOS MFA)
POST   /api/auth/phone/verify        # Weryfikuj kod SMS
POST   /api/auth/phone/resend        # Wyslij ponownie kod SMS
GET    /api/auth/phone/status         # Status weryfikacji telefonu

POST   /api/auth/sso/init           # Rozpocznij SSO flow
POST   /api/auth/sso/callback       # SSO callback

GET    /api/auth/audit-log           # Historia zdarzen auth (paginowana)

# --- Staff Impersonation (onCall / Callable) ---
CALL   listUsersForStaff            # Lista userow do impersonation (requireStaff)
CALL   getClientAccountForStaff     # Dane klienta do impersonation (requireStaff)

# --- Account Deletion (Soft Delete — 3-phase manual process) ---
CALL   requestAccountDeletion        # Phase 1: dezaktywacja, blokada logowania
CALL   cancelAccountDeletion         # Cofniecie Phase 1 (przywrocenie konta)
CALL   executeAccountAnonymization   # Phase 2: NIEODWRACALNE — hard delete danych osobowych
CALL   purgeAnonymizedAccount        # Phase 3: staff only — usuniecie dokumentu po retencji

# --- Farm Invitations (team members) ---
CALL   inviteFarmMember              # Zaproszenie do farmy (sprawdza unikalnosc email per account)
CALL   acceptFarmInvitation          # Akceptacja zaproszenia (sprawdza unikalnosc email per account)
CALL   removeFarmMember              # Usuniecie czlonka z farmy (cleanup team_accounts claim)

POST   /api/auth/workos/webhook     # WorkOS webhook handler

# --- Config & i18n (shared service, uzywa cala platforma) ---
GET    /api/config/forms/:formId    # Pobierz schema formularza (z cache)
PUT    /api/config/forms/:formId    # Zapisz schema (superadmin, tworzy wersje)
GET    /api/config/forms/:formId/versions          # Lista wersji
GET    /api/config/forms/:formId/versions/:version  # Konkretna wersja
POST   /api/config/forms/:formId/rollback/:version  # Rollback do wersji

GET    /api/config/i18n/:locale     # Pobierz tlumaczenia per jezyk (z cache)
PUT    /api/config/i18n/:locale     # Zapisz tlumaczenia (superadmin)
POST   /api/config/i18n/export      # Eksport JSON per locale (do tlumacza)
POST   /api/config/i18n/import      # Import JSON per locale (od tlumacza)
```

### 7.5 Schema-driven forms (config platform-wide)

> **Zasada**: Formularze w calej platformie Meteotrack (71 aplikacji) sa renderowane
> z konfiguracji w Firestore, NIE z hardcoded JSX/TSX. Admin (superadmin) moze zmieniac
> pola, widocznosc, wymagalnosc i kolejnosc bez deployu kodu.
> Ta sekcja definiuje architekture wspolna dla calej platformy — Auth (#10) jest
> pierwsza aplikacja, ktora z niej korzysta.

```typescript
// ============================================================
// FIRESTORE: config/forms/{formId}
// Przyklad formId: 'auth-registration', 'auth-kim-jestes',
//   'onboarding-farmer', 'profile-company', 'farm-settings'
// ============================================================

interface FormSchema {
  id: string;                        // np. 'auth-registration'
  app_id: number;                    // np. 10 (Auth), 12 (Onboarding), 11 (Account)
  version: number;                   // auto-increment przy kazdym zapisie
  updated_by: string;                // email superadmina
  updated_at: Timestamp;
  status: 'active' | 'draft' | 'archived';

  sections: FormSection[];
}

interface FormSection {
  id: string;                        // np. 'company-details'
  order: number;                     // kolejnosc sekcji (admin moze zmieniac)

  title_key: string;                 // klucz i18n: 'form.auth_reg.section.company_details'
  description_key?: string;          // klucz i18n: 'form.auth_reg.section.company_details.desc'

  visibility: UserTypeVisibility;    // per user_type: widoczna / ukryta
  fields: FormField[];
}

interface FormField {
  id: string;                        // np. 'nip', 'company_name', 'cooperation_type'
  type: FieldType;
  order: number;

  // Klucze i18n (tlumaczenia w osobnej kolekcji config/i18n/{locale})
  label_key: string;                 // 'field.nip.label'
  placeholder_key?: string;          // 'field.nip.placeholder'
  hint_key?: string;                 // 'field.nip.hint'
  error_keys?: {                     // 'field.nip.error.invalid', 'field.nip.error.required'
    required?: string;
    invalid?: string;
    too_short?: string;
    too_long?: string;
    custom?: string;
  };

  // Reguly per user_type
  rules: {
    [user_type: string]: {           // 'farmer' | 'advisor' | 'company' | 'partner' | ...
      visible: boolean;
      required: boolean;
      readonly?: boolean;            // np. nazwa firmy po auto-fill z GUS
    };
  };

  // Walidacja
  validation?: {
    type?: 'nip' | 'email' | 'phone' | 'regon' | 'pesel' | 'postal_code';
    min_length?: number;
    max_length?: number;
    pattern?: string;                // regex
    custom_validator?: string;       // nazwa walidatora w kodzie (np. 'nipChecksum')
  };

  // Opcje (dla select, multiselect, radio, checkbox-group)
  options?: {
    value: string;
    label_key: string;               // klucz i18n: 'option.cooperation.affiliate'
    default?: boolean;
  }[];

  // Warunkowa widocznosc (np. NIP widoczne tylko gdy partner_type = 'company')
  depends_on?: {
    field: string;                   // id innego pola w tym formularzu
    operator: 'eq' | 'neq' | 'in' | 'not_in' | 'exists';
    value: string | string[] | boolean;
  };

  // Specjalne zachowania
  features?: {
    gus_lookup?: boolean;            // auto-lookup GUS po wpisaniu NIP
    auto_fill_fields?: string[];     // ktore pola wypelnic z GUS (np. ['company_name'])
    phone_format?: string;           // '+48' prefix
  };
}

type FieldType =
  | 'text'
  | 'email'
  | 'phone'
  | 'number'
  | 'nip'
  | 'select'
  | 'multiselect'
  | 'radio'
  | 'checkbox'
  | 'checkbox_group'
  | 'textarea'
  | 'map'                           // pole na mapie (#12 onboarding)
  | 'date'
  | 'file';

type UserTypeVisibility = {
  [K in 'farmer' | 'advisor' | 'company' | 'partner' | 'staff' | 'family']: 'visible' | 'hidden';
};
```

**Formularze do zdefiniowania (auth #10):**

| Form ID | Ekran | Sekcje |
|---------|-------|--------|
| `auth-kim-jestes` | 4.1.1 "Kim jestes?" | 1: segmentacja (4 karty) |
| `auth-registration-company` | 4.1.2 Firma | 1: dane firmy (NIP + checkboxy) |
| `auth-registration-partner` | 4.1.2 Partner | 1: dane partnera (NIP/osoba + checkboxy) |
| `auth-phone-verification` | 4.1.3 Weryfikacja tel. | 1: numer telefonu |
| `auth-staff-onboarding` | 4.6 Pracownik | 1: wybor roli, 2: numer tel. |

> **UWAGA**: Formularze dla innych aplikacji (#11, #12, #14, ...) beda definiowane
> w specyfikacjach tych aplikacji, ale korzystaja z tej samej infrastruktury
> config/forms + DynamicForm renderer.

### 7.6 System i18n (translations)

> **Zasada**: Tlumaczenia sa w **osobnej kolekcji** Firestore, NIE embedded w schemacie formularzy.
> Kazdy jezyk to osobny dokument. Klucze sa hierarchiczne (dot notation).
> Tlumacz moze pracowac z eksportem JSON bez dostepu do admin panelu.

```typescript
// ============================================================
// FIRESTORE: config/i18n/{locale}
// Przyklad locale: 'pl', 'en', 'uk'
// ============================================================

interface I18nLocale {
  locale: string;                    // 'pl'
  name: string;                      // 'Polski'
  is_default: boolean;               // true dla 'pl'
  is_active: boolean;                // false = nie pokazuj w UI
  coverage: number;                  // % przetlumaczonych kluczy (auto-calculated)
  updated_at: Timestamp;
  updated_by: string;

  // Tlumaczenia: flat map z dot-notation keys
  translations: {
    [key: string]: string;
  };
}

// Przyklad dokumentu config/i18n/pl:
{
  locale: 'pl',
  name: 'Polski',
  is_default: true,
  is_active: true,
  coverage: 100,
  translations: {
    // --- Auth screens ---
    'auth.welcome.title': 'Inteligentne rolnictwo zaczyna sie tutaj',
    'auth.welcome.subtitle': 'Wyslemy Ci link do logowania — bez hasla, jedno klikniecie',
    'auth.welcome.cta': 'Zaloz darmowe konto',
    'auth.welcome.login_link': 'Masz juz konto? Zaloguj sie',
    'auth.welcome.footer': 'Darmowe konto do 50 ha. Bez karty kredytowej.',

    'auth.kim_jestes.title': 'Powiedz nam kim jestes',
    'auth.kim_jestes.subtitle': 'Mozesz to zmienic pozniej w ustawieniach.',
    'auth.kim_jestes.farmer.title': 'Rolnik',
    'auth.kim_jestes.farmer.desc': 'Prowadze gospodarstwo i chce lepiej zarzadzac swoimi polami, glebami i plonami.',
    'auth.kim_jestes.advisor.title': 'Doradca / Agronom',
    'auth.kim_jestes.advisor.desc': 'Pomagam rolnikom i chce zarzadzac wieloma gospodarstwami z jednego miejsca.',
    'auth.kim_jestes.company.title': 'Firma',
    'auth.kim_jestes.company.desc': 'Reprezentuje firme dzialajaca w branzy rolnej.',
    'auth.kim_jestes.partner.title': 'Partner',
    'auth.kim_jestes.partner.desc': 'Sprzedaje produkty rolnikom i chce oferowac im rowniez Meteotrack.',

    // --- Form fields ---
    'field.nip.label': 'NIP',
    'field.nip.placeholder': 'Wpisz 10 cyfr',
    'field.nip.hint': 'Znajdziemy Twoja firme automatycznie',
    'field.nip.error.invalid': 'Nieprawidlowy NIP — sprawdz cyfry',
    'field.nip.error.required': 'NIP jest wymagany',
    'field.nip.confirmed': 'Znaleziono: {company_name} — to Twoja firma?',
    'field.nip.not_found': 'Nie znaleziono firmy. Wpisz nazwe recznie.',
    'field.nip.company_deleted': 'Ta firma jest wykreslona z rejestru.',
    'field.nip.no_company_link': 'Nie mam firmy — dzialalam jako osoba prywatna',
    'field.nip.no_company_note': 'Mozesz wspolpracowac z Meteotrack jako osoba prywatna. Jesli zalozysz firme, dodasz NIP pozniej w ustawieniach.',

    'field.company_name.label': 'Nazwa firmy',
    'field.phone.label': 'Numer telefonu',
    'field.phone.placeholder': '+48',
    'field.email.label': 'Email',

    // --- Verification ---
    'verification.phone.title': 'Potwierdz swoj numer telefonu',
    'verification.phone.subtitle': 'Wyslemy Ci kod SMS, zeby potwierdzic numer.',
    'verification.phone.farmer_why.title': 'Rolnik to Rolnik ;)',
    'verification.phone.farmer_why.subtitle': 'Wiele funkcji Meteotrack jest bezplatnych na zawsze — tylko dla rolnikow. Potwierdz numer, zebysmy wiedzieli, ze trafily w dobre rece.',
    'verification.phone.cta': 'Wyslij kod SMS',
    'verification.phone.code_sent': 'Wyslalismy 6-cyfrowy kod na {phone}',
    'verification.phone.resend': 'Wyslij ponownie',
    'verification.phone.resend_timer': 'Wyslij ponownie za {seconds}s',
    'verification.phone.skip': 'Pomin na razie',
    'verification.phone.skip_note': 'Mozesz to zrobic pozniej. Niektore funkcje beda ograniczone.',
    'verification.phone.error.invalid_code': 'Nieprawidlowy kod. Pozostalo prob: {attempts}',
    'verification.phone.error.expired': 'Kod wygasl. Wyslij nowy.',
    'verification.phone.error.locked': 'Zbyt wiele prob. Sprobuj za {minutes} min.',

    // --- Errors ---
    'error.generic': 'Cos poszlo nie tak. Sprobuj ponownie.',
    'error.network': 'Brak polaczenia z internetem. Sprawdz siec.',
    'error.account_locked': 'Konto chwilowo zablokowane. Sprobuj za {minutes} minut.',
    'error.account_not_found': 'Nie znalezlismy konta. Zaloz darmowe konto?',

    // --- Common ---
    'common.next': 'Dalej',
    'common.back': 'Wstecz',
    'common.skip': 'Pomin',
    'common.save': 'Zapisz',
    'common.cancel': 'Anuluj',
    'common.confirm': 'Potwierdz',
    'common.yes': 'Tak',
    'common.no': 'Nie',
    'common.loading': 'Ladowanie...',
    'common.success': 'Gotowe!',

    // --- Account Deletion ---
    'settings.delete_account.title': 'Usuwanie konta',
    'settings.delete_account.info': 'Jesli chcesz usunac swoje konto, najpierw je dezaktywujemy. Bedziesz mogl je przywrocic przed trwala anonimizacja danych.',
    'settings.delete_account.deactivate': 'Dezaktywuj konto',
    'settings.delete_account.deactivate_confirm': 'Czy na pewno chcesz dezaktywowac konto?',
    'settings.delete_account.deactivate_info': 'Po dezaktywacji nie bedziesz mogl sie logowac. Mozesz przywrocic konto w dowolnym momencie.',
    'settings.delete_account.pending_info': 'Twoje konto zostalo dezaktywowane {date}. Mozesz je przywrocic lub przejsc do trwalego usuniecia danych.',
    'settings.delete_account.restore': 'Przywroc konto',
    'settings.delete_account.anonymize': 'Anonimizuj moje dane',
    'settings.delete_account.anonymize_warning': 'UWAGA: Anonimizacja danych jest NIEODWRACALNA. Wszystkie Twoje dane osobowe zostana trwale usuniete.',
    'settings.delete_account.anonymize_confirm_phrase': 'USUN MOJE DANE',
    'settings.delete_account.anonymize_confirm_prompt': 'Wpisz \'{phrase}\' aby potwierdzic:',
    'settings.delete_account.anonymize_final': 'Potwierdzam — usun dane trwale',

    // --- Invitation ---
    'invitation.expired': 'To zaproszenie wygaslo. Popros o nowe zaproszenie.',
    'invitation.already_accepted': 'To zaproszenie zostalo juz wykorzystane.',
    'invitation.email_duplicate': 'Ten adres email jest juz uzywany w tym koncie.',
    'invitation.accept_success': 'Dolaczyles do gospodarstwa!',
  }
}

// Eksport/import format (JSON dla tlumacza):
// GET /api/config/i18n/export?locale=en
// -> { "auth.welcome.title": "Smart farming starts here", ... }
//
// POST /api/config/i18n/import (body: { locale: 'en', translations: {...} })
// -> merge z istniejacymi, auto-calculate coverage
```

**Jezyki na start:**

| Locale | Nazwa | Status | Priorytet |
|--------|-------|--------|-----------|
| `pl` | Polski | Default, 100% | P0 |
| `en` | English | Inactive, 0% | P2 |
| `uk` | Ukrainski | Inactive, 0% | P2 |

> **UWAGA**: Na start TYLKO polski. Angielski i ukrainski dodamy gdy pojawi sie potrzeba.
> Architektura i18n jest gotowa od poczatku, zeby uniknac refactoru pozniej.

### 7.7 Config versioning (audit + rollback)

```typescript
// ============================================================
// FIRESTORE: config/forms/{formId}/versions/{version}
// Automatycznie tworzone przy kazdym PUT /api/config/forms/:formId
// ============================================================

interface FormSchemaVersion {
  version: number;                   // auto-increment
  created_at: Timestamp;
  created_by: string;                // email superadmina
  change_summary?: string;           // opcjonalny opis zmiany
  snapshot: FormSchema;              // pelny snapshot schema w momencie zapisu
}

// FLOW zapisu nowej wersji:
// 1. Superadmin edytuje schema w admin panelu
// 2. Klika "Zapisz" (opcjonalnie wpisuje opis: "Dodano pole REGON dla firm")
// 3. Backend:
//    a) Kopiuje aktualny dokument do versions/{currentVersion}
//    b) Nadpisuje glowny dokument nowa wersja (version++)
//    c) Audit log: { who, when, formId, from_version, to_version }
// 4. Wszystkie klienty z snapshot listenerem dostaja update w real-time

// FLOW rollbacku:
// 1. Superadmin w admin panelu: "Historia wersji" -> lista
// 2. Klika "Przywroc wersje 5"
// 3. Backend:
//    a) Pobiera snapshot z versions/5
//    b) Zapisuje jako nowa wersja (version++ = np. 8)
//    c) Audit log: { who, when, formId, action: 'rollback', from: 7, to: 5, new_version: 8 }
// 4. Rollback NIE nadpisuje historii — tworzy nowy wpis (trace pelny)

// EKRAN: Historia wersji (admin panel)
//
// | # | Data | Autor | Opis | Akcja |
// |---|------|-------|------|-------|
// | 8 | 2026-03-20 | admin@... | Rollback do v5 | [Aktywna] |
// | 7 | 2026-03-18 | admin@... | Dodano REGON | [Przywroc] |
// | 6 | 2026-03-10 | admin@... | NIP opcjonalny dla partner | [Przywroc] |
// | 5 | 2026-02-28 | admin@... | Initial schema | [Przywroc] |
```

**Retencja wersji:**

| Wiek wersji | Polityka |
|-------------|----------|
| < 30 dni | Zachowaj wszystkie |
| 30-90 dni | Zachowaj co 5-ta |
| > 90 dni | Zachowaj co 10-ta |

> To zapobiega nieograniczonemu wzrostowi subcollection.
> Cloud Function (scheduled) robi cleanup co tydzien.

### 7.8 DynamicForm renderer (React)

```typescript
// packages/contexts/config/src/domain/ — typy formularzy (DDD)
// packages/web/components/DynamicForm.tsx — renderer (frontend)

// Uzycie w kodzie:
// <DynamicForm
//   formId="auth-registration-company"
//   userType="company"
//   locale="pl"
//   onSubmit={(data) => handleRegistration(data)}
//   onChange={(field, value) => handleFieldChange(field, value)}
// />

// Renderer:
// 1. Pobiera schema z Firestore (cache + snapshot listener)
// 2. Pobiera tlumaczenia z config/i18n/{locale}
// 3. Filtruje pola wg rules[userType].visible
// 4. Sortuje wg order
// 5. Renderuje pola z odpowiednim typem komponentu
// 6. Waliduje wg rules[userType].required + validation.*
// 7. Obsluguje depends_on (conditional visibility)
// 8. Obsluguje features (GUS lookup, phone format, auto-fill)

// Fallback:
// - Firestore niedostepny + brak cache -> DEFAULT_SCHEMAS z kodu (hardcoded)
// - Nieznany field type -> renderuj jako text input
// - Brak tlumaczenia -> pokaz klucz i18n jako fallback (dev mode) lub pl (prod)

interface DynamicFormProps {
  formId: string;
  userType: string;
  locale: string;
  initialValues?: Record<string, unknown>;
  onSubmit: (data: Record<string, unknown>) => void | Promise<void>;
  onChange?: (fieldId: string, value: unknown) => void;
  readonly?: boolean;                // tryb podgladu (admin preview)
}
```

### 7.9 Mapowanie na architekture DDD heksagonalna (bounded context `iam`)

> **Referencja**: `docs/ddd-architecture.md`, `packages/contexts/iam/`
> **Status implementacji**: ✅ Build OK, 28+ plikow (w tym staffFunctions.ts)

Cala logika auth opisana w tej specyfikacji jest zaimplementowana w bounded context `iam`
wedlug wzorca **hexagonal architecture** (porty i adaptery). Ponizej mapowanie
konceptow ze specyfikacji na kod DDD.

#### 7.9.1 Domain Layer (czysta logika biznesowa, zero importow infrastruktury)

| Koncept ze spec | DDD Artefakt | Plik | Uwagi |
|-----------------|-------------|------|-------|
| `UserAuth` (7.3) | **User** (AggregateRoot) | `domain/entities/User.ts` | Aggregate root z UserType, VerificationLevel, AuthMethod, AccountStatus, TrustedDevice[], FarmMembership[] |
| `AuthSession` (7.3) | **Session** (Entity) | `domain/entities/Session.ts` | create(), invalidate(), touch(), isExpired() |
| `TrustedDevice` (7.3) | Embedded w **User** | `domain/entities/User.ts` | Jako tablica w aggregate |
| Email walidacja | **Email** (Value Object) | `domain/value-objects/Email.ts` | Walidacja formatu, isStaffEmail() sprawdza @getmeteotrack.com |
| Phone E.164 (4.1.3) | **PhoneNumber** (Value Object) | `domain/value-objects/PhoneNumber.ts` | Format E.164, walidacja +48, countryCode() |
| NIP walidacja (4.1.2a) | **Nip** (Value Object) | `domain/value-objects/Nip.ts` | Suma kontrolna [6,5,7,2,3,4,5,6,7], format(), formatted() |
| `FarmMembership` (8.2) | **FarmMembership** (Value Object) | `domain/value-objects/FarmMembership.ts` | FarmRole: owner/manager/worker/viewer, deactivate() |
| `user_type` enum | **UserType** | `domain/entities/User.ts` | 'farmer' &#124; 'advisor' &#124; 'company' &#124; 'partner' &#124; 'staff' &#124; 'family' |
| `verification_level` | **VerificationLevel** | `domain/entities/User.ts` | 'basic' &#124; 'full' — patrz tabela 4.1.3 |
| `staff_role` | **StaffRole** | `domain/entities/User.ts` | 'sales' &#124; 'ops' &#124; 'support' &#124; 'admin' |
| `auth_method` | **AuthMethod** | `domain/entities/User.ts` | 'magic_link' &#124; 'password' &#124; 'sso' |
| `account_status` | **AccountStatus** | `domain/entities/User.ts` | 'active' &#124; 'suspended' &#124; 'pending_deletion' &#124; 'anonymized' &#124; 'deleted' |
| Eventy auth (10.2) | **Domain Events** | `domain/events/` | UserRegistered, UserLoggedIn, PhoneVerified |

**Metody domenowe User aggregate:**

| Metoda | Odpowiada sekcji spec | Opis |
|--------|----------------------|------|
| `User.register()` | 4.1 Rejestracja | Tworzy nowy aggregate, emituje UserRegistered |
| `User.recordLogin()` | 4.2-4.7 Logowanie | Aktualizuje lastLogin, loginCount, emituje UserLoggedIn |
| `User.verifyPhone()` | 4.1.3 Weryfikacja tel. | Ustawia phoneVerified=true, verificationLevel='full', emituje PhoneVerified |
| `User.updateProfile()` | — | Aktualizacja profilu |
| `User.enableMfa()` | 5.3 MFA | Wlaczenie MFA |
| `User.suspend()` | — | Zawieszenie konta |
| `User.requestDeletion()` | 4.11 Account Deletion (Phase 1) | Ustawia pending_deletion, emituje AccountDeletionRequested |
| `User.cancelDeletion()` | 4.11 Account Deletion | Przywraca active, emituje AccountDeletionCancelled |
| `User.anonymize()` | 4.11 Account Deletion (Phase 2) | NIEODWRACALNE — usuwa dane osobowe, emituje AccountAnonymized |

#### 7.9.2 Porty (interfejsy)

| Port (interfejs) | Typ | Odpowiada w spec | Implementacja (adapter) |
|------------------|-----|-------------------|------------------------|
| `UserRepository` | Driven | Firestore `users/{userId}` (7.3) | `FirestoreUserRepository` |
| `AuthProvider` | Driven | WorkOS AuthKit (7.1) | `WorkOSAuthProvider` |
| `AuditLogger` | Driven | `audit_logs` collection (7.3) | `FirestoreAuditLogger` |
| `EventPublisher` | Driven | PubSub (ddd-architecture.md) | `UserEventsPublisher` |

**Metody portow:**

```
UserRepository:
  findById(uid) → User | null
  findByEmail(email) → User | null
  save(user) → void
  findPartnerDomains() → string[]     // dla domain-based routing (4.0)

AuthProvider:
  exchangeCode(code, clientId) → AuthenticatedUser    // WorkOS callback (4.2-4.7)
  createCustomToken(uid, claims) → string              // Firebase Custom Token (7.2)
  setCustomClaims(uid, claims) → void                  // Farm memberships w token
```

#### 7.9.3 Application Layer (use cases / CQRS)

| Handler | Typ | Odpowiada sekcji spec | Cloud Function |
|---------|-----|----------------------|----------------|
| `AuthenticateUserHandler` | Command | 4.2-4.7 (wszystkie login flows) | `authCallback` |
| `LogoutHandler` | Command | Logout | `authLogout` |
| `SendPhoneVerificationHandler` | Command | 4.1.3 Wyslij kod SMS | `sendPhoneVerification` |
| `ConfirmPhoneVerificationHandler` | Command | 4.1.3 Weryfikuj kod SMS | `confirmPhoneVerification` |
| `LookupNipHandler` | Query | 4.1.2a NIP + GUS lookup | `nipLookup` |
| `GetUserProfileHandler` | Query | Profil usera | `getProfile` |
| `ListUsersForStaffHandler` | Query | Lista userow dla staff impersonation | `listUsersForStaff` |
| `GetClientAccountForStaffHandler` | Query | Dane klienta do impersonation | `getClientAccountForStaff` |
| `RequestAccountDeletionHandler` | Command | 4.11 Account Deletion (Phase 1) | `requestAccountDeletion` |
| `CancelAccountDeletionHandler` | Command | 4.11 Account Deletion (reversal) | `cancelAccountDeletion` |
| `ExecuteAccountAnonymizationHandler` | Command | 4.11 Account Deletion (Phase 2) | `executeAccountAnonymization` |
| `PurgeAnonymizedAccountHandler` | Command | 4.11 Account Deletion (Phase 3) | `purgeAnonymizedAccount` |
| `InviteFarmMemberHandler` | Command | 4.14 Zaproszenie do farmy | `inviteFarmMember` |
| `AcceptFarmInvitationHandler` | Command | 4.13 Akceptacja zaproszenia | `acceptFarmInvitation` |
| `RemoveFarmMemberHandler` | Command | 4.12 Usuniecie czlonka z farmy | `removeFarmMember` |

#### 7.9.4 Infrastructure Layer (adaptery)

| Adapter | Implementuje port | Technologia | Sekcja spec |
|---------|------------------|-------------|-------------|
| `FirestoreUserRepository` | UserRepository | Firestore `users/{userId}` | 7.3 |
| `WorkOSAuthProvider` | AuthProvider | WorkOS SDK | 7.1, 7.2 |
| `FirebaseTokenMinter` | (wewn.) | Firebase Admin SDK | 7.2 |
| `FirestoreAuditLogger` | AuditLogger | Firestore `audit_logs` | 7.3 |
| `UserEventsPublisher` | EventPublisher | GCP PubSub | ddd-architecture.md |

#### 7.9.5 Cloud Functions (eksportowane z ctx-iam)

| Cloud Function | Endpoint spec (7.4) | Handler |
|----------------|--------------------|---------|
| `authCallback` | POST /api/auth/callback | AuthenticateUserHandler |
| `authLogout` | POST /api/auth/logout | LogoutHandler |
| `sendPhoneVerification` | POST /api/auth/phone/send-code | SendPhoneVerificationHandler |
| `confirmPhoneVerification` | POST /api/auth/phone/verify | ConfirmPhoneVerificationHandler |
| `nipLookup` | POST /api/auth/nip/validate | LookupNipHandler |
| `getProfile` | GET /api/auth/profile | GetUserProfileHandler |
| `listUsersForStaff` | onCall (Callable) | ListUsersForStaffHandler |
| `getClientAccountForStaff` | onCall (Callable) | GetClientAccountForStaffHandler |
| `requestAccountDeletion` | onCall (Callable) | RequestAccountDeletionHandler |
| `cancelAccountDeletion` | onCall (Callable) | CancelAccountDeletionHandler |
| `executeAccountAnonymization` | onCall (Callable) | ExecuteAccountAnonymizationHandler |
| `purgeAnonymizedAccount` | onCall (Callable) | PurgeAnonymizedAccountHandler |
| `inviteFarmMember` | onCall (Callable) | InviteFarmMemberHandler |
| `acceptFarmInvitation` | onCall (Callable) | AcceptFarmInvitationHandler |
| `removeFarmMember` | onCall (Callable) | RemoveFarmMemberHandler |

> **API Gateway**: Wszystkie Cloud Functions z ctx-iam sa re-eksportowane przez
> `packages/api-gateway/src/index.ts` i dostepne pod prefiksem `/api/v1/iam/*`.

#### 7.9.6 Staff Impersonation (multi-view dashboard)

Staff Meteotrack (@getmeteotrack.com) moze przegladac konta klientow w trybie read-only
za pomoca Account Switcher w web dashboard. System NIE loguje sie jako klient — wyswietla
dane klienta w kontekscie sesji pracownika (multi-view).

**Cloud Functions:**

| Cloud Function | Typ | Opis | Guard |
|----------------|-----|------|-------|
| `listUsersForStaff` | onCall (Callable) | Lista userow do impersonation. Queries Firestore `users/` collection, excludes staff users (`user_type != 'staff'`), supports search by `display_name`/`email` (case-insensitive), limit/offset pagination. Returns `{ users: UserSummary[], total: number }`. | `requireStaff()` (@getmeteotrack.com) |
| `getClientAccountForStaff` | onCall (Callable) | Pobiera pelne dane klienta do impersonation: user profile + farms + fields. Loguje event impersonation w AuthAuditLog (`event_type: 'impersonation_start'`). | `requireStaff()` (@getmeteotrack.com) |

**Implementacja:**

| Warstwa | Plik | Opis |
|---------|------|------|
| Backend (Cloud Functions) | `packages/contexts/iam/src/infrastructure/http/staffFunctions.ts` | Dwie callable functions z `requireStaff()` guard |
| Frontend (Context) | `packages/web/src/lib/impersonation-context.tsx` | `ImpersonationProvider` — React context zarzadzajacy stanem impersonation |
| Frontend (Component) | `packages/web/src/components/layout/AccountSwitcher` | UI komponent do wyboru klienta i przelaczania widoku |

**Audit trail:**
- Kazde uruchomienie impersonation logowane w kolekcji `audit_logs/` z `event_type: 'impersonation_start'`
- Audit log zawiera: `staff_uid`, `target_uid`, `timestamp`, `ip_address`, `user_agent`
- Staff moze TYLKO przegladac dane (read-only) — zaden zapis w kontekscie klienta

**Mapowanie do sekcji 7F (feature coverage):**

| Feature | Status | Implementacja |
|---------|--------|---------------|
| Staff impersonation | ✅ | `listUsersForStaff` + `getClientAccountForStaff` |
| Multi-view dashboard | ✅ | ImpersonationProvider + AccountSwitcher (web frontend) |
| Account deletion (3-phase) | ✅ | `requestAccountDeletion` + `cancelAccountDeletion` + `executeAccountAnonymization` + `purgeAnonymizedAccount` |
| Cross-account farm access | ✅ | `resolveAccountId()` + `team_accounts` claim + `isAccountOwnerOrTeamMember()` Firestore rule |
| Farm invitations | ✅ | `inviteFarmMember` + `acceptFarmInvitation` + `removeFarmMember` |
| Invitation deep link | ✅ | Login page invite detection + sessionStorage + skip onboarding |
| Unique email per account | ✅ | Walidacja w `inviteFarmMember` + `acceptFarmInvitation` |
| Account deletion frontend | ✅ | Settings > Profile > "Usuwanie konta" section (inline confirmation per phase) |

#### 7.9.8 Account Deletion — implementacja 3-fazowa

| Cloud Function | Typ | Guard | Opis |
|----------------|-----|-------|------|
| `requestAccountDeletion` | onCall | self OR `staff.users.manage` | Phase 1: ustawia `account_status: 'pending_deletion'`, disables Firebase Auth |
| `cancelAccountDeletion` | onCall | self OR `staff.users.manage` | Reversal Phase 1: przywraca `account_status: 'active'`, re-enables Firebase Auth |
| `executeAccountAnonymization` | onCall | self OR `staff.users.manage` | Phase 2: NIEODWRACALNE. Hard delete danych osobowych, anonimizacja referencji, delete Firebase Auth user |
| `purgeAnonymizedAccount` | onCall | `admin.full_access` (staff only) | Phase 3: delete user doc + member entries po retencji prawnej |

**Anonimizowane pola (Phase 2):**

| Pole | Przed | Po |
|------|-------|-----|
| `email` | jan.kowalski@example.com | _(usuniety)_ |
| `phone` | +48123456789 | _(usuniety)_ |
| `display_name` | Jan Kowalski | _(usuniety)_ |
| `photo_url` | https://... | _(usuniety)_ |
| `farm_members[].display_name` | Jan Kowalski | Usuniety uzytkownik |
| `farm_members[].email` | jan.kowalski@example.com | _(usuniety)_ |
| `invitations[].invited_by_name` | Jan Kowalski | Usuniety uzytkownik |

#### 7.9.9 Cross-account farm access — implementacja

| Warstwa | Plik / Komponent | Opis |
|---------|-----------------|------|
| Backend | `resolveAccountId()` | Rozwiazuje kontekst konta: impersonation > __account_id > default uid |
| Backend | `acceptFarmInvitation` | Zapisuje `account_id` w `users/{uid}/farm_memberships[]`, ustawia `team_accounts` custom claim |
| Backend | `removeFarmMember` | Czysci `team_accounts` claim gdy ostatnie membership na koncie |
| Firestore Rules | `isAccountOwnerOrTeamMember()` | `request.auth.uid == accountId \|\| accountId in request.auth.token.team_accounts` |
| Frontend | `FarmContext` | Auto-detects cross-account farms, sets `__account_id` via `setFarmAccountId()` |
| Frontend | `firebase-callable.ts` | Auto-injects `__account_id` (priorytet: impersonation > farm context > brak) |

#### 7.9.7 Firestore model (7.3) vs Domain entities

| Firestore (spec 7.3) | Domain (DDD) | Roznica |
|-----------------------|-------------|---------|
| `UserAuth` interface | `User` AggregateRoot | User rozszerza AggregateRoot, ma domainEvents[], metody domenowe |
| `phone_verified: boolean` | Metoda `verifyPhone()` + event PhoneVerified | Logika weryfikacji w domenie, nie w Firestore |
| `UserAuth.user_type` | `UserType` branded type | Type-safe, nie string |
| `TrustedDevice` subcollection | Embedded w User aggregate | Uproszczenie — device jako czesc aggregate |
| `AuthSession` subcollection | `Session` Entity | Osobna encja z create/invalidate/touch |
| `AuthAuditLog` | Przez port `AuditLogger` | Nie jest czescia domeny — infrastruktura |
| `UserAuth.account_status` | `AccountStatus` type (5 stanow) | Rozszerzony o 'pending_deletion', 'anonymized' |
| `UserAuth.deletion_requested_at/by` | Pola w User aggregate | Metadane Phase 1 deletion |
| `UserAuth.anonymized_at` | Pole w User aggregate | Metadane Phase 2 anonimizacji |
| `FarmMembership.account_id` | Pole w FarmMembership VO | Cross-account farm ownership |

---

## 8. Integracja z innymi aplikacjami

### 8.1 Matryca integracji

| Aplikacja | Integracja z Auth (#10) |
|-----------|------------------------|
| **#11 Account & Farm Manager** | RBAC context, farm_memberships, billing MFA |
| **#12 Smart Onboarding** | Post-registration redirect, user segmentation |
| **#14 Meteotrack Copilot** | User context w kazdym query, session token |
| **#53 Contact Center** | Agent authentication, customer lookup |
| **#45 Partner Portal** | WorkOS Directory Sync, B2B SSO |
| **Wszystkie web apps** | Auth middleware, session validation, DynamicForm renderer |
| **Wszystkie mobile apps** | Token management, biometric unlock (P2), DynamicForm renderer |
| **Ops Dashboard (#45)** | Admin panel: config forms, i18n, versioning (superadmin) |

### 8.2 Auth Context Provider (React)

> **DDD**: AuthContext (frontend) konsumuje API z bounded context `iam`.
> Typy `FarmMembership` odpowiadaja VO `FarmMembership` z `ctx-iam/domain/value-objects/`.
> Frontend NIE importuje bezposrednio z domain layer — komunikacja przez API (Cloud Functions).

```typescript
// Shared auth context dla wszystkich web apps
interface AuthContext {
  user: UserAuth | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  isPhoneVerified: boolean;          // shortcut: user.phone_verified
  verificationLevel: 'basic' | 'full'; // shortcut: user.verification_level
  activeFarm: FarmMembership | null;
  farms: FarmMembership[];

  // Actions
  login: (method: 'magic_link' | 'password' | 'sso', credentials: LoginCredentials) => Promise<void>;
  logout: () => Promise<void>;
  switchFarm: (farmId: string) => Promise<void>;
  requestMfa: (operation: MfaOperation) => Promise<MfaChallenge>;
  verifyMfa: (challengeId: string, code: string) => Promise<boolean>;
  verifyPhone: (phone: string) => Promise<void>;   // rozpocznij weryfikacje telefonu
  confirmPhoneCode: (code: string) => Promise<boolean>; // potwierdz kod SMS
}

interface FarmMembership {
  farm_id: string;
  farm_name: string;
  role: 'admin' | 'manager' | 'worker' | 'viewer';
  permissions: string[];
  hectares: number;
  tier: 'freemium' | 'basic' | 'premium' | 'enterprise';
  account_id?: string;              // identyfikuje ktore konto jest wlascicielem farmy (cross-account access)
}

interface LoginCredentials {
  email?: string;
  phone?: string;
  password?: string;
  sso_domain?: string;
}

type MfaOperation =
  | 'password_change'
  | 'email_change'
  | 'account_delete'
  | 'ownership_transfer'
  | 'billing_change'
  | 'data_export'
  | 'admin_add';
```

---

## 9. UX / Design

### 9.1 Design System tokens

> **Zrodlo prawdy**: `master-spec.md` sekcja O (Design System) + sekcja 18 (Strategia Brandowa).
> Ponizej tylko tokeny i wytyczne **specyficzne dla ekranow auth**.
> Pelna paleta, spacing, radii — patrz master-spec.

**Paleta kolorow na ekranach auth:**

| Token | Wartosc | Uzycie na auth screens |
|-------|---------|----------------------|
| `primary.500` | `#22c55e` | CTA: "Zaloz konto", "Wyslij link", "Dalej" |
| `primary.700` | `#15803d` | Hover/pressed state CTA |
| `soil.50` | `#faf5f0` | Tlo ekranow auth (cream, nie bialy — agri-feel) |
| `soil.500` | `#8B4513` | Tekst secondary, linki "Masz juz konto?", ikony |
| `soil.700` | `#5D3A1A` | Tekst primary (naglowki, etykiety pol) |
| `field.warning` | `#eab308` | Walidacja inline, ostrzezenia |
| `field.danger` | `#dc2626` | Bledy, blokady, nieprawidlowy NIP |
| `white` | `#ffffff` | Karty, pola formularzy, modale |

**Typografia:**

| Element | Font | Rozmiar | Waga |
|---------|------|---------|------|
| Naglowek ekranu | Inter | 24px | 700 (bold) |
| Podnaglowek / opis | Inter | 16px | 400 (regular) |
| Etykiety pol | Inter | 14px | 500 (medium) |
| Podpisy (szare) | Inter | 14px | 400, `soil.500` |
| Przycisk primary | Inter | 16px | 600 (semibold) |
| Link | Inter | 14px | 500, `primary.500` |
| Komunikat bledu | Inter | 14px | 500, `field.danger` |

**Komponenty auth-specific:**

| Komponent | Styl | Uwagi |
|-----------|------|-------|
| **Input field** | Border `1px soil.200`, radius `8px`, padding `16px`, height `48px` | Duze pole — zasada "Grubego Palca" |
| **Primary button** | `primary.500`, radius `8px`, height `48px`, full-width na mobile | Jedyny zielony element na ekranie |
| **Secondary link** | `soil.500`, underline on hover | "Masz juz konto?", "Wolisz haslo?" |
| **Karta segmentacji** | `white` bg, border `1px soil.100`, radius `12px`, padding `24px` | Na "Kim jestes?" — hover: `soil.50` bg |
| **Karta zaznaczona** | Border `2px primary.500`, bg `primary.50` (#f0fdf4) | Zielona ramka + subtleny zielony bg |
| **Inline error** | `field.danger`, ikona warning, pod polem | Natychmiastowa walidacja |
| **Inline success** | `primary.500`, ikona check | NIP potwierdzony, kod SMS poprawny |
| **Kod SMS (6 cyfr)** | 6 osobnych pol, `48x48px`, border `2px soil.200`, auto-focus | Auto-submit po 6 cyfrach |

### 9.1a Brand na ekranach auth

> **Archetypy marki**: Bohater (aktywny partner) + Medrzec (ekspert z wiedza).
> **Wartosci kluczowe na auth**: Bliskosc, Efektywnosc, Zaufanie.
> Auth to **pierwszy kontakt z marka** — musi byc cieplo, prosto, bez korporacyjnego zargonu.

**Tone of voice komunikatow auth:**

| Kontekst | Ton | Przyklad |
|----------|-----|---------|
| Ekran powitalny | Ciepły, zapraszajacy | "Inteligentne rolnictwo zaczyna sie tutaj" |
| Podpisy pod polami | Prosty, uspokajajacy | "Wyslemy Ci link — jedno klikniecie i jestes zalogowany" |
| Bledy walidacji | Pomocny, nie techniczny | "Sprawdz numer — powinien miec 9 cyfr" (nie "Invalid format") |
| Blokada konta | Spokojny, z rozwiazaniem | "Konto chwilowo zablokowane. Sprobuj za 15 minut lub zaloguj sie linkiem." |
| Oczekiwanie na SMS | Budujacy zaufanie | "Wyslalismy kod. Jesli nie dotarl, sprawdz czy numer jest poprawny." |
| Sukces | Krotki, pozytywny | "Gotowe! Przechodzimy dalej." (nie "Successfully verified!") |
| NIP potwierdzony | Potwierdzajacy | "Znaleziono: AGRO-LAB Sp. z o.o. — to Twoja firma?" |

**Do's and Don'ts (auth-specific):**

| DO | DON'T |
|----|-------|
| Mow "Ty" (nie "uzytkownik") | Nie uzywaj angielskich terminow w UI |
| Dawaj jasny nastepny krok | Nie zostawiaj usera bez kontekstu |
| Pokazuj postep (krok 1 z 3) | Nie ukrywaj ile krokow zostalo |
| Uzywaj polskich imion w przykladach | Nie uzywaj "John Doe" w mockach |
| Podpowiadaj przy bledach | Nie wyswietlaj technicznych kodow bledow |

**Ikony i ilustracje na auth screens:**

| Element | Stan obecny | Docelowo |
|---------|------------|----------|
| Kafelki "Kim jestes?" | Emoji placeholder (🌾🧑‍🔬🏢🤝) | Custom SVG ikony (Phosphor Icons agri-set lub dedykowane) |
| Logo na ekranie logowania | Tekst "Meteotrack" | Pelne logo (mark + wordmark) |
| Ekran powitalny | Brak ilustracji | Flat SVG: stylizowane pole/gleba (Undraw/Storyset agri) |
| Ekran "Sprawdz email" | Brak | Prosta ikona koperty / telefonu (Phosphor) |
| Ekran weryfikacji NIP | Brak | Ikona budynku firmy (Phosphor) |
| Stany pustke/bledu | Brak | Minimalistyczne SVG per stan |

> **Zasada**: Ilustracje flat i minimalistyczne, z agri-motywem (pola, rosliny, gleba).
> Nie stock, nie realistyczne zdjecia. Kolorystyka z palety Meteotrack (zielenie + brazy).
> Zrodla: Phosphor Icons (primary), Undraw / Storyset (ilustracje ekranowe).

**Ekran powitalny — first brand impression:**

```
ZASADY BRAND na Welcome Screen:
   - Tlo: soil.50 (cream) — NIE bialy (generic) ani ciemny (ponury)
   - Logo Meteotrack: centered, nad polem email
   - Tagline: "Inteligentne rolnictwo zaczyna sie tutaj"
     (krotszy wariant brand essence — pelny "Poznaj glebe..." uzywamy na landing page)
   - Ilustracja: subtelna, pod tagline — stylizowane pole (SVG, docelowo)
   - CTA: jedyny zielony element na ekranie (primary.500)
   - Dolna nota: "Darmowe konto do 50 ha. Bez karty kredytowej."
     (wartosc: Rownosc dostepu + Efektywnosc)
   - Zero elementow odciagajacych uwage od CTA
```

### 9.2 Ekrany do zaprojektowania

| # | Ekran | Platforma | Priorytet |
|---|-------|-----------|-----------|
| 1 | Welcome / Landing | Web + Mobile | P0 |
| 2 | Login (Magic Link - primary) | Web + Mobile | P0 |
| 3 | Login (Email + haslo) | Web + Mobile | P1 |
| 4 | "Sprawdz email/SMS" (oczekiwanie) | Web + Mobile | P0 |
| 5 | Rejestracja | Web + Mobile | P0 |
| 6 | MFA Challenge | Web + Mobile | P1 |
| 7 | Password Reset | Web + Mobile | P1 |
| 8 | Device Management | Web + Mobile | P1 |
| 9 | Active Sessions | Web + Mobile | P1 |
| 10 | Login History / Audit | Web | P2 |
| 11 | Enterprise SSO config | Web | P2 |
| 12 | Family Invite | Mobile-first | P0 |
| 13 | Phone Verification (obowiazkowa) | Web + Mobile | P0 |
| 14 | Phone Verification (dobrowolna - rolnik) | Web + Mobile | P0 |
| 15 | Baner "Zweryfikuj numer" (niezweryfikowani) | Web + Mobile | P1 |
| 16 | Usuwanie konta (Settings > Profile) | Web | P1 |
| 17 | Dialog potwierdzenia anonimizacji (Phase 2) | Web | P1 |
| 18 | Invitation deep link landing | Web + Mobile | P0 |

### 9.3 Stany i edge cases

| Stan | Obsluga |
|------|---------|
| **Brak internetu** | Cached session (offline-first), sync po powrocie online |
| **Magic link wygasl** | "Link wygasl. Wyslij nowy?" z jednym kliknieciem |
| **Zly email/telefon** | Walidacja inline, sugestie poprawy |
| **Konto zablokowane** | Jasny komunikat + timer + opcja Magic Link |
| **Nowe urzadzenie** | Push/email alert do ownera, opcja "to nie ja" |
| **Sesja wygasla** | Silent refresh lub soft prompt "Zaloguj sie ponownie" |
| **WorkOS API down** | Graceful degradation: cached sessions + retry |
| **Rodzic zaprasza dziecko** | Family link 72h, auto-role Worker/Viewer |
| **SMS weryfikacyjny nie dotarl** | "Wyslij ponownie" po 60s + opcja "Zadzwon do mnie" |
| **Numer juz przypisany** | "Ten numer jest juz powiazany z innym kontem. Uzyj innego numeru lub skontaktuj sie z nami." |
| **Niezweryfikowany rolnik probuje uzyc zablokowanej funkcji** | Soft-block: "Ta funkcja wymaga zweryfikowanego numeru. [Zweryfikuj teraz]" |
| **Konto pending_deletion probuje sie zalogowac** | "Twoje konto zostalo dezaktywowane. Skontaktuj sie z nami, aby je przywrocic." |
| **Zaproszenie do farmy z duplikatem email** | "Ten adres email jest juz uzywany w tym koncie (farma: [nazwa]). Uzyj innego adresu." |
| **Invitation link z wygaslym zaproszeniem** | "To zaproszenie wygaslo. Popros o nowe zaproszenie." |
| **Cross-account farm bez team_accounts claim** | Silent fail — resolveAccountId() odrzuca, zwraca permission denied |

---

## 10. Metryki i monitoring

### 10.1 KPI

| Metryka | Cel | Jak mierzymy |
|---------|-----|-------------|
| **Login success rate** | >98% | Udane logowania / wszystkie proby |
| **Registration conversion** | >70% | Ukonczenia rejestracji / rozpoczecia |
| **Magic Link click rate** | >85% | Klikniecia linku / wyslane linki |
| **Time to login** | <30s | Mediana czasu od start do sesja |
| **MFA completion rate** | >95% | Ukonczone MFA / rozpoczete |
| **Family invite acceptance** | >60% | Zaakceptowane / wyslane |
| **Session duration (median)** | ~14 dni | Aktywne sesje |
| **Suspicious login false positive** | <5% | Falszywe alerty / wszystkie alerty |
| **Phone verification rate (rolnicy)** | >60% | Zweryfikowani rolnicy / wszyscy rolnicy |
| **Phone verification completion** | >90% | Ukonczone weryfikacje / rozpoczete (obowiazkowe) |
| **Phone verification drop-off** | <10% | Porzucenia na ekranie weryfikacji (obowiazkowe) |
| **Time to verify phone** | <60s | Mediana: wpisanie numeru -> kod zweryfikowany |
| **NIP auto-lookup success** | >95% | Udane lookup GUS / wszystkie proby z poprawnym NIP |
| **NIP confirmation rate** | >90% | "Tak, to moja firma" / wszystkie lookups |

### 10.2 Alerty (Google Chat webhook - NIE Slack!)

| Alert | Warunek | Kanal |
|-------|---------|-------|
| **Brute force detected** | >10 nieudanych prob z 1 IP / 5 min | #security |
| **Auth service down** | WorkOS API error rate > 5% | #ops-critical |
| **Registration spike** | >3x normalnego ruchu | #growth |
| **Mass session revocation** | >100 sesji / 1 min | #security |

---

## 11. Koszty

### 11.1 WorkOS pricing (stan: 2025/2026)

| Komponent | Cena | Nasz przypadek |
|-----------|------|----------------|
| **User Management (AuthKit)** | **$0 do 1M MAU** | Za darmo - nawet przy 50K userow to $0 |
| **Powyzej 1M MAU** | $2,500 / kolejny 1M MAU / mies. | Nieistotne na naszej skali |
| **Enterprise SSO** | $125 / polaczenie / mies. | Platne przez klienta enterprise, nie przez nas |
| **MFA SMS (weryfikacja telefonu)** | **$0 (wliczone w AuthKit)** | Weryfikacja przy rejestracji, bez dodatkowych kosztow |
| **Custom Domain (CNAME)** | $99/mies. (opcja) | Domyslna domena WorkOS = $0 |

> **Kluczowy fakt**: WorkOS monetyzuje na enterprise SSO connections, NIE na liczbie userow.
> **MFA SMS** jest wliczone w AuthKit (do 1M MAU za darmo). Dostarczanie SMS odbywa sie przez
> Twilio skonfigurowane w WorkOS dashboard — nie wymaga osobnej konfiguracji Twilio po naszej stronie.
> Nasz glowny user base (rolnicy, rodziny) loguje sie przez Magic Link / haslo = **$0 za WorkOS**.
>
> **Directory Sync (SCIM)** i **Audit Logs** WorkOS to platne add-ony ($125 i $5/org/mies.),
> ale sa nam niepotrzebne: rolnicy nie maja Okta/Azure AD, a audit logi robimy sami w Firestore.
> Ewentualnie do rozważenia w przyszlosci jesli pojawia sie klienci enterprise/holdingowi.

### 11.2 Twilio SMS pricing (Polska)

- **Koszt SMS do Polski**: ~$0.0431 / wiadomosc (pay-as-you-go, brak oplaty stalej)
- **Numer telefonu (Sender ID)**: zalezy od typu, ~$1-5/mies.
- Model: platne za kazdy wyslany SMS, zero kosztow stalych

### 11.3 SendGrid Email pricing

- **Free tier**: 100 emaili/dzien (~3,000/mies.) - wystarczy na start
- **Essentials**: od $19.95/mies. za 50K emaili
- Magic Link email = glowna metoda logowania, wiec tu bedzie wiekszosc ruchu

### 11.4 Szacowany koszt miesieczny (realistyczny)

Zalozenia:
- ~80-85% userow loguje sie **Magic Link email** (koszt: SendGrid)
- ~10-15% userow loguje sie **Magic Link SMS** (koszt: Twilio)
- ~5-10% userow loguje sie **haslem** (koszt: $0)
- Sesje 30-dniowe = ~1 login/mies. per user
- Device trust 90 dni = jeszcze rzadziej na zaufanych urzadzeniach

| MAU | SMS users (~15%) | SMS/mies. | Twilio SMS | SendGrid Email | WorkOS | **Lacznie** |
|-----|-----------------|-----------|-----------|----------------|--------|-------------|
| 1,000 | ~150 | ~150 | **~$6** | $0 (free tier) | $0 | **~$6** |
| 10,000 | ~1,500 | ~1,500 | **~$65** | ~$20 | $0 | **~$85** |
| 50,000 | ~5,000 | ~5,000 | **~$215** | ~$50 | $0 | **~$265** |
| 100,000 | ~10,000 | ~10,000 | **~$430** | ~$100 | $0 | **~$530** |

> **Uwaga**: Koszt Enterprise SSO ($125/polaczenie) ponosi klient enterprise w ramach
> swojego planu Enterprise. Nie wliczamy do kosztow platformy.
> Koszty OTP (MFA) sa marginalne - dotyczy tylko wrazliwych operacji, nie kazdego loginu.

---

## 12. Fazy implementacji

> **DDD Status (2026-02-03)**: Bounded context `iam` zaimplementowany w architekturze
> heksagonalnej — 28 plikow, build OK. Ponizsze fazy zaktualizowane o stan rzeczywisty.
> Szczegoly: `packages/contexts/iam/`, sekcja 7.9.

### Faza 0: Platform Infrastructure (P0) - przed auth
- [x] Monorepo setup (Turborepo + npm workspaces) ✅ DDD
- [x] Firebase project config + Firestore rules + emulators ✅ (istniejace)
- [x] Shared Kernel (`packages/shared-kernel/`) — base classes, branded IDs, porty ✅ DDD
- [x] API Gateway (`packages/api-gateway/`) — agreguje Cloud Functions z kontekstow ✅ DDD
- [ ] Schema-driven forms infrastructure (7.5): FormSchema types, DynamicForm renderer
- [ ] i18n service (7.6): Firestore config/i18n/, useTranslation hook, fallback chain
- [ ] Config versioning (7.7): auto-snapshot, rollback endpoint
- [ ] Config API endpoints (GET/PUT /api/config/forms/*, /api/config/i18n/*)
- [ ] Default auth form schemas (seed data dla config/forms/)
- [ ] Default PL translations (seed data dla config/i18n/pl)
- [x] GitHub repo setup + CI/CD (GitHub Actions) ✅ (istniejace)

### Faza 1: Core Auth (P0)
> **DDD**: Domain layer `ctx-iam` gotowy (encje, VO, eventy, porty). Application + Infrastructure
> warstwy zaimplementowane z hexagonalnym wzorcem. Brakuje: integracja z frontendem.

- [x] WorkOS AuthKit integration — adapter `WorkOSAuthProvider` ✅ DDD
- [x] Auth callback flow — `AuthenticateUserHandler` + `authCallback` CF ✅ DDD
- [x] Rejestracja (User.register()) ✅ DDD (domain logic)
- [x] Phone verification flow — `SendPhoneVerificationHandler` + `ConfirmPhoneVerificationHandler` ✅ DDD
- [x] Progressive verification logic (VerificationLevel: basic/full) ✅ DDD (w User aggregate)
- [ ] Ograniczenia dla niezweryfikowanych kont (basic) — wymaga integracji z frontendem
- [x] NIP validation + GUS lookup — `Nip` VO + `LookupNipHandler` + `nipLookup` CF ✅ DDD
- [x] Session management — `Session` Entity z create/invalidate/touch/isExpired ✅ DDD
- [x] Firebase Custom Token — `FirebaseTokenMinter` adapter ✅ DDD
- [ ] Auth context provider (React) + i18n provider — frontend, do zrobienia
- [x] API endpoints (authCallback, authLogout, sendPhoneVerification, confirmPhoneVerification, nipLookup, getProfile, listUsersForStaff, getClientAccountForStaff) ✅ DDD
- [x] Firestore data model — `FirestoreUserRepository` adapter ✅ DDD
- [x] Audit logging — `FirestoreAuditLogger` adapter ✅ DDD
- [x] Staff impersonation — `listUsersForStaff` + `getClientAccountForStaff` + ImpersonationProvider (web) ✅ DDD
- [x] Account deletion (3-phase soft delete) — `requestAccountDeletion`, `cancelAccountDeletion`, `executeAccountAnonymization`, `purgeAnonymizedAccount` ✅
- [x] Cross-account farm access — `resolveAccountId()` z __account_id override, `team_accounts` custom claim ✅
- [x] Farm invitations — `inviteFarmMember`, `acceptFarmInvitation`, `removeFarmMember` z unikalnoscia email per account ✅
- [x] Invitation deep link flow — login page detects invite params, sessionStorage persistence, skips onboarding ✅
- [x] FarmContext auto-detect cross-account + `firebase-callable.ts` auto-inject `__account_id` ✅
- [x] Firestore rules: `isAccountOwnerOrTeamMember()` function ✅
- [x] Account deletion frontend — Settings > Profile > "Usuwanie konta" section ✅

### Faza 2: Rozszerzone metody (P1) - ~1 tydzien
- [ ] Magic Link SMS (Twilio)
- [ ] Email + haslo login
- [ ] Password reset flow
- [ ] MFA dla wrazliwych operacji
- [ ] Device management UI
- [ ] Session management UI
- [ ] Login history

### Faza 3: Enterprise & Family (P1-P2) - ~1 tydzien
- [ ] Family Magic Link flow
- [ ] Enterprise SSO (SAML/OIDC)
- [ ] Directory Sync
- [ ] Suspicious login alerts
- [ ] Geo-fencing (opcjonalnie)

### Faza 4: Mobile (P1)
- [ ] iOS (Swift) auth wrapper
- [ ] Android (Kotlin) auth wrapper
- [ ] Biometric unlock (Face ID / fingerprint)
- [ ] Offline session cache
- [ ] Push notification na nowe logowanie
- [ ] DynamicForm renderer (iOS/Android natywny)

### Faza 5: Admin Panel (P1)
- [ ] Superadmin UI: edycja form schemas (CRUD + podglad na zywo)
- [ ] Superadmin UI: edycja i18n translations per locale
- [ ] Superadmin UI: historia wersji + rollback
- [ ] Eksport/import JSON translations (dla tlumaczy)
- [ ] Config change audit log
- [ ] Retencja wersji (scheduled cleanup)

---

## 13. Testy

### 13.1 Unit tests
- Walidacja email/phone
- Walidacja NIP (checksum, format, edge cases)
- Token refresh logic
- MFA challenge/verify
- Permission checks
- Audit log creation
- Account deletion state transitions (active → pending_deletion → anonymized → deleted)
- resolveAccountId() — priorytet: impersonation > farm context > default
- Email uniqueness validation per account (inviteFarmMember, acceptFarmInvitation)
- team_accounts custom claim management (add/remove)

### 13.2 Integration tests
- WorkOS API mocks (full auth flows)
- Firebase Custom Token generation
- Twilio SMS delivery (sandbox)
- SendGrid email delivery (sandbox)
- GUS BIR1 API lookup (mock + real sandbox)
- VIES API lookup dla NIP zagranicznych

### 13.3 E2E tests
- Pelny flow rejestracji + weryfikacja telefonu (obowiazkowa: doradca/firma/partner)
- Pelny flow rejestracji + pominiecie weryfikacji (rolnik) + ograniczenia
- Pelny flow Magic Link login
- Pelny flow password login + MFA
- Family invite flow
- Device management flow
- Session revocation flow
- Password reset flow
- Expired link handling
- Account deletion: Phase 1 (dezaktywacja) + Phase 1 reversal (przywrocenie)
- Account deletion: Phase 2 (anonimizacja) — weryfikacja hard delete danych osobowych
- Account deletion: Phase 3 (purge) — weryfikacja calkowitego usuniecia (staff only)
- Invitation deep link: rejestracja z invite params → skip onboarding → accept invitation
- Cross-account farm access: przelaczanie farm miedzy kontami, walidacja team_accounts
- Email uniqueness: proba zaproszenia duplikatu email w obrebie konta

### 13.4 Security tests
- Brute force protection verification
- CSRF token validation
- XSS injection prevention
- Session fixation prevention
- Token expiry enforcement
- Rate limiting verification

---

## 14. Zaleznosci od zewnetrznych uslug

| Usluga | Konto potrzebne | Klucze w .env |
|--------|-----------------|---------------|
| **WorkOS** | workos.com | `WORKOS_API_KEY`, `WORKOS_CLIENT_ID` |
| **Twilio** | twilio.com | `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_PHONE_NUMBER` |
| **SendGrid** | sendgrid.com (via Twilio) | `SENDGRID_API_KEY` |
| **Firebase** | meteotrack-master (GCP) | `FIREBASE_*` (auto via gcloud) |
| **GUS BIR1 (REGON)** | stat.gov.pl (darmowe konto) | `GUS_BIR1_API_KEY` |
| **VIES** | ec.europa.eu (bez klucza) | — (publiczne API) |

---

## 15. RODO / GDPR Compliance

| Wymaganie | Implementacja |
|-----------|---------------|
| **Prawo do informacji** | Ekran rejestracji: link do polityki prywatnosci |
| **Zgoda na przetwarzanie** | Checkbox przy rejestracji (required) |
| **Prawo do dostepu** | Eksport danych (MFA protected) |
| **Prawo do usuniecia (Art. 17)** | 3-fazowe usuwanie konta: dezaktywacja → anonimizacja → purge (patrz 4.11) |
| **Prawo do przenoszenia** | Eksport JSON/CSV wszystkich danych |
| **Data minimization** | Zbieramy tylko: email, telefon (weryfikowany), device info |
| **Audit trail** | Pelny log wszystkich operacji auth |
| **Data retention** | Audit logs: 2 lata, sesje: 30 dni, devices: 90 dni |
| **Retencja rolnicza (EU Reg. 1107/2009 Art. 67)** | Zapisy rolnicze (zabiegi, plany) przechowywane 3 lata nawet po anonimizacji konta |
| **Anonimizacja vs usuniecie** | Phase 2 anonimizuje dane osobowe (email, telefon, imie), zachowuje rekordy historyczne z autorem "Usuniety uzytkownik" |
| **UODO compliance** | Brak czesciowych imion/nazw po anonimizacji — pelne czyszczenie danych osobowych |

---

## 16. Otwarte pytania do uzgodnienia

1. **Biometric unlock na mobile (P2)** - Czy Face ID / odcisk palca zamiast ponownego logowania?
2. **WhatsApp jako kanal Magic Link** - Czy implementujemy obok SMS?
3. **Google Sign-In dla rolnikow** - Czy dodajemy jako opcje obok Magic Link?
4. **Limity sesji** - Czy 5 urzadzen jednoczesnie wystarczy dla rodzin?
5. **Jezyk UI** - Tylko polski na start czy tez angielski/ukrainski?
6. **Cookie consent banner** - Potrzebny gdyz uzywamy HttpOnly cookies?
