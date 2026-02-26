import type { DependencyContainer } from 'tsyringe';
import { TOKENS } from './tokens';

import { CreateProductHandler } from '../application/commands/CreateProductHandler';
import { UpdateProductHandler } from '../application/commands/UpdateProductHandler';
import { ListProductsHandler } from '../application/queries/ListProductsHandler';

import type { CrmProductRepository } from '../domain/ports/driven';

export class ProductHandlersFactory {
  constructor(private readonly container: DependencyContainer) {}

  createProductHandler(): CreateProductHandler {
    return new CreateProductHandler(
      this.container.resolve<CrmProductRepository>(TOKENS.ProductRepository),
    );
  }

  updateProductHandler(): UpdateProductHandler {
    return new UpdateProductHandler(
      this.container.resolve<CrmProductRepository>(TOKENS.ProductRepository),
    );
  }

  listProductsHandler(): ListProductsHandler {
    return new ListProductsHandler(
      this.container.resolve<CrmProductRepository>(TOKENS.ProductRepository),
    );
  }
}
