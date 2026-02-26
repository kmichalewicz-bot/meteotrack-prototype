import type { GeoPoint, GeoPolygon } from '@meteotrack/shared-kernel';

export interface UldkParcel {
  readonly fullNumber: string;
  readonly terytGminy: string;
  readonly obreb: string;
  readonly nrDzialki: string;
  readonly boundary: GeoPolygon | null;
  readonly areaHectares: number | null;
  readonly voivodeshipName: string;
  readonly countyName: string;
  readonly municipalityName: string;
  readonly obrebName: string;
}

export interface UldkVoivodeship {
  readonly teryt: string;
  readonly name: string;
}

export interface UldkCounty {
  readonly teryt: string;
  readonly name: string;
}

export interface UldkMunicipality {
  readonly teryt: string;
  readonly name: string;
}

export interface UldkObreb {
  readonly teryt: string;
  readonly name: string;
}

export interface UldkDataProvider {
  listVoivodeships(): Promise<UldkVoivodeship[]>;
  listCounties(voivodeshipTeryt: string): Promise<UldkCounty[]>;
  listMunicipalities(countyTeryt: string): Promise<UldkMunicipality[]>;
  listObreby(municipalityTeryt: string): Promise<UldkObreb[]>;

  getParcelByNumber(fullNumber: string): Promise<UldkParcel | null>;
  getParcelAtLocation(point: GeoPoint): Promise<UldkParcel | null>;
  searchParcels(obrebTeryt: string, nrDzialki?: string): Promise<UldkParcel[]>;
}
