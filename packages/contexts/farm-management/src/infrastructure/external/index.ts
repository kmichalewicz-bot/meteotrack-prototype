export {
  parseGmlFile,
  parseGmlFilename,
  detectGmlType,
} from './GmlParser';

export type {
  GmlImportResult,
  GmlDzialkaReferencyjna,
  GmlUprawa,
  GmlEkoschemat,
  GmlFilenameMeta,
  GmlType,
} from './GmlParser';

export {
  toWgs84,
  toEpsg2180,
  coordsToWgs84Polygon,
  centroidFromPolygon,
  areaHectaresFromEpsg2180,
} from './coordinateConverter';
