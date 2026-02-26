# #10 Admin Panel — Zarzadzanie uzytkownikami, role wewnetrzne, WorkOS sync, retencja danych

> **Status**: DRAFT
> **Priorytet**: P1 — Krytyczne dla skalowalnosci zespolu i zgodnosci RODO
> **Bounded Context**: `iam` (`packages/contexts/iam/`)
> **Platforma**: Web (admin-only view)
> **Uzytkownicy**: Staff (admin role)
> **Zaleznosci**: #10 Auth & Identity (03-iam), #11 Account & Farm Manager (05-farm-management)

---

## 1. Kontekst i problem

System RBAC dziala na poziomie farm (owner/manager/worker/viewer) i staff (support/sales/ops/admin). Brakuje:

- **Panelu admina** do zarzadzania WSZYSTKIMI uzytkownikami (rolnicy, doradcy, firmy, partnerzy, staff)
- **Spojnosci WorkOS ↔ Firebase** — kasowanie w jednym zostawia sierote w drugim
- **Soft/hard delete dla kont staff** z innymi regulami retencji niz rolnicy
- **Pelnego systemu rol wewnetrznych** uwzgledniajacego caly kontekst biznesu (lab, field ops, finance)

### Obecny stan

| Element | Status | Lokalizacja |
|---------|--------|-------------|
| Staff roles (4: support, sales, ops, admin) | ✅ | `packages/shared/src/types/permissions.ts` |
| Farm roles (4: owner, manager, worker, viewer) | ✅ | `packages/shared/src/types/permissions.ts` |
| Staff Cloud Functions (2: listUsersForStaff, getClientAccountForStaff) | ✅ | `packages/contexts/iam/src/infrastructure/http/staffFunctions.ts` |
| Account deletion (3-phase, farmer-focused) | ✅ | `packages/contexts/iam/src/infrastructure/http/accountDeletionFunctions.ts` |
| WorkOS auth provider | ✅ | `packages/contexts/iam/src/infrastructure/external/WorkOSAuthProvider.ts` |
| WorkOS ↔ Firebase sync | ❌ Brak | — |
| Admin user management UI | ❌ Brak | — |
| Staff-specific deletion flow | ❌ Brak | — |
| Data retention tracking | ❌ Brak | — |

---

## 2. Regulacje prawne PL/EU — retencja danych

### 2.1 Matryca retencji

| Typ danych | Min. retencja | Podstawa prawna | Uwagi |
|------------|---------------|-----------------|-------|
| **Pracownik (UoP)** | **10 lat** od konca roku zakonczenia | Art. 94 pkt 9b Kodeks Pracy | Dotyczy zatrudnionych od 01.01.2019 |
| **Pracownik (UoP, przed 1999)** | **50 lat** | Pre-amendment Kodeks Pracy | Nie mozna skrocic |
| **Kontrahent B2B** | **5 lat** (podatkowe) | Art. 86+70 Ordynacja Podatkowa | Od konca roku terminu podatkowego |
| **Klient (rolnik)** | **6 lat** (roszczenia) | Art. 118 KC | Ogolny termin przedawnienia |
| **Faktury/transakcje** | **5 lat** | Art. 86 Ordynacja Podatkowa | Od konca roku terminu podatkowego |
| **Ewidencja srodkow ochrony roslin** | **3 lata** | EU Reg. 1107/2009 Art. 67 | Obowiazkowe dla rolnikow |
| **Rejestry WPR (CAP)** | **~3 lata** | EU Reg. 2021/2116 | Od roku platnosci |
| **Roszczenia pracownicze** | **3 lata** | Art. 291 Kodeks Pracy | Od wymagalnosci roszczenia |
| **Roszczenia B2B** | **3 lata** | Art. 118 KC | Dzialalnosc gospodarcza |

### 2.2 Pseudonimizacja vs anonimizacja

| Metoda | Czy dane osobowe? | GDPR sie stosuje? | Podstawa |
|--------|-------------------|-------------------|----------|
| Inicjaly ("J.K.") | **TAK** | TAK | EDPB Guidelines 01/2025 — w malej grupie (np. 10 pracownikow) inicjaly sa trywialne do identyfikacji |
| Pseudonimizacja (kod zamiast nazwiska) | **TAK** | TAK | GDPR Art. 4(5), Recital 26 |
| Anonimizacja (nieodwracalna) | **NIE** | NIE | GDPR Recital 26 — poza zakresem GDPR |

### 2.3 Wnioski dla Meteotrack

- Staff data (UoP): **obowiazek** retencji 10 lat — nie mozna skasowac wczesniej
- Staff data (B2B): max 5 lat retencji
- Farmer data: max 6 lat (roszczenia ogolne), min 3 lata (srodki ochrony roslin)
- Anonimizacja (nie pseudonimizacja) = jedyny sposob na wyjscie spod GDPR
- Pole `contract_type: 'employment' | 'b2b'` determinuje okres retencji staff

---

## 3. Rozszerzony system rol staff

### 3.1 Nowe role

Obecne: `'sales' | 'ops' | 'support' | 'admin'`

Proponowane: **`'support' | 'sales' | 'ops' | 'lab' | 'field_lead' | 'finance' | 'admin'`**

| Rola | Opis | Widok domyslny | Kontekst biznesowy |
|------|------|----------------|-------------------|
| `support` | Obsluga klienta, impersonacja, CRM read-only | opiekun | Helpdesk, odpowiedzi na pytania rolnikow |
| `sales` | Sprzedaz, CRM write, klienci, deals, quotes | opiekun | Pozyskiwanie klientow, oferty, follow-up |
| `ops` | Konfiguracja, formularze, i18n, tluaczenia | delivery | DevOps, konfiguracja systemu |
| `lab` | Laboratorium, probki, wyniki badan | delivery | Technik laboratoryjny, analiza gleby |
| `field_lead` | Koordynacja prac polowych, zespol terenowy | delivery | Lider zespolu terenowego, pobor probek |
| `finance` | Faktury, rozliczenia, raporty finansowe | opiekun | Ksiegowosc, Stripe, KSeF |
| `admin` | Pelny dostep, zarzadzanie uzytkownikami | admin (nowy) | CTO, CEO, superadmin |

### 3.2 Nowe uprawnienia staff

```typescript
// User management (rozszerzenie istniejacych)
'staff.users.delete'           // osobne od manage — do kasowania kont
'staff.users.role_change'      // zmiana staff_role (admin only)

// Sync
'staff.sync.read'              // podglad statusu WorkOS sync
'staff.sync.execute'           // trigger manualnej synchronizacji

// Retention
'staff.retention.read'         // podglad statusu retencji
'staff.retention.purge'        // wykonanie purge po retencji

// Audit
'staff.audit.read'             // odczyt logow audytu

// Finance (nowa kategoria)
'finance.billing.read'
'finance.billing.write'
'finance.invoices.read'
'finance.invoices.write'
'finance.reports.read'

// Lab (nowa kategoria)
'lab.samples.read'
'lab.samples.write'
'lab.results.read'
'lab.results.write'
```

### 3.3 Mapowanie rola → uprawnienia

| Rola | # | Uprawnienia |
|------|---|-------------|
| **support** | 9 | impersonate, users.read, crm.*.read, crm.dashboard.read |
| **sales** | 16 | support + crm.*.write, crm.quote.send |
| **ops** | 5 | config.forms.rw, config.i18n.rw, users.read |
| **lab** | 5 | lab.samples.rw, lab.results.rw, users.read |
| **field_lead** | 7 | ops + impersonate |
| **finance** | 8 | finance.*, crm.dashboard.read, crm.deal.read, users.read |
| **admin** | all | wszystko + admin.full_access (bypass) |

### 3.4 Nowy widok: `admin`

Rozszerzenie `StaffView`: `'klient' | 'opiekun' | 'delivery' | 'admin'`

- Dostepny tylko dla `staff_role === 'admin'`
- Nawigacja:
  - Zarzadzanie uzytkownikami: Uzytkownicy, Pracownicy, Synchronizacja, Retencja
  - Konfiguracja: Uprawy, Baza produktow, Dziennik audytu

---

## 4. Admin Panel UI — ekrany

### A. Uzytkownicy zewnetrzni (klienci)

> Rolnicy, doradcy, firmy, partnerzy, rodziny — uzytkownicy platformy Meteotrack

#### 4.1 `/admin/users` — Lista uzytkownikow zewnetrznych

Tabela z filtrami i paginacja serwerowa (Firestore cursor-based).
Domyslnie pokazuje **tylko uzytkownikow zewnetrznych** (farmer, advisor, company, partner, family).

**Filtry**: user_type (farmer/advisor/company/partner/family), account_status, verification_level, search (name/email)
**Kolumny**: Nazwa, Email, Typ konta, Status, Ostatnie logowanie, Liczba farm, Akcje
**Akcje**: Szczegoly, Impersonacja, Zawieszenie, Usun

#### 4.2 `/admin/users/[uid]` — Szczegoly uzytkownika zewnetrznego

Karty z zakladkami:

| Zakladka | Zawartosc |
|----------|-----------|
| **Profil** | display_name, email, phone, user_type, verification_level, auth_method, mfa |
| **Farmy** | farm_memberships z rolami, farm_name, joined_at, account_id |
| **Synchronizacja** | Status WorkOS vs Firebase Auth vs Firestore, przycisk "Synchronizuj" |
| **Retencja** | Status kasowania, countdown retencji, podstawa prawna, eligible_for_purge |
| **Historia** | audit_logs filtrowane po uid |

**Akcje** (z potwierdzeniem — confirm dialog):

| Akcja | Uprawnienie | Opis |
|-------|-------------|------|
| Edycja display_name | `staff.users.manage` | Zmiana nazwy wyswietlanej |
| Zmiana user_type | `staff.users.manage` | Np. farmer → advisor |
| Zawieszenie/Przywrocenie | `staff.users.manage` | Toggle account_status suspended/active |
| Dezaktywacja konta | `staff.users.delete` | Faza 1 soft delete |
| Wymuszona anonimizacja | `staff.users.delete` | Faza 2 — NIEODWRACALNE |
| Purge | `staff.retention.purge` | Faza 3 — tylko gdy retencja minela (6 lat farmer, 5 lat B2B) |
| Sync z WorkOS | `staff.sync.execute` | Napraw rozbieznosc |

---

### B. Uzytkownicy wewnetrzni (staff / zespol Meteotrack)

> Pracownicy Meteotrack — sales, support, ops, lab, field_lead, finance, admin.
> Konta z domena `@getmeteotrack.com`. Inne zasady retencji (10 lat UoP / 5 lat B2B).

#### 4.3 `/admin/users/staff` — Lista pracownikow

Osobna strona dedykowana zarzadzaniu zespolem wewnetrznym.

**Filtry**: staff_role, account_status, contract_type (employment/b2b)
**Kolumny**: Nazwa, Email, Rola, Typ umowy, Status, Ostatnie logowanie, Akcje
**Akcje**: Zmien role, Szczegoly, Zawies, Off-board

**Specyficzne dla staff**:
- Inline zmiana roli (admin only) → `adminChangeStaffRole` + force token refresh
- Pole "Typ umowy" (UoP/B2B) — determinuje okres retencji
- Pole "Data zatrudnienia" / "Data zakonczenia"
- Przycisk "Off-board" inicjuje faze 0 (sprawdza CRM deals, wymaga reassignment)

#### 4.4 Szczegoly pracownika (reuse `/admin/users/[uid]`)

Ten sam komponent co 4.2, ale z dodatkowymi polami:

| Pole | Opis |
|------|------|
| **staff_role** | Rola wewnetrzna (select: support/sales/ops/lab/field_lead/finance/admin) |
| **contract_type** | Typ umowy: UoP / B2B |
| **hire_date** | Data rozpoczecia wspolpracy |
| **termination_date** | Data zakonczenia (jesli off-boarded) |
| **Retencja** | Automatycznie obliczona: 10 lat (UoP) lub 5 lat (B2B) |

**Dodatkowe akcje staff-only**:

| Akcja | Uprawnienie | Opis |
|-------|-------------|------|
| Zmiana staff_role | `staff.users.role_change` | Admin only, + force token refresh |
| Off-boarding | `staff.users.delete` | Faza 0 — check CRM deals, audit log |
| Purge | `staff.retention.purge` | Faza 3 — 10 lat UoP / 5 lat B2B |

---

### C. Strony wspolne (admin)

#### 4.5 `/admin/users/sync` — Dashboard synchronizacji WorkOS

- Podsumowanie: Firebase count, WorkOS count, zsynchronizowane, sieroty
- Lista sierot z akcjami: "Utworz w Firebase", "Utworz w WorkOS", "Usun sierote"
- Oddzielne sekcje: sieroty external vs sieroty staff
- Data ostatniej automatycznej synchronizacji
- Przycisk "Skanuj teraz" (rate limited 1x/h)

#### 4.6 `/admin/users/retention` — Dashboard retencji danych

Dwie sekcje:

**Uzytkownicy zewnetrzni:**
- Konta `pending_deletion` z czasem od zadania
- Konta `anonymized` z countdown (6 lat farmer, 5 lat B2B)

**Pracownicy:**
- Konta `pending_deletion` / `anonymized`
- Countdown retencji: 10 lat UoP / 5 lat B2B
- Pole contract_type widoczne

Wspolne:
- Wskaznik "Mozna usunac" (retencja minela)
- Bulk purge dla kwalifikujacych sie kont (osobno external / staff)

#### 4.7 `/admin/audit-log` — Dziennik audytu

Tabela z filtrami: `event_type`, `uid`, `user_type` (external/staff), zakres dat. Paginacja serwerowa.

---

## 5. WorkOS ↔ Firebase Sync

### 5.1 Problem

Uzytkownicy istnieja w 3 miejscach: WorkOS, Firebase Auth, Firestore `users/{uid}`. Brak mechanizmu synchronizacji — kasowanie w jednym zostawia sierote w pozostalych.

### 5.2 Nowa kolekcja Firestore: `user_sync_status/{uid}`

```typescript
interface UserSyncStatus {
  workos_user_id: string;
  firebase_auth_exists: boolean;
  firestore_exists: boolean;
  workos_exists: boolean;
  sync_status: 'synced' | 'workos_orphan' | 'firebase_orphan' | 'mismatch';
  last_checked_at: Timestamp;
  mismatch_details?: string[];   // np. ['email_differs', 'name_differs']
}
```

### 5.3 Reconciliation logic

**Scheduled**: `adminReconcileWorkOSSync` — `onSchedule('every sunday 03:00')`
- Iteruje WorkOS users (paginacja) + Firebase Auth users + Firestore users
- Porownuje i zapisuje status do `user_sync_status`
- NIE naprawia automatycznie — tylko raportuje
- Rate limited: manual trigger max 1x/h

**Sync on delete**: Modyfikacja `executeAccountAnonymization`:
- Dodac `authProvider.deleteUser(workos_user_id)` po kasowaniu Firebase Auth user

### 5.4 Rozszerzenie AuthProvider

Nowe metody na `WorkOSAuthProvider`:

```typescript
listAllUsers(limit: number, cursor?: string): Promise<{ users: AuthenticatedUser[]; nextCursor?: string }>
deleteUser(workosUserId: string): Promise<void>
getUserById(workosUserId: string): Promise<AuthenticatedUser | null>
```

---

## 6. Retencja danych i kasowanie

### 6.1 Rozszerzenie deletion flow dla staff

Obecny 3-fazowy flow (requestAccountDeletion → anonymize → purge) dziala dla rolnikow. Dla staff rozszerzamy:

| Faza | Nazwa | Kto moze | Opis |
|------|-------|----------|------|
| **0 (nowa)** | Off-boarding | admin | Sprawdzenie CRM deals, audit log `staff_offboarding_initiated` |
| **1** | Dezaktywacja | admin/self | `pending_deletion`, disable Firebase Auth + WorkOS, revoke sesje |
| **2** | Anonimizacja | admin/self | Wipe danych, CRM activity log cleanup, kasowanie WorkOS, zapis `retention_policy` |
| **3** | Purge | admin (retention.purge) | Odmowa jesli retencja nie minela. Hard delete Firestore docs |

### 6.2 Retention periods per user_type + contract_type

| User type | Contract type | Min. retencja | Podstawa prawna |
|-----------|---------------|---------------|-----------------|
| staff | employment (UoP) | **10 lat** | Art. 94 pkt 9b Kodeks Pracy |
| staff | b2b | **5 lat** | Art. 86+70 Ordynacja Podatkowa |
| farmer | — | **6 lat** | Art. 118 KC (roszczenia ogolne) |
| advisor | — | **5 lat** | Art. 118 KC (dzialalnosc gosp.) + Art. 86 OP |
| company | — | **5 lat** | Art. 86+70 Ordynacja Podatkowa |
| partner | — | **5 lat** | Art. 86+70 Ordynacja Podatkowa |
| family | — | **6 lat** | Art. 118 KC (jak farmer) |

### 6.3 Nowe pola na `users/{uid}`

```typescript
retention_policy?: {
  user_type_at_deletion: UserType;      // snapshot w momencie kasowania
  min_retention_until: Timestamp;       // anonymized_at + retention_years
  legal_basis: string;                  // np. "Kodeks Pracy Art. 94 (10 lat)"
  eligible_for_purge: boolean;          // computed: min_retention_until < now()
}
employment_info?: {                     // tylko staff
  hire_date?: Timestamp;
  termination_date?: Timestamp;
  contract_type: 'employment' | 'b2b';  // determinuje okres retencji
}
workos_user_id?: string;                // do sync tracking
```

### 6.4 Scheduled function: `retentionCleanupScan`

- `onSchedule('every monday 02:00')`
- Query `users` where `account_status == 'anonymized'`
- Sprawdz `retention_policy.min_retention_until < now()`
- Flaguj `eligible_for_purge = true`
- Raport do `admin_reports/retention_scan_{date}`
- Notyfikacja Google Chat webhook
- **NIE auto-purge** — wymaga manualnej decyzji admina (GDPR Art. 17)

---

## 7. Cloud Functions

### 7.1 Nowe callable (plik: `adminFunctions.ts`)

| Funkcja | Uprawnienie | Input | Output |
|---------|-------------|-------|--------|
| `adminListAllUsers` | `staff.users.read` | `{ filters, cursor?, limit? }` | `{ users[], nextCursor?, total }` |
| `adminGetUserDetail` | `staff.users.read` | `{ uid }` | `{ user, syncStatus, retention }` |
| `adminUpdateUser` | `staff.users.manage` | `{ uid, updates }` | `{ success }` |
| `adminChangeStaffRole` | `staff.users.role_change` | `{ uid, new_role }` | `{ success }` |
| `adminSuspendUser` | `staff.users.manage` | `{ uid, action: 'suspend'\|'reactivate' }` | `{ success }` |
| `adminDeleteUser` | `staff.users.delete` | `{ uid }` | `{ success, phase }` |
| `adminForceAnonymize` | `staff.users.delete` | `{ uid }` | `{ success, phase }` |
| `adminGetSyncDashboard` | `staff.sync.read` | `{}` | `{ firebase, workos, synced, orphans[] }` |
| `adminTriggerSyncScan` | `staff.sync.execute` | `{}` | `{ success, scanned }` |
| `adminFixSyncOrphan` | `staff.sync.execute` | `{ uid, action }` | `{ success }` |
| `adminGetRetentionDashboard` | `staff.retention.read` | `{}` | `{ pending[], anonymized[], eligible[] }` |
| `adminBulkPurge` | `staff.retention.purge` | `{ uids[] }` | `{ success, purged, skipped }` |
| `adminGetAuditLogs` | `staff.audit.read` | `{ filters, cursor?, limit? }` | `{ logs[], nextCursor? }` |
| `adminRevokeUserSessions` | `staff.users.manage` | `{ uid }` | `{ success }` |

### 7.2 Nowe scheduled (plik: `adminScheduledFunctions.ts`)

| Funkcja | Harmonogram | Opis |
|---------|-------------|------|
| `adminReconcileWorkOSSync` | Niedziela 03:00 CET | WorkOS ↔ Firebase reconciliation |
| `retentionCleanupScan` | Poniedzialek 02:00 CET | Flagowanie kont eligible_for_purge |

### 7.3 Modyfikacje istniejacych

| Funkcja | Plik | Zmiana |
|---------|------|--------|
| `executeAccountAnonymization` | `accountDeletionFunctions.ts` | + kasowanie WorkOS user, + zapis retention_policy, + staff CRM cleanup |
| `purgeAnonymizedAccount` | `accountDeletionFunctions.ts` | + check retention period — odmowa jesli za wczesnie |
| `listUsersForStaff` | `staffFunctions.ts` | Rozszerzenie o filtrowanie po wszystkich typach (nie tylko non-staff active) |

---

## 8. Firestore schema

### 8.1 Nowe kolekcje

**`user_sync_status/{uid}`** — patrz sekcja 5.2

**`admin_reports/{reportId}`**:
```typescript
interface AdminReport {
  type: 'retention_scan';
  generated_at: Timestamp;
  eligible_for_purge: number;
  total_anonymized: number;
  total_pending_deletion: number;
  details: Array<{
    uid: string;
    user_type: string;
    anonymized_at: Timestamp;
    eligible_since: Timestamp;
  }>;
}
```

### 8.2 Nowe pola na istniejacych kolekcjach

**`users/{uid}`**: + `retention_policy`, `employment_info`, `workos_user_id` (patrz sekcja 6.3)

### 8.3 Nowe audit event types

```
staff_offboarding_initiated
staff_role_changed
user_suspended_by_admin
user_reactivated_by_admin
sync_reconciliation_completed
sync_orphan_fixed
retention_scan_completed
bulk_purge_executed
```

### 8.4 Firestore Security Rules

```
match /user_sync_status/{uid} {
  allow read: if request.auth != null
    && request.auth.token.user_type == 'staff'
    && request.auth.token.staff_role == 'admin';
  allow write: if false;
}

match /admin_reports/{reportId} {
  allow read: if request.auth != null
    && request.auth.token.user_type == 'staff'
    && request.auth.token.staff_role == 'admin';
  allow write: if false;
}
```

---

## 9. Pliki do utworzenia / modyfikacji

### 9.1 NOWE pliki (20)

**Backend (2):**

| Plik | Opis |
|------|------|
| `packages/contexts/iam/src/infrastructure/http/adminFunctions.ts` | 14 Cloud Functions callable |
| `packages/contexts/iam/src/infrastructure/http/adminScheduledFunctions.ts` | 2 scheduled functions |

**Frontend (10 stron + 4 komponenty):**

| Plik | Opis |
|------|------|
| `packages/web/src/app/(dashboard)/admin/users/page.tsx` | Lista uzytkownikow |
| `packages/web/src/app/(dashboard)/admin/users/[uid]/page.tsx` | Szczegoly uzytkownika |
| `packages/web/src/app/(dashboard)/admin/users/staff/page.tsx` | Pracownicy |
| `packages/web/src/app/(dashboard)/admin/users/sync/page.tsx` | WorkOS sync dashboard |
| `packages/web/src/app/(dashboard)/admin/users/retention/page.tsx` | Retencja danych |
| `packages/web/src/app/(dashboard)/admin/audit-log/page.tsx` | Dziennik audytu |
| `packages/web/src/components/admin/admin-user-filters.tsx` | Komponent filtrow |
| `packages/web/src/components/admin/user-badges.tsx` | StatusBadge, TypeBadge, RoleBadge |
| `packages/web/src/components/admin/retention-countdown.tsx` | Countdown retencji |
| `packages/web/src/components/admin/confirm-dialog.tsx` | Modal potwierdzenia |

### 9.2 MODYFIKOWANE pliki (12)

| Plik | Zmiana |
|------|--------|
| `packages/shared/src/types/auth.ts` | `StaffRole` += `'lab' \| 'field_lead' \| 'finance'` |
| `packages/shared/src/types/permissions.ts` | Nowe `StaffPermission` + mapowania rol |
| `packages/contexts/iam/src/domain/entities/User.ts` | Nowe StaffRole, workos_user_id |
| `packages/contexts/iam/src/domain/ports/driven/AuthProvider.ts` | + listAllUsers, deleteUser, getUserById |
| `packages/contexts/iam/src/infrastructure/external/WorkOSAuthProvider.ts` | Implementacja nowych metod |
| `packages/contexts/iam/src/infrastructure/http/accountDeletionFunctions.ts` | Retention check, WorkOS cleanup |
| `packages/contexts/iam/src/infrastructure/http/staffFunctions.ts` | Rozszerzenie listUsersForStaff |
| `packages/contexts/iam/src/index.ts` | Eksport admin functions |
| `packages/api-gateway/src/index.ts` | Rejestracja nowych functions |
| `packages/web/src/lib/views/` (3 pliki: types, configs, nav) | Widok `admin` + nawigacja |
| `packages/web/src/lib/firebase-callable.ts` | 14 nowych callable wrappers |
| `firestore.rules` | Reguly dla `user_sync_status`, `admin_reports` |

---

## 10. Etapy implementacji

### Etap 1: Fundament — role + permissions + basic admin UI

1. Rozszerzenie `StaffRole` i `StaffPermission` w shared
2. Aktualizacja mapowania rol w permissions.ts
3. `adminListAllUsers` + `adminGetUserDetail` Cloud Functions
4. Callable wrappers w firebase-callable.ts
5. Widok `admin` w view system (view-configs, nav-configs, types)
6. `/admin/users` — lista z filtrami i paginacja
7. `/admin/users/[uid]` — szczegoly z zakladkami Profil + Farmy
8. Firestore rules dla nowych kolekcji
9. Eksporty w index files + api-gateway

### Etap 2: Akcje zarzadzania uzytkownikami

1. `adminSuspendUser`, `adminUpdateUser`, `adminChangeStaffRole`
2. `adminDeleteUser`, `adminForceAnonymize`
3. `adminRevokeUserSessions`
4. Detail page — przyciski akcji + confirm dialog
5. `/admin/users/staff` — zarzadzanie pracownikami
6. Audit logging dla nowych eventow

### Etap 3: WorkOS Sync

1. Rozszerzenie `WorkOSAuthProvider` o list/delete/getById
2. `adminGetSyncDashboard`, `adminTriggerSyncScan`, `adminFixSyncOrphan`
3. `adminReconcileWorkOSSync` scheduled function
4. Modyfikacja `executeAccountAnonymization` — kasowanie WorkOS user
5. `/admin/users/sync` — dashboard synchronizacji
6. Zakladka Synchronizacja w user detail

### Etap 4: Retencja danych

1. Nowe pola `retention_policy` + `employment_info` na user doc
2. Modyfikacja `purgeAnonymizedAccount` — retention check
3. `retentionCleanupScan` scheduled function
4. `adminGetRetentionDashboard`, `adminBulkPurge`
5. `/admin/users/retention` — dashboard retencji
6. Zakladka Retencja w user detail
7. Google Chat webhook notification

### Etap 5: Audit log + polish

1. `adminGetAuditLogs` Cloud Function
2. `/admin/audit-log` — dziennik audytu
3. Zakladka Historia w user detail
4. Loading states, error handling, empty states

---

## 11. Weryfikacja

```bash
npm run build     # Kompilacja TypeScript + ESLint (17/17 packages)
npm test          # Testy RBAC (permissions.test.ts, authorization.test.ts)
firebase deploy   # Deploy functions + hosting + rules
```

### Testy manualne

- [ ] Admin widzi widok Admin z pelna nawigacja /admin/*
- [ ] Sales/Support/Ops NIE widza widoku Admin
- [ ] Admin moze listowac, filtrowac, przeszukiwac uzytkownikow
- [ ] Admin moze zmienic staff_role (custom claims refresh)
- [ ] Admin moze suspend/reactivate user
- [ ] Admin moze inicjowac kasowanie (3-fazy)
- [ ] Purge odmawia jesli retencja nie minela
- [ ] Kasowanie usera kasuje rowniez z WorkOS
- [ ] WorkOS sync dashboard pokazuje sieroty
- [ ] Retention dashboard pokazuje countdown

---

## 12. Kluczowe decyzje projektowe

| Decyzja | Uzasadnienie |
|---------|-------------|
| Admin functions w IAM context (nie osobny BC) | Admin zarzadza bytami IAM — separacja przez plik `adminFunctions.ts` |
| Cursor pagination (nie offset) | Skalowalnosc Firestore — offset jest O(n) |
| Sync status w osobnej kolekcji | Metadata operacyjne, trackuje tez sieroty bez user doc |
| NIE auto-purge | GDPR wymaga swiadomej decyzji czlowieka |
| Retention policy na dokumencie (nie computed) | Reguly moga sie zmieniac — user rzadzony regulami z momentu kasowania |
| Force token refresh po zmianie roli | `auth.revokeRefreshTokens()` — natychmiastowe dzialanie claims |
| contract_type na user doc | Mix UoP/B2B — rozne okresy retencji w jednym zespole |
