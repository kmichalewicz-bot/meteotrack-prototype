import {
  createRefuelingId,
  createTimestamp,
} from '@meteotrack/shared-kernel';
import type {
  FarmId,
  StorageLocationId,
} from '@meteotrack/shared-kernel';
import { Refueling } from '../../domain/entities/Refueling';
import type { MeterUnit } from '../../domain/entities/Refueling';
import type { RefuelingRepository } from '../../domain/ports/driven/RefuelingRepository';
import type { StorageLocationRepository } from '../../domain/ports/driven/StorageLocationRepository';
import {
  StorageLocationNotFoundError,
  InvalidQuantityError,
} from '../../domain/errors';

export interface LogRefuelingCommand {
  farmId: FarmId;
  tankId: StorageLocationId;
  equipmentId: string;
  equipmentName: string;
  quantity: number;
  createdBy: string;
  meterReading?: number | null;
  meterUnit?: MeterUnit | null;
  costPerLiter?: number | null;
}

export interface LogRefuelingResult {
  refuelingId: string;
}

export class LogRefuelingHandler {
  constructor(
    private readonly refuelingRepo: RefuelingRepository,
    private readonly storageLocationRepo: StorageLocationRepository,
  ) {}

  async execute(cmd: LogRefuelingCommand): Promise<LogRefuelingResult> {
    if (cmd.quantity <= 0) {
      throw new InvalidQuantityError('Refueling quantity must be greater than 0');
    }

    // Validate tank exists
    const tank = await this.storageLocationRepo.findById(cmd.tankId);
    if (!tank) {
      throw new StorageLocationNotFoundError(cmd.tankId as string);
    }

    // Update tank level if tracked
    if (tank.currentLevel !== null) {
      const newLevel = tank.currentLevel - cmd.quantity;
      tank.updateLevel(
        Math.max(0, newLevel),
        new Date().toISOString().split('T')[0],
      );
      await this.storageLocationRepo.save(tank);
    }

    const now = createTimestamp();
    const totalCost = cmd.costPerLiter
      ? Math.round(cmd.quantity * cmd.costPerLiter * 100) / 100
      : null;

    const refueling = Refueling.create({
      id: createRefuelingId(crypto.randomUUID()),
      tankId: cmd.tankId,
      equipmentId: cmd.equipmentId,
      equipmentName: cmd.equipmentName,
      farmId: cmd.farmId,
      quantity: cmd.quantity,
      createdAt: now,
      createdBy: cmd.createdBy,
      meterReading: cmd.meterReading,
      meterUnit: cmd.meterUnit,
      costPerLiter: cmd.costPerLiter,
      totalCost,
    });

    await this.refuelingRepo.save(refueling);

    return { refuelingId: refueling.id as string };
  }
}
