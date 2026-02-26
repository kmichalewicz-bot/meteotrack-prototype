import type { Alert } from './types';

export const mockAlerts: Alert[] = [
  { id: 'a1', type: 'weather', severity: 'critical', title: 'Silne przymrozki 5-7 lutego', description: 'Temperatura nocna do -6°C. Zabezpiecz plantacje rzepaku ozimego na Polu za Lasem. Ryzyko uszkodzen rozet.', field_id: 'f2', created_at: '2026-02-03T08:00:00', action_label: 'Sprawdz prognoze', action_url: '/weather' },
  { id: 'a2', type: 'application_window', severity: 'warning', title: 'Okno wapnowania: 15-28 lutego', description: 'Pole Dolne wymaga wapnowania (pH 5.2). Optymalne warunki po ustaniu mrozow. Rekomendacja: 2.5 t CaO/ha.', field_id: 'f3', created_at: '2026-02-02T10:00:00', action_label: 'Zobacz plan', action_url: '/plans' },
  { id: 'a3', type: 'compliance', severity: 'info', title: 'Termin wniosku ekoschema: 15 marca', description: 'Pozostalo 40 dni na zlozenie wniosku o platnosci ekoschemat w ARiMR. Masz 3 z 5 programow aktywnych.', created_at: '2026-02-01T12:00:00', action_label: 'Sprawdz status', action_url: '/dashboard' },
  { id: 'a4', type: 'soil', severity: 'warning', title: 'Niski fosfor na Lakach', description: 'Laki (TUZ) wykazuja bardzo niski poziom fosforu (6.2 mg P2O5/100g). Rozwaz nawozenie fosforowe przed rozpoczeciem sezonu.', field_id: 'f6', created_at: '2026-01-28T09:00:00', action_label: 'Zobacz wyniki', action_url: '/fields/f6' },
  { id: 'a5', type: 'market', severity: 'info', title: 'Ceny nawozow azotowych spadly o 8%', description: 'Saletrzak 34% dostepny w cenie 1,620 PLN/t (spadek z 1,760 PLN/t). Dobry moment na zakup przed sezonem wiosennym.', created_at: '2026-01-30T14:00:00', action_label: 'Zobacz oferty' },
];
