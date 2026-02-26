import type { MockFarm } from './types';

export const mockFarm: MockFarm = {
  id: 'farm-001', name: 'Gospodarstwo Kowalski', owner_name: 'Jan Kowalski',
  location: { lat: 52.4064, lng: 16.9252, region: 'Wielkopolska', voivodeship: 'wielkopolskie', powiat: 'poznanski' },
  total_hectares: 180, operating_mode: 'auto-pilot', created_at: '2024-09-15',
  fields: [
    { id: 'f1', farm_id: 'farm-001', name: 'Pole Zachodnie', area_ha: 42, crop: 'Pszenica ozima', crop_variety: 'Artist', previous_crop: 'Rzepak ozimy', planned_crop: 'Rzepak ozimy', soil_type: 'Glina lekka', color: '#D4A76A', boundary: { type: 'Polygon', coordinates: [[[16.9180, 52.4110], [16.9310, 52.4115], [16.9320, 52.4050], [16.9290, 52.4020], [16.9190, 52.4025], [16.9180, 52.4110]]] }, parcels: [
      { number: '124/3', obreb: 'Rabowice', gmina: 'Swarzedz', powiat: 'poznanski', teryt: '3021095', area_ha: 8.5 },
      { number: '124/4', obreb: 'Rabowice', gmina: 'Swarzedz', powiat: 'poznanski', teryt: '3021095', area_ha: 7.2 },
      { number: '124/5', obreb: 'Rabowice', gmina: 'Swarzedz', powiat: 'poznanski', teryt: '3021095', area_ha: 6.1 },
      { number: '125/1', obreb: 'Rabowice', gmina: 'Swarzedz', powiat: 'poznanski', teryt: '3021095', area_ha: 5.8 },
      { number: '87/6', obreb: 'Siekierki Wielkie', gmina: 'Kostrzyn', powiat: 'poznanski', teryt: '3021044', area_ha: 7.9 },
      { number: '87/7', obreb: 'Siekierki Wielkie', gmina: 'Kostrzyn', powiat: 'poznanski', teryt: '3021044', area_ha: 6.5 },
    ] },
    { id: 'f2', farm_id: 'farm-001', name: 'Pole za Lasem', area_ha: 35, crop: 'Rzepak ozimy', crop_variety: 'DK Exstorm', previous_crop: 'Pszenica ozima', planned_crop: 'Pszenica ozima', soil_type: 'Glina srednia', color: '#7BAE7F', boundary: { type: 'Polygon', coordinates: [[[16.9350, 52.4080], [16.9440, 52.4085], [16.9450, 52.4030], [16.9360, 52.4025], [16.9350, 52.4080]]] }, parcels: [
      { number: '124/5', obreb: 'Rabowice', gmina: 'Swarzedz', powiat: 'poznanski', teryt: '3021095', area_ha: 35 },
    ] },
    { id: 'f3', farm_id: 'farm-001', name: 'Pole Dolne', area_ha: 28, crop: 'Kukurydza', crop_variety: 'P9903', previous_crop: 'Pszenica ozima', planned_crop: 'Pszenica ozima', soil_type: 'Piasek gliniasty', color: '#E8B960', boundary: { type: 'Polygon', coordinates: [[[16.9250, 52.3940], [16.9370, 52.3945], [16.9380, 52.3895], [16.9340, 52.3875], [16.9260, 52.3880], [16.9250, 52.3940]]] }, parcels: [
      { number: '87/1', obreb: 'Siekierki Wielkie', gmina: 'Kostrzyn', powiat: 'poznanski', teryt: '3021044', area_ha: 28 },
    ] },
    { id: 'f4', farm_id: 'farm-001', name: 'Pole przy Drodze', area_ha: 38, crop: 'Burak cukrowy', crop_variety: 'Lentana KWS', previous_crop: 'Pszenica ozima', planned_crop: 'Pszenica ozima', soil_type: 'Czarnoziem', color: '#C7956D', boundary: { type: 'Polygon', coordinates: [[[16.9100, 52.3980], [16.9220, 52.3985], [16.9230, 52.3930], [16.9180, 52.3910], [16.9110, 52.3920], [16.9100, 52.3980]]] }, parcels: [
      { number: '87/2', obreb: 'Siekierki Wielkie', gmina: 'Kostrzyn', powiat: 'poznanski', teryt: '3021044', area_ha: 20.5 },
      { number: '87/3', obreb: 'Siekierki Wielkie', gmina: 'Kostrzyn', powiat: 'poznanski', teryt: '3021044', area_ha: 17.5 },
    ] },
    { id: 'f5', farm_id: 'farm-001', name: 'Pole Polnocne', area_ha: 22, crop: 'Jeczmien jary', crop_variety: 'Planet', previous_crop: 'Kukurydza', planned_crop: 'Rzepak ozimy', soil_type: 'Glina lekka', color: '#9DC183', boundary: { type: 'Polygon', coordinates: [[[16.9080, 52.4160], [16.9190, 52.4165], [16.9200, 52.4120], [16.9150, 52.4110], [16.9090, 52.4115], [16.9080, 52.4160]]] }, parcels: [
      { number: '215', obreb: 'Gortatowo', gmina: 'Swarzedz', powiat: 'poznanski', teryt: '3021093', area_ha: 22 },
    ] },
    { id: 'f6', farm_id: 'farm-001', name: 'Laki', area_ha: 15, crop: 'Trawa (TUZ)', crop_variety: 'Mieszanka traw', previous_crop: 'Trawa (TUZ)', planned_crop: 'Trawa (TUZ)', soil_type: 'Torf', color: '#6B9E6B', boundary: { type: 'Polygon', coordinates: [[[16.8980, 52.4070], [16.9070, 52.4075], [16.9080, 52.4035], [16.9040, 52.4020], [16.8990, 52.4025], [16.8980, 52.4070]]] }, parcels: [
      { number: '310/2', obreb: 'Gortatowo', gmina: 'Swarzedz', powiat: 'poznanski', teryt: '3021093', area_ha: 3.2 },
      { number: '310/3', obreb: 'Gortatowo', gmina: 'Swarzedz', powiat: 'poznanski', teryt: '3021093', area_ha: 2.8 },
      { number: '311', obreb: 'Gortatowo', gmina: 'Swarzedz', powiat: 'poznanski', teryt: '3021093', area_ha: 1.5 },
      { number: '312/1', obreb: 'Gortatowo', gmina: 'Swarzedz', powiat: 'poznanski', teryt: '3021093', area_ha: 2.1 },
      { number: '450/2', obreb: 'Rabowice', gmina: 'Swarzedz', powiat: 'poznanski', teryt: '3021095', area_ha: 2.9 },
      { number: '450/3', obreb: 'Rabowice', gmina: 'Swarzedz', powiat: 'poznanski', teryt: '3021095', area_ha: 2.5 },
    ] },
  ],
};

/** Second farm for multi-farm demo */
export const mockFarm2: MockFarm = {
  id: 'farm-002', name: 'Gospodarstwo Nowak', owner_name: 'Anna Nowak',
  location: { lat: 52.2297, lng: 21.0122, region: 'Mazowsze', voivodeship: 'mazowieckie', powiat: 'piaseczynski' },
  total_hectares: 95, operating_mode: 'agronom', created_at: '2025-01-10',
  fields: [
    { id: 'f7', farm_id: 'farm-002', name: 'Pole Centralne', area_ha: 35, crop: 'Pszenica ozima', crop_variety: 'Hondia', previous_crop: 'Groch', planned_crop: 'Rzepak ozimy', soil_type: 'Glina srednia', color: '#B8860B', boundary: { type: 'Polygon', coordinates: [[[21.0020, 52.2330], [21.0150, 52.2335], [21.0160, 52.2280], [21.0120, 52.2260], [21.0030, 52.2270], [21.0020, 52.2330]]] }, parcels: [
      { number: '45/7', obreb: 'Julianow', gmina: 'Piaseczno', powiat: 'piaseczynski', teryt: '1418054', area_ha: 35 },
    ] },
    { id: 'f8', farm_id: 'farm-002', name: 'Pole Poludniowe', area_ha: 28, crop: 'Rzepak ozimy', crop_variety: 'Ambassador', previous_crop: 'Pszenica ozima', planned_crop: 'Jeczmien jary', soil_type: 'Less', color: '#8FBC8F', boundary: { type: 'Polygon', coordinates: [[[21.0060, 52.2240], [21.0170, 52.2245], [21.0180, 52.2195], [21.0140, 52.2180], [21.0070, 52.2185], [21.0060, 52.2240]]] }, parcels: [
      { number: '45/9', obreb: 'Julianow', gmina: 'Piaseczno', powiat: 'piaseczynski', teryt: '1418054', area_ha: 15.2 },
      { number: '46/1', obreb: 'Julianow', gmina: 'Piaseczno', powiat: 'piaseczynski', teryt: '1418054', area_ha: 12.8 },
    ] },
    { id: 'f9', farm_id: 'farm-002', name: 'Pole przy Rzece', area_ha: 32, crop: 'Kukurydza', crop_variety: 'Ronaldinio', previous_crop: 'Jeczmien jary', planned_crop: 'Pszenica ozima', soil_type: 'Czarnoziem', color: '#DAA520', boundary: { type: 'Polygon', coordinates: [[[21.0200, 52.2310], [21.0320, 52.2315], [21.0330, 52.2260], [21.0280, 52.2245], [21.0210, 52.2255], [21.0200, 52.2310]]] }, parcels: [
      { number: '112', obreb: 'Czaplinek', gmina: 'Gora Kalwaria', powiat: 'piaseczynski', teryt: '1418023', area_ha: 32 },
    ] },
  ],
};

/** All farms the user has access to */
export const mockFarms: MockFarm[] = [mockFarm, mockFarm2];
