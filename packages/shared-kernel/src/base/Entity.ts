export abstract class Entity<IdType> {
  constructor(protected readonly _id: IdType) {}

  get id(): IdType {
    return this._id;
  }

  equals(other: Entity<IdType>): boolean {
    return this._id === other._id;
  }
}
