export interface Timestamp {
  readonly seconds: number;
  readonly nanoseconds: number;
}

export function createTimestamp(date?: Date): Timestamp {
  const d = date ?? new Date();
  return {
    seconds: Math.floor(d.getTime() / 1000),
    nanoseconds: (d.getTime() % 1000) * 1_000_000,
  };
}

export function timestampToDate(ts: Timestamp): Date {
  return new Date(ts.seconds * 1000 + ts.nanoseconds / 1_000_000);
}
