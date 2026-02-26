export interface Repository<T, IdType> {
  findById(id: IdType): Promise<T | null>;
  save(entity: T): Promise<void>;
  delete(id: IdType): Promise<void>;
}
