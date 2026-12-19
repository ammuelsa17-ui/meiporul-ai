# GIS Architecture — MEIPORUL AI

## 1. Self-Contained Choropleth Architecture

- **Library:** Leaflet + React Leaflet (`next/dynamic` with `ssr: false` in `ExplorerClient.tsx`).
- **Boundary Asset:** Self-contained `public/geo/tamil-nadu-districts.geojson` (`38` Polygon/MultiPolygon features, `EPSG:4326`) with **zero external basemap tile servers** and **zero geolocation tracking**.
- **Color Classification:** Equal-interval 5-bin sequential Teal-Slate-Navy scale (`#E0F2FE`, `#7DD3FC`, `#087F8C`, `#0E4D64`, `#0B192C`). Missing data (`null`) renders in `#CBD5E1` with a dashed border (`4 3`), never confused with `0`.
- **Accessible Alternative:** Full searchable 38-district table tab (`DataTable`) synchronized with the same District Information Panel.
