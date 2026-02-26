import type { CrmProduct } from '../../domain/entities/CrmProduct';
import type { CrmProductRepository } from '../../domain/ports/driven';

export interface ListProductsQuery {
  // Empty for now - listActive() has no filters
}

export interface ListProductsResult {
  products: ReadonlyArray<CrmProduct>;
}

export class ListProductsHandler {
  constructor(private readonly productRepo: CrmProductRepository) {}

  async execute(_query: ListProductsQuery): Promise<ListProductsResult> {
    const products = await this.productRepo.listActive();

    return { products };
  }
}
