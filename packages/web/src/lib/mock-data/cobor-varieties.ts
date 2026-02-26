import type { CoborVariety } from './types';

// ---------------------------------------------------------------------------
// COBORU 2025 variety data — real variety names with realistic trait ratings
// ---------------------------------------------------------------------------

const wheat: CoborVariety[] = [
  // --- Pszenica ozima (Winter wheat) ---
  { name: 'Artist', crop: 'Pszenica ozima', qualityClass: 'chlebowa', yearRecommended: 2021, breeder: 'Saaten-Union', traits: { yieldPotential: 5, winterHardiness: 4, diseaseResistance: 4, lodgingResistance: 4, proteinContent: 3 } },
  { name: 'RGT Kilimanjaro', crop: 'Pszenica ozima', qualityClass: 'chlebowa', yearRecommended: 2022, breeder: 'RAGT', traits: { yieldPotential: 5, winterHardiness: 4, diseaseResistance: 4, lodgingResistance: 3, proteinContent: 4 } },
  { name: 'Linus', crop: 'Pszenica ozima', qualityClass: 'chlebowa', yearRecommended: 2020, breeder: 'Saaten-Union', traits: { yieldPotential: 4, winterHardiness: 4, diseaseResistance: 4, lodgingResistance: 4, proteinContent: 4 } },
  { name: 'RGT Bilanz', crop: 'Pszenica ozima', qualityClass: 'chlebowa', yearRecommended: 2019, breeder: 'RAGT', traits: { yieldPotential: 4, winterHardiness: 3, diseaseResistance: 3, lodgingResistance: 4, proteinContent: 4 } },
  { name: 'Hondia', crop: 'Pszenica ozima', qualityClass: 'jakosciowa', yearRecommended: 2017, breeder: 'HR Danko', traits: { yieldPotential: 4, winterHardiness: 4, diseaseResistance: 3, lodgingResistance: 3, proteinContent: 5 } },
  { name: 'Formacja', crop: 'Pszenica ozima', qualityClass: 'chlebowa', yearRecommended: 2021, breeder: 'HR Strzelce', traits: { yieldPotential: 4, winterHardiness: 5, diseaseResistance: 3, lodgingResistance: 4, proteinContent: 3 } },
  { name: 'Patras', crop: 'Pszenica ozima', qualityClass: 'jakosciowa', yearRecommended: 2018, breeder: 'Saaten-Union', traits: { yieldPotential: 4, winterHardiness: 3, diseaseResistance: 4, lodgingResistance: 4, proteinContent: 5 } },
  { name: 'Belissa', crop: 'Pszenica ozima', qualityClass: 'chlebowa', yearRecommended: 2022, breeder: 'HR Strzelce', traits: { yieldPotential: 4, winterHardiness: 4, diseaseResistance: 4, lodgingResistance: 3, proteinContent: 4 } },
  { name: 'Medalistka', crop: 'Pszenica ozima', qualityClass: 'chlebowa', yearRecommended: 2023, breeder: 'HR Danko', traits: { yieldPotential: 4, winterHardiness: 4, diseaseResistance: 3, lodgingResistance: 4, proteinContent: 3 } },
  { name: 'Rotax', crop: 'Pszenica ozima', qualityClass: 'chlebowa', yearRecommended: 2020, breeder: 'Saaten-Union', traits: { yieldPotential: 5, winterHardiness: 3, diseaseResistance: 3, lodgingResistance: 4, proteinContent: 3 } },
  { name: 'Euforia', crop: 'Pszenica ozima', qualityClass: 'chlebowa', yearRecommended: 2021, breeder: 'HR Strzelce', traits: { yieldPotential: 4, winterHardiness: 4, diseaseResistance: 4, lodgingResistance: 3, proteinContent: 4 } },
  { name: 'Owacja', crop: 'Pszenica ozima', qualityClass: 'chlebowa', yearRecommended: 2019, breeder: 'HR Danko', traits: { yieldPotential: 3, winterHardiness: 5, diseaseResistance: 3, lodgingResistance: 4, proteinContent: 4 } },
  { name: 'Arkadia', crop: 'Pszenica ozima', qualityClass: 'jakosciowa', yearRecommended: 2016, breeder: 'HR Danko', traits: { yieldPotential: 3, winterHardiness: 5, diseaseResistance: 3, lodgingResistance: 3, proteinContent: 5 } },
  { name: 'Comandor', crop: 'Pszenica ozima', qualityClass: 'chlebowa', yearRecommended: 2022, breeder: 'HR Strzelce', traits: { yieldPotential: 4, winterHardiness: 4, diseaseResistance: 3, lodgingResistance: 4, proteinContent: 3 } },
  { name: 'KWS Ozon', crop: 'Pszenica ozima', qualityClass: 'chlebowa', yearRecommended: 2021, breeder: 'KWS', traits: { yieldPotential: 4, winterHardiness: 3, diseaseResistance: 4, lodgingResistance: 4, proteinContent: 3 } },
  { name: 'Sailor', crop: 'Pszenica ozima', qualityClass: 'pastewna', yearRecommended: 2023, breeder: 'Saaten-Union', traits: { yieldPotential: 5, winterHardiness: 3, diseaseResistance: 3, lodgingResistance: 4, proteinContent: 2 } },
  { name: 'KWS Dakotana', crop: 'Pszenica ozima', qualityClass: 'chlebowa', yearRecommended: 2022, breeder: 'KWS', traits: { yieldPotential: 4, winterHardiness: 3, diseaseResistance: 4, lodgingResistance: 4, proteinContent: 3 } },
  { name: 'Kometa', crop: 'Pszenica ozima', qualityClass: 'chlebowa', yearRecommended: 2020, breeder: 'HR Strzelce', traits: { yieldPotential: 4, winterHardiness: 4, diseaseResistance: 3, lodgingResistance: 3, proteinContent: 4 } },
  { name: 'RGT Sacramento CCA', crop: 'Pszenica ozima', qualityClass: 'chlebowa', yearRecommended: 2024, breeder: 'RAGT', traits: { yieldPotential: 5, winterHardiness: 3, diseaseResistance: 4, lodgingResistance: 4, proteinContent: 3 } },
  { name: 'KWS Spencer', crop: 'Pszenica ozima', qualityClass: 'chlebowa', yearRecommended: 2021, breeder: 'KWS', traits: { yieldPotential: 4, winterHardiness: 4, diseaseResistance: 4, lodgingResistance: 3, proteinContent: 3 } },
  { name: 'Fakir', crop: 'Pszenica ozima', qualityClass: 'chlebowa', yearRecommended: 2019, breeder: 'HR Danko', traits: { yieldPotential: 3, winterHardiness: 5, diseaseResistance: 3, lodgingResistance: 4, proteinContent: 4 } },
  { name: 'LG Jutta', crop: 'Pszenica ozima', qualityClass: 'chlebowa', yearRecommended: 2023, breeder: 'Limagrain', traits: { yieldPotential: 4, winterHardiness: 3, diseaseResistance: 4, lodgingResistance: 4, proteinContent: 3 } },
  { name: 'Findus CCA', crop: 'Pszenica ozima', qualityClass: 'chlebowa', yearRecommended: 2024, breeder: 'Saaten-Union', traits: { yieldPotential: 5, winterHardiness: 3, diseaseResistance: 4, lodgingResistance: 4, proteinContent: 3 } },
  { name: 'RGT Metronom', crop: 'Pszenica ozima', qualityClass: 'chlebowa', yearRecommended: 2022, breeder: 'RAGT', traits: { yieldPotential: 4, winterHardiness: 3, diseaseResistance: 4, lodgingResistance: 3, proteinContent: 4 } },
  { name: 'Natula', crop: 'Pszenica ozima', qualityClass: 'chlebowa', yearRecommended: 2021, breeder: 'HR Strzelce', traits: { yieldPotential: 4, winterHardiness: 4, diseaseResistance: 3, lodgingResistance: 4, proteinContent: 3 } },
  { name: 'Tytanika', crop: 'Pszenica ozima', qualityClass: 'chlebowa', yearRecommended: 2020, breeder: 'HR Danko', traits: { yieldPotential: 3, winterHardiness: 5, diseaseResistance: 3, lodgingResistance: 3, proteinContent: 4 } },
  { name: 'Hybery F', crop: 'Pszenica ozima', qualityClass: 'pastewna', yearRecommended: 2023, breeder: 'Saaten-Union', traits: { yieldPotential: 5, winterHardiness: 3, diseaseResistance: 3, lodgingResistance: 4, proteinContent: 2 } },
  { name: 'Rivero', crop: 'Pszenica ozima', qualityClass: 'chlebowa', yearRecommended: 2023, breeder: 'Limagrain', traits: { yieldPotential: 4, winterHardiness: 3, diseaseResistance: 4, lodgingResistance: 4, proteinContent: 3 } },
  { name: 'Delawar', crop: 'Pszenica ozima', qualityClass: 'jakosciowa', yearRecommended: 2022, breeder: 'Saaten-Union', traits: { yieldPotential: 3, winterHardiness: 4, diseaseResistance: 4, lodgingResistance: 3, proteinContent: 5 } },
  { name: 'Ostroga', crop: 'Pszenica ozima', qualityClass: 'chlebowa', yearRecommended: 2018, breeder: 'HR Strzelce', traits: { yieldPotential: 3, winterHardiness: 5, diseaseResistance: 3, lodgingResistance: 4, proteinContent: 4 } },
  { name: 'Bonanza', crop: 'Pszenica ozima', qualityClass: 'chlebowa', yearRecommended: 2021, breeder: 'HR Danko', traits: { yieldPotential: 4, winterHardiness: 5, diseaseResistance: 3, lodgingResistance: 3, proteinContent: 3 } },
  { name: 'Plejada', crop: 'Pszenica ozima', qualityClass: 'chlebowa', yearRecommended: 2020, breeder: 'HR Strzelce', traits: { yieldPotential: 4, winterHardiness: 4, diseaseResistance: 3, lodgingResistance: 4, proteinContent: 3 } },
  { name: 'Pokusa', crop: 'Pszenica ozima', qualityClass: 'jakosciowa', yearRecommended: 2019, breeder: 'HR Danko', traits: { yieldPotential: 3, winterHardiness: 4, diseaseResistance: 3, lodgingResistance: 3, proteinContent: 5 } },
  { name: 'SY Orofino', crop: 'Pszenica ozima', qualityClass: 'chlebowa', yearRecommended: 2023, breeder: 'Syngenta', traits: { yieldPotential: 4, winterHardiness: 3, diseaseResistance: 4, lodgingResistance: 4, proteinContent: 3 } },
  { name: 'KWS Firebird', crop: 'Pszenica ozima', qualityClass: 'pastewna', yearRecommended: 2023, breeder: 'KWS', traits: { yieldPotential: 5, winterHardiness: 3, diseaseResistance: 3, lodgingResistance: 4, proteinContent: 2 } },
  { name: 'Blyskawica', crop: 'Pszenica ozima', qualityClass: 'chlebowa', yearRecommended: 2024, breeder: 'HR Strzelce', traits: { yieldPotential: 4, winterHardiness: 4, diseaseResistance: 4, lodgingResistance: 3, proteinContent: 3 } },
  { name: 'Apostel', crop: 'Pszenica ozima', qualityClass: 'chlebowa', yearRecommended: 2022, breeder: 'Saaten-Union', traits: { yieldPotential: 4, winterHardiness: 3, diseaseResistance: 4, lodgingResistance: 4, proteinContent: 3 } },
  { name: 'Frisky', crop: 'Pszenica ozima', qualityClass: 'pastewna', yearRecommended: 2024, breeder: 'Limagrain', traits: { yieldPotential: 5, winterHardiness: 3, diseaseResistance: 3, lodgingResistance: 4, proteinContent: 2 } },
];

const corn: CoborVariety[] = [
  // --- Kukurydza — Early (FAO 200-230) ---
  { name: 'Ashley', crop: 'Kukurydza', yearRecommended: 2022, breeder: 'Limagrain', traits: { yieldPotential: 3, diseaseResistance: 4, lodgingResistance: 4 } },
  { name: 'KWS Emporio', crop: 'Kukurydza', yearRecommended: 2023, breeder: 'KWS', traits: { yieldPotential: 3, diseaseResistance: 4, lodgingResistance: 3 } },
  { name: 'Wesley', crop: 'Kukurydza', yearRecommended: 2021, breeder: 'Limagrain', traits: { yieldPotential: 3, diseaseResistance: 3, lodgingResistance: 4 } },
  { name: 'Aktoro', crop: 'Kukurydza', yearRecommended: 2022, breeder: 'KWS', traits: { yieldPotential: 3, diseaseResistance: 4, lodgingResistance: 3 } },
  { name: 'P8255', crop: 'Kukurydza', yearRecommended: 2023, breeder: 'Pioneer', traits: { yieldPotential: 4, diseaseResistance: 3, lodgingResistance: 4 } },
  { name: 'Sy Fanfara', crop: 'Kukurydza', yearRecommended: 2022, breeder: 'Syngenta', traits: { yieldPotential: 3, diseaseResistance: 4, lodgingResistance: 3 } },
  { name: 'SM Sobieski', crop: 'Kukurydza', yearRecommended: 2024, breeder: 'Saatbau', traits: { yieldPotential: 3, diseaseResistance: 3, lodgingResistance: 4 } },
  // --- Kukurydza — Mid-early (FAO 240-260) ---
  { name: 'Inception', crop: 'Kukurydza', yearRecommended: 2023, breeder: 'Limagrain', traits: { yieldPotential: 4, diseaseResistance: 4, lodgingResistance: 3 } },
  { name: 'P8904', crop: 'Kukurydza', yearRecommended: 2022, breeder: 'Pioneer', traits: { yieldPotential: 4, diseaseResistance: 3, lodgingResistance: 4 } },
  { name: 'FarmuellerCCA', crop: 'Kukurydza', yearRecommended: 2024, breeder: 'Farmsaat', traits: { yieldPotential: 4, diseaseResistance: 4, lodgingResistance: 3 } },
  { name: 'KWS Camillo', crop: 'Kukurydza', yearRecommended: 2023, breeder: 'KWS', traits: { yieldPotential: 4, diseaseResistance: 3, lodgingResistance: 4 } },
  { name: 'Lunexal', crop: 'Kukurydza', yearRecommended: 2021, breeder: 'Saatbau', traits: { yieldPotential: 4, diseaseResistance: 4, lodgingResistance: 3 } },
  { name: 'Murphey', crop: 'Kukurydza', yearRecommended: 2022, breeder: 'Limagrain', traits: { yieldPotential: 4, diseaseResistance: 3, lodgingResistance: 4 } },
  { name: 'Sunbird', crop: 'Kukurydza', yearRecommended: 2023, breeder: 'Syngenta', traits: { yieldPotential: 4, diseaseResistance: 4, lodgingResistance: 3 } },
  { name: 'P9255', crop: 'Kukurydza', yearRecommended: 2021, breeder: 'Pioneer', traits: { yieldPotential: 5, diseaseResistance: 3, lodgingResistance: 4 } },
  // --- Kukurydza — Mid-late (FAO 270-300) ---
  { name: 'LID3306C', crop: 'Kukurydza', yearRecommended: 2024, breeder: 'Lidea', traits: { yieldPotential: 5, diseaseResistance: 3, lodgingResistance: 3 } },
  { name: 'P9610', crop: 'Kukurydza', yearRecommended: 2022, breeder: 'Pioneer', traits: { yieldPotential: 5, diseaseResistance: 3, lodgingResistance: 4 } },
  { name: 'Winterstore', crop: 'Kukurydza', yearRecommended: 2023, breeder: 'KWS', traits: { yieldPotential: 5, diseaseResistance: 4, lodgingResistance: 3 } },
  { name: 'P0710', crop: 'Kukurydza', yearRecommended: 2021, breeder: 'Pioneer', traits: { yieldPotential: 5, diseaseResistance: 3, lodgingResistance: 3 } },
  { name: 'RGT Alexx', crop: 'Kukurydza', yearRecommended: 2023, breeder: 'RAGT', traits: { yieldPotential: 5, diseaseResistance: 4, lodgingResistance: 3 } },
  { name: 'P9639', crop: 'Kukurydza', yearRecommended: 2022, breeder: 'Pioneer', traits: { yieldPotential: 5, diseaseResistance: 3, lodgingResistance: 4 } },
];

const rapeseed: CoborVariety[] = [
  { name: 'Ambassador', crop: 'Rzepak ozimy', yearRecommended: 2018, breeder: 'Limagrain', traits: { yieldPotential: 4, winterHardiness: 4, diseaseResistance: 3, lodgingResistance: 4 } },
  { name: 'Architect', crop: 'Rzepak ozimy', yearRecommended: 2021, breeder: 'Limagrain', traits: { yieldPotential: 4, winterHardiness: 3, diseaseResistance: 4, lodgingResistance: 4 } },
  { name: 'Aurelia', crop: 'Rzepak ozimy', yearRecommended: 2022, breeder: 'HR Strzelce', traits: { yieldPotential: 4, winterHardiness: 4, diseaseResistance: 3, lodgingResistance: 3 } },
  { name: 'DK Exstrom', crop: 'Rzepak ozimy', yearRecommended: 2019, breeder: 'Dekalb', traits: { yieldPotential: 5, winterHardiness: 3, diseaseResistance: 4, lodgingResistance: 4 } },
  { name: 'DK Expansion', crop: 'Rzepak ozimy', yearRecommended: 2022, breeder: 'Dekalb', traits: { yieldPotential: 5, winterHardiness: 3, diseaseResistance: 4, lodgingResistance: 3 } },
  { name: 'ES Capello', crop: 'Rzepak ozimy', yearRecommended: 2023, breeder: 'Euralis', traits: { yieldPotential: 4, winterHardiness: 4, diseaseResistance: 4, lodgingResistance: 3 } },
  { name: 'Finesse', crop: 'Rzepak ozimy', yearRecommended: 2020, breeder: 'RAGT', traits: { yieldPotential: 4, winterHardiness: 3, diseaseResistance: 3, lodgingResistance: 4 } },
  { name: 'Mercedes', crop: 'Rzepak ozimy', yearRecommended: 2021, breeder: 'KWS', traits: { yieldPotential: 4, winterHardiness: 4, diseaseResistance: 3, lodgingResistance: 4 } },
  { name: 'Pepper', crop: 'Rzepak ozimy', yearRecommended: 2022, breeder: 'Limagrain', traits: { yieldPotential: 4, winterHardiness: 3, diseaseResistance: 4, lodgingResistance: 3 } },
  { name: 'PT303', crop: 'Rzepak ozimy', yearRecommended: 2023, breeder: 'Pioneer', traits: { yieldPotential: 5, winterHardiness: 3, diseaseResistance: 3, lodgingResistance: 4 } },
  { name: 'Harry', crop: 'Rzepak ozimy', yearRecommended: 2024, breeder: 'Limagrain', traits: { yieldPotential: 5, winterHardiness: 4, diseaseResistance: 4, lodgingResistance: 3 } },
];

const winterBarley: CoborVariety[] = [
  { name: 'KWS Kosmos', crop: 'Jeczmien ozimy', yearRecommended: 2021, breeder: 'KWS', traits: { yieldPotential: 4, winterHardiness: 4, diseaseResistance: 3, lodgingResistance: 4 } },
  { name: 'SU Hylona', crop: 'Jeczmien ozimy', yearRecommended: 2022, breeder: 'Saaten-Union', traits: { yieldPotential: 4, winterHardiness: 3, diseaseResistance: 4, lodgingResistance: 3 } },
  { name: 'LG Flamenco', crop: 'Jeczmien ozimy', yearRecommended: 2023, breeder: 'Limagrain', traits: { yieldPotential: 5, winterHardiness: 3, diseaseResistance: 4, lodgingResistance: 4 } },
  { name: 'Friederike', crop: 'Jeczmien ozimy', yearRecommended: 2020, breeder: 'Saaten-Union', traits: { yieldPotential: 3, winterHardiness: 5, diseaseResistance: 3, lodgingResistance: 4 } },
  { name: 'KWS Higgins', crop: 'Jeczmien ozimy', yearRecommended: 2022, breeder: 'KWS', traits: { yieldPotential: 4, winterHardiness: 4, diseaseResistance: 4, lodgingResistance: 3 } },
  { name: 'Meridian', crop: 'Jeczmien ozimy', yearRecommended: 2021, breeder: 'HR Strzelce', traits: { yieldPotential: 4, winterHardiness: 4, diseaseResistance: 3, lodgingResistance: 4 } },
];

const springBarley: CoborVariety[] = [
  { name: 'KWS Irina', crop: 'Jeczmien jary', qualityClass: 'ogolnouzytkowa', yearRecommended: 2021, breeder: 'KWS', traits: { yieldPotential: 4, diseaseResistance: 4, lodgingResistance: 3, proteinContent: 3 } },
  { name: 'Planet', crop: 'Jeczmien jary', qualityClass: 'ogolnouzytkowa', yearRecommended: 2018, breeder: 'Saaten-Union', traits: { yieldPotential: 4, diseaseResistance: 3, lodgingResistance: 4, proteinContent: 3 } },
  { name: 'Laureate', crop: 'Jeczmien jary', qualityClass: 'ogolnouzytkowa', yearRecommended: 2020, breeder: 'Syngenta', traits: { yieldPotential: 4, diseaseResistance: 4, lodgingResistance: 3, proteinContent: 4 } },
  { name: 'RGT Planet', crop: 'Jeczmien jary', qualityClass: 'ogolnouzytkowa', yearRecommended: 2022, breeder: 'RAGT', traits: { yieldPotential: 5, diseaseResistance: 3, lodgingResistance: 4, proteinContent: 3 } },
  { name: 'Quench', crop: 'Jeczmien jary', qualityClass: 'ogolnouzytkowa', yearRecommended: 2019, breeder: 'Syngenta', traits: { yieldPotential: 3, diseaseResistance: 4, lodgingResistance: 4, proteinContent: 4 } },
  { name: 'Focus', crop: 'Jeczmien jary', qualityClass: 'ogolnouzytkowa', yearRecommended: 2023, breeder: 'HR Danko', traits: { yieldPotential: 4, diseaseResistance: 3, lodgingResistance: 3, proteinContent: 4 } },
];

const sugarBeet: CoborVariety[] = [
  { name: 'Smart Belamia KWS', crop: 'Burak cukrowy', yearRecommended: 2022, breeder: 'KWS', traits: { yieldPotential: 5, diseaseResistance: 4, lodgingResistance: 3 } },
  { name: 'Smart Danusia KWS', crop: 'Burak cukrowy', yearRecommended: 2023, breeder: 'KWS', traits: { yieldPotential: 4, diseaseResistance: 4, lodgingResistance: 3 } },
  { name: 'Bolero', crop: 'Burak cukrowy', yearRecommended: 2021, breeder: 'Strube', traits: { yieldPotential: 4, diseaseResistance: 3, lodgingResistance: 3 } },
  { name: 'Jesabel', crop: 'Burak cukrowy', yearRecommended: 2022, breeder: 'SESVanderHave', traits: { yieldPotential: 4, diseaseResistance: 4, lodgingResistance: 3 } },
  { name: 'Genki', crop: 'Burak cukrowy', yearRecommended: 2024, breeder: 'KWS', traits: { yieldPotential: 5, diseaseResistance: 3, lodgingResistance: 3 } },
];

const peas: CoborVariety[] = [
  { name: 'Batuta', crop: 'Groch', qualityClass: 'pastewna', yearRecommended: 2019, breeder: 'HR Strzelce', traits: { yieldPotential: 4, diseaseResistance: 3, lodgingResistance: 3, proteinContent: 4 } },
  { name: 'Milwa', crop: 'Groch', qualityClass: 'pastewna', yearRecommended: 2021, breeder: 'HR Danko', traits: { yieldPotential: 3, diseaseResistance: 4, lodgingResistance: 3, proteinContent: 4 } },
  { name: 'Tarchalska', crop: 'Groch', qualityClass: 'pastewna', yearRecommended: 2020, breeder: 'HR Strzelce', traits: { yieldPotential: 4, diseaseResistance: 3, lodgingResistance: 4, proteinContent: 3 } },
  { name: 'Klif', crop: 'Groch', qualityClass: 'pastewna', yearRecommended: 2022, breeder: 'HR Danko', traits: { yieldPotential: 4, diseaseResistance: 4, lodgingResistance: 3, proteinContent: 4 } },
];

const fabaBeans: CoborVariety[] = [
  { name: 'Fanfare', crop: 'Bobik', qualityClass: 'pastewna', yearRecommended: 2020, breeder: 'HR Strzelce', traits: { yieldPotential: 4, diseaseResistance: 3, lodgingResistance: 3, proteinContent: 4 } },
  { name: 'Apollo', crop: 'Bobik', qualityClass: 'pastewna', yearRecommended: 2021, breeder: 'Saaten-Union', traits: { yieldPotential: 3, diseaseResistance: 4, lodgingResistance: 4, proteinContent: 4 } },
  { name: 'Trumpet', crop: 'Bobik', qualityClass: 'pastewna', yearRecommended: 2022, breeder: 'HR Danko', traits: { yieldPotential: 4, diseaseResistance: 3, lodgingResistance: 3, proteinContent: 5 } },
  { name: 'Mystic', crop: 'Bobik', qualityClass: 'pastewna', yearRecommended: 2023, breeder: 'HR Strzelce', traits: { yieldPotential: 4, diseaseResistance: 4, lodgingResistance: 3, proteinContent: 4 } },
];

const potato: CoborVariety[] = [
  { name: 'Denar', crop: 'Ziemniak', yearRecommended: 2015, breeder: 'PMHZ Strzekecin', traits: { yieldPotential: 4, diseaseResistance: 3, lodgingResistance: 3 } },
  { name: 'Vineta', crop: 'Ziemniak', yearRecommended: 2016, breeder: 'Norika', traits: { yieldPotential: 4, diseaseResistance: 4, lodgingResistance: 3 } },
  { name: 'Bellarosa', crop: 'Ziemniak', yearRecommended: 2017, breeder: 'Europlant', traits: { yieldPotential: 5, diseaseResistance: 3, lodgingResistance: 3 } },
  { name: 'Gala', crop: 'Ziemniak', yearRecommended: 2018, breeder: 'Norika', traits: { yieldPotential: 4, diseaseResistance: 4, lodgingResistance: 3 } },
  { name: 'Tajfun', crop: 'Ziemniak', yearRecommended: 2019, breeder: 'PMHZ Strzekecin', traits: { yieldPotential: 4, diseaseResistance: 3, lodgingResistance: 3 } },
  { name: 'Lord', crop: 'Ziemniak', yearRecommended: 2020, breeder: 'PMHZ Strzekecin', traits: { yieldPotential: 3, diseaseResistance: 4, lodgingResistance: 3 } },
  { name: 'Catania', crop: 'Ziemniak', yearRecommended: 2022, breeder: 'Europlant', traits: { yieldPotential: 4, diseaseResistance: 3, lodgingResistance: 3 } },
];

const grassMixes: CoborVariety[] = [
  { name: 'Mieszanka traw uzytkowa MT-1', crop: 'Trawa (TUZ)', yearRecommended: 2022, breeder: 'Barenbrug', traits: { yieldPotential: 4, diseaseResistance: 3, lodgingResistance: 4 } },
  { name: 'Mieszanka pastwiskowa MP-1', crop: 'Trawa (TUZ)', yearRecommended: 2021, breeder: 'Barenbrug', traits: { yieldPotential: 3, diseaseResistance: 4, lodgingResistance: 4 } },
  { name: 'Mieszanka lakowa ML-1', crop: 'Trawa (TUZ)', yearRecommended: 2023, breeder: 'DSV', traits: { yieldPotential: 4, diseaseResistance: 4, lodgingResistance: 3 } },
  { name: 'Mieszanka intensywna MI-1', crop: 'Trawa (TUZ)', yearRecommended: 2022, breeder: 'DLF', traits: { yieldPotential: 5, diseaseResistance: 3, lodgingResistance: 3 } },
  { name: 'Mieszanka ekstensywna ME-1', crop: 'Trawa (TUZ)', yearRecommended: 2021, breeder: 'DSV', traits: { yieldPotential: 3, diseaseResistance: 4, lodgingResistance: 4 } },
];

/** All COBORU-registered varieties across all crops */
export const COBOR_VARIETIES: CoborVariety[] = [
  ...wheat,
  ...corn,
  ...rapeseed,
  ...winterBarley,
  ...springBarley,
  ...sugarBeet,
  ...peas,
  ...fabaBeans,
  ...potato,
  ...grassMixes,
];
