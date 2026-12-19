"use client";

import React, { useEffect, useMemo, useRef } from "react";
import type { Layer, PathOptions } from "leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { GeoJSON, MapContainer, useMap } from "react-leaflet";
import type { DistrictMetricFeature } from "@/components/dashboard/DashboardClient";
import { roundForPresentation } from "@/lib/analytics/rates";
import {
  getChoroplethColor,
  type ChoroplethBin,
} from "@/lib/geo/choropleth";
import type { TamilNaduGeoJson } from "@/lib/geo/types";
import { formatLocalizedNumber } from "@/lib/i18n";
import type { Locale } from "@/types/domain";

const TN_CENTER: [number, number] = [10.85, 78.65];
const TN_BOUNDS: [[number, number], [number, number]] = [
  [8.05, 76.2],
  [13.6, 80.38],
];

function MapController({
  fitTrigger,
}: {
  fitTrigger: number;
}) {
  const map = useMap();
  useEffect(() => {
    map.fitBounds(TN_BOUNDS, { padding: [16, 16] });
  }, [map, fitTrigger]);
  return null;
}

export function LeafletChoroplethMap({
  geojson,
  featuresByCode,
  bins,
  metric,
  selectedDistrictId,
  locale,
  onSelectDistrict,
  fitTrigger,
}: {
  geojson: TamilNaduGeoJson;
  featuresByCode: Map<string, DistrictMetricFeature>;
  bins: readonly ChoroplethBin[];
  metric: "rate" | "cases";
  selectedDistrictId: string | null;
  locale: Locale;
  onSelectDistrict: (districtId: string) => void;
  fitTrigger: number;
}) {
  const geoJsonRef = useRef<L.GeoJSON | null>(null);

  const styleFeature = useMemo(() => {
    return (feature?: GeoJSON.Feature): PathOptions => {
      const code = String(feature?.properties?.districtCode ?? "");
      const metricRec = featuresByCode.get(code);
      const val = metricRec
        ? metric === "cases"
          ? metricRec.registeredCases
          : metricRec.ratePerLakh
        : null;
      const isSelected = metricRec?.districtId === selectedDistrictId;
      const isMissing = val === null || !metricRec?.isComplete;

      return {
        fillColor: getChoroplethColor(isMissing ? null : val, bins),
        fillOpacity: isSelected ? 0.92 : 0.8,
        color: isSelected ? "#D97706" : "#FFFFFF",
        weight: isSelected ? 3 : 1,
        dashArray: isMissing ? "4 3" : undefined,
      };
    };
  }, [featuresByCode, bins, metric, selectedDistrictId]);

  const onEachFeature = (feature: GeoJSON.Feature, layer: Layer) => {
    const code = String(feature.properties?.districtCode ?? "");
    const metricRec = featuresByCode.get(code);
    if (!metricRec) return;

    const name = locale === "ta" ? metricRec.nameTa : metricRec.nameEn;
    const val =
      metric === "cases"
        ? metricRec.registeredCases
        : roundForPresentation(metricRec.ratePerLakh, 2);

    const formatted = formatLocalizedNumber(
      val,
      locale,
      metric === "cases" ? 0 : 2
    );

    layer.bindTooltip(
      `<strong>${name}</strong><br/>${formatted}`,
      { sticky: true }
    );

    layer.on({
      click: () => onSelectDistrict(metricRec.districtId),
    });
  };

  return (
    <MapContainer
      center={TN_CENTER}
      zoom={7}
      minZoom={6}
      maxZoom={11}
      scrollWheelZoom={true}
      className="h-[460px] w-full rounded-[var(--radius-lg)] border border-[var(--border-subtle)] bg-[var(--bg-subtle)]"
      aria-label="Tamil Nadu 38-District Choropleth Map"
    >
      <MapController fitTrigger={fitTrigger} />
      <GeoJSON
        ref={geoJsonRef}
        key={`${metric}-${selectedDistrictId ?? "none"}-${bins.length}`}
        data={geojson as unknown as GeoJSON.GeoJsonObject}
        style={styleFeature}
        onEachFeature={onEachFeature}
      />
    </MapContainer>
  );
}
