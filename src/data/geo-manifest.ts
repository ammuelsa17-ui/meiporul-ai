export interface GeographicMetadataManifest {
  boundaryVersion: string;
  districtCount: number;
  status: "schematic_pending_licensed_geojson" | "licensed_geojson_verified";
  intendedSource: string;
  license: string;
  attribution: string;
  referenceYear: number;
  notes: string;
}

export const GEOGRAPHIC_METADATA_MANIFEST: GeographicMetadataManifest = {
  boundaryVersion: "tn-38-schema-v1",
  districtCount: 38,
  status: "schematic_pending_licensed_geojson",
  intendedSource:
    "OpenStreetMap / DataMeet India District Boundaries (38-district Tamil Nadu administrative boundaries)",
  license: "ODbL-1.0 / CC-BY-4.0 (subject to verification before Phase 5 GIS bundling)",
  attribution:
    "Pending verification of licensed GeoJSON polygons; no administrative polygons are fabricated in Phase 2.",
  referenceYear: 2024,
  notes:
    "GIS integration is scheduled for Phase 5. If verified licensed boundaries are unavailable at Phase 5, a clearly labeled schematic fallback will be used.",
};
