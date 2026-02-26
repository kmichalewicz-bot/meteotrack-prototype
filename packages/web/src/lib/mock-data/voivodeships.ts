/** All 16 Polish voivodeships (wojewodztwa) */
export interface Voivodeship {
  key: string;
  name: string;
}

export const VOIVODESHIPS: Voivodeship[] = [
  { key: 'dolnoslaskie', name: 'Dolnoslaskie' },
  { key: 'kujawsko-pomorskie', name: 'Kujawsko-pomorskie' },
  { key: 'lubelskie', name: 'Lubelskie' },
  { key: 'lubuskie', name: 'Lubuskie' },
  { key: 'lodzkie', name: 'Lodzkie' },
  { key: 'malopolskie', name: 'Malopolskie' },
  { key: 'mazowieckie', name: 'Mazowieckie' },
  { key: 'opolskie', name: 'Opolskie' },
  { key: 'podkarpackie', name: 'Podkarpackie' },
  { key: 'podlaskie', name: 'Podlaskie' },
  { key: 'pomorskie', name: 'Pomorskie' },
  { key: 'slaskie', name: 'Slaskie' },
  { key: 'swietokrzyskie', name: 'Swietokrzyskie' },
  { key: 'warminsko-mazurskie', name: 'Warminsko-mazurskie' },
  { key: 'wielkopolskie', name: 'Wielkopolskie' },
  { key: 'zachodniopomorskie', name: 'Zachodniopomorskie' },
];
