import { getAvailableCrops } from '../../domain/reference-data/crop-nutrient-uptake';

export class GetAvailableCropsHandler {
  execute(): Array<{ id: string; name: string; isLeafy: boolean }> {
    return [...getAvailableCrops()];
  }
}
