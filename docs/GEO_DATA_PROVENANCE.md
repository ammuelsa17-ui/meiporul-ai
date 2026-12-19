# Geographic Data Provenance — MEIPORUL AI

Manifest: [manifest.json](file:///Volumes/Disk%20D/menporul%20ai/public/geo/manifest.json)

- **Source Repository:** `https://github.com/datta07/INDIAN-SHAPEFILES`
- **Source File:** `STATES/TAMIL NADU/TAMIL NADU_DISTRICTS.geojson`
- **License:** **MIT License**
- **Reference Year:** 2020 (38-district Tamil Nadu administrative roster; statistical demo years are `2021`–`2025`)
- **Explicit Alias Mapping (`src/lib/geo/district-mapping.ts`):**
  - `Kanchipuram` → `Kancheepuram` (`TN-INT-10`)
  - `The Nilgiris` → `Nilgiris` (`TN-INT-18`)
  - `Sivaganga` → `Sivagangai` (`TN-INT-24`)
  - `Tuticorin` → `Thoothukkudi` (`TN-INT-30`)
  - `Villupuram` → `Viluppuram` (`TN-INT-37`)
- **Transformation & Optimization:** Douglas-Peucker ring simplification (`0.0012` deg tolerance, preserving closed >=4-point rings) + 4-decimal coordinate rounding reduced `tamil-nadu-districts.geojson` from `3,952.1 KB` to `436.2 KB` (~89% reduction) while preserving all 38 district features and bounding box `[76.233, 8.0777, 80.3465, 13.5646]`.
- **Licensing Note:** Repository `datta07/INDIAN-SHAPEFILES` carries an MIT license; upstream administrative boundaries reflect community-compiled Census 2011 / DataMeet layers.
- **Validation:** Verified via `npm run geo:validate` (38 features, 38 unique `TN-INT-*` codes, SHA-256 checksum verified).
