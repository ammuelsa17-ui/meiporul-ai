export interface GeoDistrictProperties {
  districtId: string;
  districtCode: string;
  nameEn: string;
  nameTa: string;
  sourceName: string;
  boundaryVersion: string;
}

export interface GeoPolygonFeature {
  type: "Feature";
  properties: GeoDistrictProperties;
  geometry: {
    type: "Polygon" | "MultiPolygon";
    coordinates: unknown;
  };
}

export interface TamilNaduGeoJson {
  type: "FeatureCollection";
  features: GeoPolygonFeature[];
}

export interface GeoManifest {
  boundaryVersion: string;
  sourceRepository: string;
  sourceFile: string;
  sourceCommit: string;
  license: string;
  attribution: string;
  referenceYear: number;
  statisticalYears: string;
  crs: string;
  featureCount: number;
  sha256Checksum: string;
  transformationSteps: string[];
}
