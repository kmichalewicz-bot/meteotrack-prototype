import { onCall } from 'firebase-functions/v2/https';
import { getFirestore, FieldValue } from 'firebase-admin/firestore';

export const seedInventoryData = onCall(
  { region: 'europe-west1' },
  async (request) => {
    const farmId = request.data?.farm_id ?? 'farm-001';
    const accountId = request.data?.account_id ?? 'acc-001';
    const db = getFirestore();
    const batch = db.batch();
    const basePath = `accounts/${accountId}/farms/${farmId}`;

    // Storage Locations
    const locations = [
      { id: 'loc-1', farmId, name: 'Magazyn glowny', locationType: 'BUILDING', status: 'active', createdAt: FieldValue.serverTimestamp(), updatedAt: FieldValue.serverTimestamp() },
      { id: 'loc-2', farmId, name: 'Silos nawozowy', locationType: 'SILO', capacityValue: 50, capacityUnit: 't', status: 'active', createdAt: FieldValue.serverTimestamp(), updatedAt: FieldValue.serverTimestamp() },
      { id: 'loc-3', farmId, name: 'Zbiornik ON glowny', locationType: 'TANK', fuelType: 'DIESEL', capacityLiters: 5000, currentLevel: 3600, lowLevelThreshold: 1250, costPerLiter: 6.12, lastReadingDate: '2026-02-07', status: 'active', createdAt: FieldValue.serverTimestamp(), updatedAt: FieldValue.serverTimestamp() },
      { id: 'loc-4', farmId, name: 'Zbiornik ON polowy', locationType: 'TANK', fuelType: 'DIESEL', capacityLiters: 1000, currentLevel: 340, lowLevelThreshold: 350, costPerLiter: 6.12, lastReadingDate: '2026-02-07', status: 'active', createdAt: FieldValue.serverTimestamp(), updatedAt: FieldValue.serverTimestamp() },
      { id: 'loc-5', farmId, name: 'Zbiornik AdBlue', locationType: 'TANK', fuelType: 'ADBLUE', capacityLiters: 1000, currentLevel: 890, lowLevelThreshold: 200, costPerLiter: 3.50, lastReadingDate: '2026-02-06', status: 'active', createdAt: FieldValue.serverTimestamp(), updatedAt: FieldValue.serverTimestamp() },
      { id: 'loc-6', farmId, name: 'Pryzma wapna', locationType: 'FIELD', status: 'active', createdAt: FieldValue.serverTimestamp(), updatedAt: FieldValue.serverTimestamp() },
    ];

    for (const loc of locations) {
      const { id, ...data } = loc;
      batch.set(db.doc(`${basePath}/storage_locations/${id}`), data);
    }

    // Inventory Items
    const items = [
      { id: 'inv-1', farmId, productId: 'p-1', productName: 'POLIFOSKA 6 (NPK 6-20-30)', category: 'FERTILIZER', currentQuantity: 12.5, unit: 't', minimumThreshold: 5, avgCostPerUnit: 2400, totalValue: 30000, storageLocationId: 'loc-2' },
      { id: 'inv-2', farmId, productId: 'p-2', productName: 'Mocznik 46% N', category: 'FERTILIZER', currentQuantity: 8.0, unit: 't', minimumThreshold: 3, avgCostPerUnit: 2800, totalValue: 22400, storageLocationId: 'loc-2' },
      { id: 'inv-3', farmId, productId: 'p-3', productName: 'Saletra amonowa 34%', category: 'FERTILIZER', currentQuantity: 5.2, unit: 't', minimumThreshold: 4, avgCostPerUnit: 2200, totalValue: 11440, storageLocationId: 'loc-2' },
      { id: 'inv-4', farmId, productId: 'p-4', productName: 'Wapno magnezowe CaO+MgO', category: 'FERTILIZER', currentQuantity: 22, unit: 't', minimumThreshold: 10, avgCostPerUnit: 350, totalValue: 7700, storageLocationId: 'loc-6' },
      { id: 'inv-5', farmId, productId: 'p-5', productName: 'Artea 330 EC', category: 'PPP', currentQuantity: 15, unit: 'l', minimumThreshold: 5, avgCostPerUnit: 185, totalValue: 2775, storageLocationId: 'loc-1', batchNumber: 'LOT-2026-A1', expiryDate: '2027-06-30' },
      { id: 'inv-6', farmId, productId: 'p-6', productName: 'Roundup 360 PLUS', category: 'PPP', currentQuantity: 20, unit: 'l', minimumThreshold: 25, avgCostPerUnit: 42, totalValue: 840, storageLocationId: 'loc-1', expiryDate: '2026-12-31' },
      { id: 'inv-7', farmId, productId: 'p-7', productName: 'Karate Zeon 050 CS', category: 'PPP', currentQuantity: 8, unit: 'l', minimumThreshold: 3, avgCostPerUnit: 210, totalValue: 1680, storageLocationId: 'loc-1', batchNumber: 'LOT-2025-K3', expiryDate: '2027-03-15' },
      { id: 'inv-8', farmId, productId: 'p-8', productName: 'Amistar Xtra 280 SC', category: 'PPP', currentQuantity: 10, unit: 'l', minimumThreshold: 4, avgCostPerUnit: 220, totalValue: 2200, storageLocationId: 'loc-1', expiryDate: '2027-09-30' },
      { id: 'inv-9', farmId, productId: 'p-9', productName: 'Legato Pro 425 SC', category: 'PPP', currentQuantity: 12, unit: 'l', minimumThreshold: 5, avgCostPerUnit: 310, totalValue: 3720, storageLocationId: 'loc-1', batchNumber: 'LOT-2026-L2', expiryDate: '2028-01-15' },
      { id: 'inv-10', farmId, productId: 'p-10', productName: 'Moddus 250 EC', category: 'PPP', currentQuantity: 6, unit: 'l', minimumThreshold: 3, avgCostPerUnit: 195, totalValue: 1170, storageLocationId: 'loc-1', expiryDate: '2027-04-30' },
      { id: 'inv-11', farmId, productId: 'p-11', productName: 'Adiuwant Olbras 88 EC', category: 'PPP', currentQuantity: 25, unit: 'l', minimumThreshold: 10, avgCostPerUnit: 22, totalValue: 550, storageLocationId: 'loc-1' },
      { id: 'inv-12', farmId, productId: 'p-12', productName: 'Pszenica ozima Artist C1', category: 'SEED', currentQuantity: 3.5, unit: 't', minimumThreshold: 2, avgCostPerUnit: 2100, totalValue: 7350, storageLocationId: 'loc-1', batchNumber: 'PL-2025-ART', expiryDate: '2026-10-31' },
      { id: 'inv-13', farmId, productId: 'p-13', productName: 'Rzepak ozimy DK Exstorm F1', category: 'SEED', currentQuantity: 8, unit: 'szt', minimumThreshold: 3, avgCostPerUnit: 950, totalValue: 7600, storageLocationId: 'loc-1', batchNumber: 'DE-2025-EX1', expiryDate: '2026-09-15' },
      { id: 'inv-14', farmId, productId: 'p-14', productName: 'Gorczyca biala (miedzyplon)', category: 'SEED', currentQuantity: 200, unit: 'kg', minimumThreshold: 100, avgCostPerUnit: 8.5, totalValue: 1700, storageLocationId: 'loc-1', expiryDate: '2027-03-31' },
      { id: 'inv-15', farmId, productId: 'p-15', productName: 'Kukurydza P9903 FAO 290', category: 'SEED', currentQuantity: 5, unit: 'szt', minimumThreshold: 2, avgCostPerUnit: 1150, totalValue: 5750, storageLocationId: 'loc-1', batchNumber: 'FR-2025-P99', expiryDate: '2026-06-30' },
      { id: 'inv-16', farmId, productId: 'p-16', productName: 'Sznurek do pras Balotex', category: 'OTHER', currentQuantity: 12, unit: 'szt', minimumThreshold: 4, avgCostPerUnit: 180, totalValue: 2160, storageLocationId: 'loc-1' },
    ];

    for (const item of items) {
      const { id, ...data } = item;
      batch.set(db.doc(`${basePath}/inventory_items/${id}`), {
        ...data,
        status: 'active',
        createdAt: FieldValue.serverTimestamp(),
        updatedAt: FieldValue.serverTimestamp(),
      });
    }

    // Stock Movements
    const movements = [
      { id: 'mv-1', farmId, inventoryItemId: 'inv-1', productName: 'POLIFOSKA 6 (NPK 6-20-30)', category: 'FERTILIZER', type: 'PURCHASE', direction: 'IN', quantity: 20, unit: 't', unitCost: 2400, totalCost: 48000, sourceType: 'KSEF', supplierName: 'Agrochem S.A.', invoiceNumber: 'FV/2026/02/001', createdBy: 'Jan Kowalski', createdAt: new Date('2026-02-05T10:30:00Z') },
      { id: 'mv-2', farmId, inventoryItemId: 'inv-5', productName: 'Artea 330 EC', category: 'PPP', type: 'USAGE', direction: 'OUT', quantity: 3, unit: 'l', unitCost: 185, totalCost: 555, sourceType: 'ACTIVITY', fieldName: 'Pole Zachodnie', createdBy: 'Piotr Kowalski', createdAt: new Date('2026-02-04T14:15:00Z'), notes: 'Zabieg T1 fungicydowy pszenica' },
      { id: 'mv-3', farmId, inventoryItemId: 'tank-1', productName: 'Diesel (ON)', category: 'FUEL', type: 'USAGE', direction: 'OUT', quantity: 120, unit: 'l', unitCost: 6.12, totalCost: 734.40, sourceType: 'MANUAL', equipmentName: 'JD 6130R', createdBy: 'Piotr Kowalski', createdAt: new Date('2026-02-04T08:00:00Z'), notes: 'Tankowanie przed orka' },
      { id: 'mv-4', farmId, inventoryItemId: 'tank-2', productName: 'Diesel (ON)', category: 'FUEL', type: 'USAGE', direction: 'OUT', quantity: 65, unit: 'l', unitCost: 6.12, totalCost: 397.80, sourceType: 'MANUAL', equipmentName: 'Fendt 724 Vario', createdBy: 'Jan Kowalski', createdAt: new Date('2026-02-03T16:30:00Z') },
      { id: 'mv-5', farmId, inventoryItemId: 'inv-2', productName: 'Mocznik 46% N', category: 'FERTILIZER', type: 'PURCHASE', direction: 'IN', quantity: 5, unit: 't', unitCost: 2800, totalCost: 14000, sourceType: 'OCR', supplierName: 'Chemirol Sp. z o.o.', invoiceNumber: 'FV/1234/2026', createdBy: 'Jan Kowalski', createdAt: new Date('2026-02-03T09:45:00Z') },
      { id: 'mv-6', farmId, inventoryItemId: 'inv-3', productName: 'Saletra amonowa 34%', category: 'FERTILIZER', type: 'USAGE', direction: 'OUT', quantity: 2.8, unit: 't', sourceType: 'ACTIVITY', fieldName: 'Pole za Lasem', createdBy: 'Piotr Kowalski', createdAt: new Date('2026-02-01T11:00:00Z'), notes: 'Pierwsza dawka azotu rzepak' },
      { id: 'mv-7', farmId, inventoryItemId: 'inv-12', productName: 'Pszenica ozima Artist C1', category: 'SEED', type: 'PURCHASE', direction: 'IN', quantity: 3.5, unit: 't', unitCost: 2100, totalCost: 7350, sourceType: 'MANUAL', supplierName: 'Nasiona HR Strzelce', createdBy: 'Jan Kowalski', createdAt: new Date('2026-01-28T13:20:00Z') },
      { id: 'mv-8', farmId, inventoryItemId: 'tank-1', productName: 'Diesel (ON)', category: 'FUEL', type: 'PURCHASE', direction: 'IN', quantity: 3000, unit: 'l', unitCost: 6.12, totalCost: 18360, sourceType: 'KSEF', supplierName: 'Orlen S.A.', invoiceNumber: 'FV/ON/2026/0045', createdBy: 'Jan Kowalski', createdAt: new Date('2026-01-25T07:30:00Z') },
    ];

    for (const mv of movements) {
      const { id, ...data } = mv;
      batch.set(db.doc(`${basePath}/stock_movements/${id}`), data);
    }

    // Refuelings
    const refuelings = [
      { id: 'ref-1', farmId, tankId: 'loc-3', equipmentId: 'eq-1', equipmentName: 'JD 6130R', quantity: 120, costPerLiter: 6.12, totalCost: 734.40, meterReading: 4521, meterUnit: 'mth', createdBy: 'Piotr Kowalski', createdAt: new Date('2026-02-04T08:00:00Z') },
      { id: 'ref-2', farmId, tankId: 'loc-3', equipmentId: 'eq-2', equipmentName: 'Fendt 724 Vario', quantity: 180, costPerLiter: 6.12, totalCost: 1101.60, meterReading: 3200, meterUnit: 'mth', createdBy: 'Jan Kowalski', createdAt: new Date('2026-02-03T16:30:00Z') },
      { id: 'ref-3', farmId, tankId: 'loc-4', equipmentId: 'eq-3', equipmentName: 'Samochod sluzbowy', quantity: 65, costPerLiter: 6.12, totalCost: 397.80, meterReading: 145230, meterUnit: 'km', createdBy: 'Jan Kowalski', createdAt: new Date('2026-02-03T12:00:00Z') },
      { id: 'ref-4', farmId, tankId: 'loc-3', equipmentId: 'eq-1', equipmentName: 'JD 6130R', quantity: 95, costPerLiter: 6.12, totalCost: 581.40, meterReading: 4498, meterUnit: 'mth', createdBy: 'Piotr Kowalski', createdAt: new Date('2026-02-01T09:15:00Z') },
      { id: 'ref-5', farmId, tankId: 'loc-5', equipmentId: 'eq-2', equipmentName: 'Fendt 724 Vario', quantity: 30, costPerLiter: 3.50, totalCost: 105.00, meterReading: 3185, meterUnit: 'mth', createdBy: 'Jan Kowalski', createdAt: new Date('2026-01-31T14:00:00Z') },
    ];

    for (const ref of refuelings) {
      const { id, ...data } = ref;
      batch.set(db.doc(`${basePath}/refuelings/${id}`), data);
    }

    await batch.commit();

    return {
      seeded: true,
      counts: {
        items: items.length,
        movements: movements.length,
        locations: locations.length,
        refuelings: refuelings.length,
      },
    };
  },
);
