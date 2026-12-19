"use client";

import React, { useMemo, useState } from "react";
import { ArrowLeftRight, RotateCcw } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { EvidenceCard, WarningPanel } from "@/components/ui/DataDisplay";
import { CURATED_SCENARIOS } from "@/data/test-fixtures";
import { roundForPresentation } from "@/lib/analytics/rates";
import { compareDistricts } from "@/lib/comparison/compare-districts";
import { explainDistrictComparison } from "@/lib/explanations/deterministic-explainer";
import { formatLocalizedNumber, type Dictionary } from "@/lib/i18n";
import type { Locale } from "@/types/domain";

export function InteractiveReversalDemo({
  locale,
  dict,
}: {
  locale: Locale;
  dict: Dictionary;
}) {
  const fixture = CURATED_SCENARIOS.scenarioA_rankingReversal;

  const [casesA, setCasesA] = useState<number>(fixture.districtA.registeredCases);
  const [popA, setPopA] = useState<number>(fixture.districtA.population);
  const [casesB, setCasesB] = useState<number>(fixture.districtB.registeredCases);
  const [popB, setPopB] = useState<number>(fixture.districtB.population);

  const { comparison, explanation } = useMemo(() => {
    const cmp = compareDistricts({
      districtA: {
        districtId: "10000000-0000-4000-8000-000000000001",
        districtCode: "FICTIONAL-A",
        nameEn: dict.landing.demoDistrictA,
        nameTa: dict.landing.demoDistrictA,
        boundaryVersion: "fictional-demo-v1",
        datasetVersion: "curated-fixture-v1",
        year: 2024,
        categoryId: "ALL",
        registeredCases: casesA,
        population: popA,
        sourceRecordIds: ["fixture-a"],
        isCompleteCoverage: true,
      },
      districtB: {
        districtId: "10000000-0000-4000-8000-000000000002",
        districtCode: "FICTIONAL-B",
        nameEn: dict.landing.demoDistrictB,
        nameTa: dict.landing.demoDistrictB,
        boundaryVersion: "fictional-demo-v1",
        datasetVersion: "curated-fixture-v1",
        year: 2024,
        categoryId: "ALL",
        registeredCases: casesB,
        population: popB,
        sourceRecordIds: ["fixture-b"],
        isCompleteCoverage: true,
      },
    });
    const exp = explainDistrictComparison(locale, cmp);
    return { comparison: cmp, explanation: exp };
  }, [casesA, popA, casesB, popB, locale, dict.landing.demoDistrictA, dict.landing.demoDistrictB]);

  const handleReset = () => {
    setCasesA(fixture.districtA.registeredCases);
    setPopA(fixture.districtA.population);
    setCasesB(fixture.districtB.registeredCases);
    setPopB(fixture.districtB.population);
  };

  const rateA = roundForPresentation(comparison.districtA.ratePerLakh, 2);
  const rateB = roundForPresentation(comparison.districtB.ratePerLakh, 2);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex items-center gap-2">
          <ArrowLeftRight
            className="h-5 w-5 text-[var(--action-primary)]"
            aria-hidden="true"
          />
          <Badge variant={comparison.reversal.reversalDetected ? "amber" : "teal"}>
            {comparison.reversal.reversalDetected
              ? dict.landing.demoReversalDetected
              : dict.landing.demoNoReversal}
          </Badge>
        </div>
        <Button variant="outline" size="sm" onClick={handleReset}>
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{dict.landing.demoResetFixture}</span>
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>{dict.landing.demoDistrictA}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <div className="flex justify-between text-xs font-medium">
                <label htmlFor="demo-cases-a">{dict.landing.demoCasesLabel}</label>
                <span className="tabular-nums font-semibold">
                  {formatLocalizedNumber(casesA, locale, 0)}
                </span>
              </div>
              <input
                id="demo-cases-a"
                type="range"
                min={1000}
                max={25000}
                step={500}
                value={casesA}
                onChange={(e) => setCasesA(Number(e.target.value))}
                className="mt-2 w-full accent-[var(--action-primary)]"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs font-medium">
                <label htmlFor="demo-pop-a">{dict.landing.demoPopulationLabel}</label>
                <span className="tabular-nums font-semibold">
                  {formatLocalizedNumber(popA, locale, 0)}
                </span>
              </div>
              <input
                id="demo-pop-a"
                type="range"
                min={500000}
                max={6000000}
                step={250000}
                value={popA}
                onChange={(e) => setPopA(Number(e.target.value))}
                className="mt-2 w-full accent-[var(--action-primary)]"
              />
            </div>

            <div className="rounded-[var(--radius-md)] bg-[var(--bg-subtle)] p-3">
              <div className="text-xs text-[var(--text-muted)]">
                {dict.landing.demoRateLabel}
              </div>
              <div className="tabular-nums text-2xl font-bold text-[var(--text-primary)]">
                {formatLocalizedNumber(rateA, locale, 2)}{" "}
                <span className="text-xs font-normal text-[var(--text-muted)]">
                  {dict.landing.perLakhUnit}
                </span>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>{dict.landing.demoDistrictB}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <div className="flex justify-between text-xs font-medium">
                <label htmlFor="demo-cases-b">{dict.landing.demoCasesLabel}</label>
                <span className="tabular-nums font-semibold">
                  {formatLocalizedNumber(casesB, locale, 0)}
                </span>
              </div>
              <input
                id="demo-cases-b"
                type="range"
                min={1000}
                max={25000}
                step={500}
                value={casesB}
                onChange={(e) => setCasesB(Number(e.target.value))}
                className="mt-2 w-full accent-[var(--action-primary)]"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs font-medium">
                <label htmlFor="demo-pop-b">{dict.landing.demoPopulationLabel}</label>
                <span className="tabular-nums font-semibold">
                  {formatLocalizedNumber(popB, locale, 0)}
                </span>
              </div>
              <input
                id="demo-pop-b"
                type="range"
                min={500000}
                max={6000000}
                step={250000}
                value={popB}
                onChange={(e) => setPopB(Number(e.target.value))}
                className="mt-2 w-full accent-[var(--action-primary)]"
              />
            </div>

            <div className="rounded-[var(--radius-md)] bg-[var(--bg-subtle)] p-3">
              <div className="text-xs text-[var(--text-muted)]">
                {dict.landing.demoRateLabel}
              </div>
              <div className="tabular-nums text-2xl font-bold text-[var(--text-primary)]">
                {formatLocalizedNumber(rateB, locale, 2)}{" "}
                <span className="text-xs font-normal text-[var(--text-muted)]">
                  {dict.landing.perLakhUnit}
                </span>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <WarningPanel
        severity={comparison.reversal.reversalDetected ? "warning" : "info"}
        title={
          comparison.reversal.reversalDetected
            ? dict.landing.demoReversalDetected
            : dict.landing.demoNoReversal
        }
        message={`${explanation.summary} ${explanation.disclaimer}`}
      />

      {comparison.evidence[0] && <EvidenceCard evidence={comparison.evidence[0]} />}
    </div>
  );
}
