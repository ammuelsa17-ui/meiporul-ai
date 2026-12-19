"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowLeftRight, Bookmark, Scale, Sparkles } from "lucide-react";
import { EvidenceInspector } from "@/components/evidence/EvidenceInspector";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/Card";
import { WarningPanel } from "@/components/ui/DataDisplay";
import { ErrorState, SkeletonLoader } from "@/components/ui/States";
import { roundForPresentation } from "@/lib/analytics/rates";
import { CURATED_CLAIM_FIXTURES } from "@/lib/claims/claim-fixtures";
import type {
  ClaimEvaluationInput,
  ClaimMetric,
  ClaimOperator,
  ClaimScope,
  ClaimValidationResult,
  ClaimVerdict,
} from "@/lib/claims/types";
import type { DeterministicExplanation } from "@/lib/explanations/deterministic-explainer";
import { formatLocalizedNumber, type Dictionary } from "@/lib/i18n";
import type { CrimeCategory, District, Locale } from "@/types/domain";

function verdictBadgeVariant(verdict: ClaimVerdict): "teal" | "amber" | "info" | "outline" {
  switch (verdict) {
    case "SUPPORTED":
      return "teal";
    case "MISLEADING":
    case "CONTRADICTED":
      return "amber";
    case "INSUFFICIENT_EVIDENCE":
      return "info";
    case "NOT_VERIFIABLE":
      return "outline";
  }
}

export function ValidateClient({
  locale,
  dict,
  districts,
  categories,
  initialResult,
  initialExplanation,
}: {
  locale: Locale;
  dict: Dictionary;
  districts: District[];
  categories: CrimeCategory[];
  initialResult: ClaimValidationResult;
  initialExplanation: DeterministicExplanation;
}) {
  const searchParams = useSearchParams();

  const [subjectDistrictId, setSubjectDistrictId] = useState(
    () => searchParams.get("subject") || initialResult.input.subjectDistrictId
  );
  const [comparisonDistrictId, setComparisonDistrictId] = useState(
    () =>
      searchParams.get("comparison") ||
      initialResult.input.comparisonDistrictId ||
      ""
  );
  const [year, setYear] = useState(() => {
    const y = Number(searchParams.get("year"));
    return y >= 2021 && y <= 2025 ? y : initialResult.input.year;
  });
  const [categoryId, setCategoryId] = useState<string>(
    String(initialResult.input.categoryId)
  );
  const [metric, setMetric] = useState<ClaimMetric>(initialResult.input.metric);
  const [operator, setOperator] = useState<ClaimOperator>(
    initialResult.input.operator
  );
  const [scope, setScope] = useState<ClaimScope>(initialResult.input.scope);
  const [claimedValue, setClaimedValue] = useState<string>(
    initialResult.input.claimedValue !== undefined
      ? String(initialResult.input.claimedValue)
      : ""
  );
  const [multiplier, setMultiplier] = useState<string>(
    initialResult.input.multiplier !== undefined
      ? String(initialResult.input.multiplier)
      : ""
  );
  const [omitsPopulationContext, setOmitsPopulationContext] = useState<boolean>(
    Boolean(initialResult.input.omitsPopulationContext)
  );

  const [result, setResult] = useState<ClaimValidationResult>(initialResult);
  const [explanation, setExplanation] =
    useState<DeterministicExplanation>(initialExplanation);
  const [nlClaim, setNlClaim] = useState("");
  const [clarificationMsg, setClarificationMsg] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [saveState, setSaveState] = useState<"idle" | "saved" | "needs_auth">("idle");

  const districtName = (id: string) => {
    const d = districts.find((x) => x.id === id);
    if (!d) return id;
    return locale === "ta" ? d.nameTa : d.nameEn;
  };

  const subjName = districtName(subjectDistrictId);
  const compName = comparisonDistrictId
    ? districtName(comparisonDistrictId)
    : claimedValue || "threshold";
  const metricLabel =
    metric === "raw_count"
      ? dict.dashboard.metricCases
      : metric === "rate_per_lakh"
        ? dict.dashboard.metricRate
        : dict.validate.metricSafety;
  const generatedSentence = `${subjName} (${year}) — ${metricLabel}: ${dict.validate.operators[operator]} ${compName}`;

  const evaluatePayload = async (claimPayload: ClaimEvaluationInput) => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/v1/validate-claim", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ claim: claimPayload, locale }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json?.error?.message || "Claim validation failed.");
      }
      setResult(json.data.result);
      setExplanation(json.data.explanation);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Failed to validate claim."
      );
    } finally {
      setLoading(false);
    }
  };

  const evaluateNaturalLanguage = async () => {
    const trimmed = nlClaim.trim();
    if (!trimmed) return;
    setLoading(true);
    setErrorMsg(null);
    setClarificationMsg(null);
    try {
      const res = await fetch("/api/v1/validate-claim", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ naturalLanguageClaim: trimmed, locale }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json?.error?.message || "Extraction failed.");
      }
      if (json.data.needsClarification) {
        setClarificationMsg(json.data.clarificationQuestion);
        return;
      }
      if (json.data.extractedClaim) {
        const ex = json.data.extractedClaim as ClaimEvaluationInput;
        setSubjectDistrictId(ex.subjectDistrictId);
        setComparisonDistrictId(ex.comparisonDistrictId ?? "");
        setYear(ex.year);
        setCategoryId(String(ex.categoryId));
        setMetric(ex.metric);
        setOperator(ex.operator);
        setScope(ex.scope);
        setOmitsPopulationContext(Boolean(ex.omitsPopulationContext));
      }
      setResult(json.data.result);
      setExplanation(json.data.explanation);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to extract claim.");
    } finally {
      setLoading(false);
    }
  };

  const handleSaveClaim = async () => {
    setSaveState("idle");
    const res = await fetch("/api/v1/workspace/claims", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        claim: result.input,
        verdict: result.verdict,
        evidenceIds: result.evidence.map((e) => e.evidenceId),
      }),
    });
    if (res.status === 401) {
      setSaveState("needs_auth");
      return;
    }
    if (res.ok) setSaveState("saved");
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const payload: ClaimEvaluationInput = {
      datasetVersion: result.datasetVersion,
      subjectDistrictId,
      ...(comparisonDistrictId ? { comparisonDistrictId } : {}),
      year,
      categoryId: categoryId as "ALL" | string,
      metric,
      operator,
      ...(claimedValue !== "" ? { claimedValue: Number(claimedValue) } : {}),
      ...(multiplier !== "" ? { multiplier: Number(multiplier) } : {}),
      scope,
      omitsPopulationContext,
    };
    void evaluatePayload(payload);
  };

  const runExample = (
    key: keyof typeof CURATED_CLAIM_FIXTURES
  ) => {
    const ex = CURATED_CLAIM_FIXTURES[key];
    setSubjectDistrictId(ex.subjectDistrictId);
    setComparisonDistrictId(ex.comparisonDistrictId ?? "");
    setYear(ex.year);
    setCategoryId(String(ex.categoryId));
    setMetric(ex.metric);
    setOperator(ex.operator);
    setScope(ex.scope);
    setClaimedValue(ex.claimedValue !== undefined ? String(ex.claimedValue) : "");
    setMultiplier(ex.multiplier !== undefined ? String(ex.multiplier) : "");
    setOmitsPopulationContext(Boolean(ex.omitsPopulationContext));
    void evaluatePayload(ex);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            {dict.validate.title}
          </h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            {dict.validate.subtitle}
          </p>
        </div>
        <Badge variant="amber">{result.datasetVersion}</Badge>
      </div>

      {/* One-Click Educational Examples */}
      <Card>
        <CardHeader className="py-3">
          <CardTitle className="text-sm">{dict.validate.examplesTitle}</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-2 py-3">
          <Button variant="outline" size="sm" onClick={() => runExample("supported")}>
            1. Supported (Raw Count)
          </Button>
          <Button variant="outline" size="sm" onClick={() => runExample("contradicted")}>
            2. Contradicted (Rate)
          </Button>
          <Button variant="outline" size="sm" onClick={() => runExample("misleading")}>
            3. Misleading (Omits Pop.)
          </Button>
          <Button variant="outline" size="sm" onClick={() => runExample("insufficient")}>
            4. Insufficient Evidence
          </Button>
          <Button variant="outline" size="sm" onClick={() => runExample("unverifiableSafety")}>
            5. Not Verifiable (Safety)
          </Button>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Structured Claim Builder */}
        <Card className="lg:col-span-6">
          <CardHeader>
            <CardTitle>{dict.validate.builderTitle}</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="val-subj" className="block text-xs font-medium text-[var(--text-muted)]">
                    {dict.validate.subjectDistrict}
                  </label>
                  <select
                    id="val-subj"
                    value={subjectDistrictId}
                    onChange={(e) => setSubjectDistrictId(e.target.value)}
                    className="mt-1 h-9 w-full rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--bg-surface)] px-2 text-sm"
                  >
                    {districts.map((d) => (
                      <option key={d.id} value={d.id}>
                        {locale === "ta" ? d.nameTa : d.nameEn}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="val-comp" className="block text-xs font-medium text-[var(--text-muted)]">
                    {dict.validate.comparisonDistrict}
                  </label>
                  <select
                    id="val-comp"
                    value={comparisonDistrictId}
                    onChange={(e) => setComparisonDistrictId(e.target.value)}
                    className="mt-1 h-9 w-full rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--bg-surface)] px-2 text-sm"
                  >
                    <option value="">— None (Threshold) —</option>
                    {districts.map((d) => (
                      <option key={d.id} value={d.id}>
                        {locale === "ta" ? d.nameTa : d.nameEn}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="val-year" className="block text-xs font-medium text-[var(--text-muted)]">
                    {dict.validate.year}
                  </label>
                  <select
                    id="val-year"
                    value={year}
                    onChange={(e) => setYear(Number(e.target.value))}
                    className="mt-1 h-9 w-full rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--bg-surface)] px-2 text-sm"
                  >
                    {[2021, 2022, 2023, 2024, 2025].map((y) => (
                      <option key={y} value={y}>{y}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="val-cat" className="block text-xs font-medium text-[var(--text-muted)]">
                    {dict.validate.category}
                  </label>
                  <select
                    id="val-cat"
                    value={categoryId}
                    onChange={(e) => setCategoryId(e.target.value)}
                    className="mt-1 h-9 w-full rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--bg-surface)] px-2 text-sm"
                  >
                    <option value="ALL">{dict.dashboard.filterAllCategories}</option>
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {locale === "ta" ? c.nameTa : c.nameEn}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="val-metric" className="block text-xs font-medium text-[var(--text-muted)]">
                    {dict.validate.metric}
                  </label>
                  <select
                    id="val-metric"
                    value={metric}
                    onChange={(e) => setMetric(e.target.value as ClaimMetric)}
                    className="mt-1 h-9 w-full rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--bg-surface)] px-2 text-sm"
                  >
                    <option value="raw_count">{dict.dashboard.metricCases}</option>
                    <option value="rate_per_lakh">{dict.dashboard.metricRate}</option>
                    <option value="safety">{dict.validate.metricSafety}</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="val-op" className="block text-xs font-medium text-[var(--text-muted)]">
                    {dict.validate.operator}
                  </label>
                  <select
                    id="val-op"
                    value={operator}
                    onChange={(e) => setOperator(e.target.value as ClaimOperator)}
                    className="mt-1 h-9 w-full rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--bg-surface)] px-2 text-sm"
                  >
                    {Object.entries(dict.validate.operators).map(([k, label]) => (
                      <option key={k} value={k}>{label}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="val-scope" className="block text-xs font-medium text-[var(--text-muted)]">
                    {dict.validate.scope}
                  </label>
                  <select
                    id="val-scope"
                    value={scope}
                    onChange={(e) => setScope(e.target.value as ClaimScope)}
                    className="mt-1 h-9 w-full rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--bg-surface)] px-2 text-sm"
                  >
                    {Object.entries(dict.validate.scopes).map(([k, label]) => (
                      <option key={k} value={k}>{label}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="val-claimed" className="block text-xs font-medium text-[var(--text-muted)]">
                    {dict.validate.claimedValue}
                  </label>
                  <input
                    id="val-claimed"
                    type="number"
                    min={0}
                    max={100000000}
                    value={claimedValue}
                    onChange={(e) => setClaimedValue(e.target.value)}
                    className="mt-1 h-9 w-full rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--bg-surface)] px-2.5 text-sm"
                  />
                </div>
              </div>

              <label className="flex items-center gap-2 text-xs text-[var(--text-secondary)]">
                <input
                  type="checkbox"
                  checked={omitsPopulationContext}
                  onChange={(e) => setOmitsPopulationContext(e.target.checked)}
                  className="h-4 w-4 accent-[var(--action-primary)]"
                />
                <span>{dict.validate.omitsContext}</span>
              </label>

              <div className="rounded-[var(--radius-md)] bg-[var(--bg-subtle)] p-3 text-xs">
                <span className="font-semibold text-[var(--text-muted)]">
                  {dict.validate.claimPreviewLabel}:{" "}
                </span>
                <span className="text-[var(--text-primary)]">{generatedSentence}</span>
              </div>

              <Button type="submit" variant="primary" className="w-full">
                <Scale className="h-4 w-4" aria-hidden="true" />
                <span>{dict.validate.evaluateBtn}</span>
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Verdict & Evidence Panel */}
        <div className="space-y-4 lg:col-span-6">
          {errorMsg && <ErrorState title="Validation Error" description={errorMsg} />}

          {loading ? (
            <SkeletonLoader className="h-64 w-full" />
          ) : (
            <>
              <Card
                className={
                  result.verdict === "MISLEADING" || result.verdict === "CONTRADICTED"
                    ? "border-l-4 border-l-[var(--status-warning-border)]"
                    : "border-l-4 border-l-[var(--action-primary)]"
                }
              >
                <CardHeader className="flex flex-row items-center justify-between gap-2">
                  <div>
                    <CardTitle>{dict.validate.verdicts[result.verdict]}</CardTitle>
                    <CardDescription>{result.reasonCode}</CardDescription>
                  </div>
                  <Badge variant={verdictBadgeVariant(result.verdict)}>
                    {result.verdict}
                  </Badge>
                </CardHeader>
                <CardContent className="space-y-4">
                  <WarningPanel
                    severity={
                      result.verdict === "MISLEADING" || result.verdict === "CONTRADICTED"
                        ? "warning"
                        : "info"
                    }
                    title={dict.validate.verdicts[result.verdict]}
                    message={`${explanation.summary} ${explanation.disclaimer}`}
                  />

                  <dl className="grid grid-cols-2 gap-3 text-xs">
                    <div className="rounded-[var(--radius-md)] bg-[var(--bg-subtle)] p-3">
                      <dt className="text-[var(--text-muted)]">Subject Value</dt>
                      <dd className="tabular-nums text-base font-bold">
                        {formatLocalizedNumber(
                          roundForPresentation(result.subjectValue, 2),
                          locale,
                          2
                        )}
                      </dd>
                    </div>
                    <div className="rounded-[var(--radius-md)] bg-[var(--bg-subtle)] p-3">
                      <dt className="text-[var(--text-muted)]">Comparison Value</dt>
                      <dd className="tabular-nums text-base font-bold">
                        {formatLocalizedNumber(
                          roundForPresentation(result.comparisonValue, 2),
                          locale,
                          2
                        )}
                      </dd>
                    </div>
                  </dl>

                  <div className="flex flex-wrap gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => void handleSaveClaim()}
                      className="flex-1"
                    >
                      <Bookmark className="h-3.5 w-3.5 text-[var(--action-primary)]" aria-hidden="true" />
                      <span>
                        {saveState === "saved"
                          ? dict.workspace.savedBadge
                          : dict.workspace.saveClaimBtn}
                      </span>
                    </Button>
                    {result.input.comparisonDistrictId && (
                      <Link
                        href={`/${locale}/compare?districtA=${result.input.subjectDistrictId}&districtB=${result.input.comparisonDistrictId}&year=${result.input.year}`}
                        className="inline-flex h-8 flex-1 items-center justify-center gap-2 rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--bg-surface)] px-4 text-xs font-semibold hover:bg-[var(--bg-subtle)]"
                      >
                        <ArrowLeftRight className="h-3.5 w-3.5 text-[var(--action-primary)]" aria-hidden="true" />
                        <span>{dict.validate.openComparison}</span>
                      </Link>
                    )}
                  </div>
                  <div className="sr-only" role="status" aria-live="polite" aria-atomic="true">
                    {saveState === "saved" ? `Status: ${dict.workspace.savedBadge}` : ""}
                  </div>
                  {saveState === "needs_auth" && (
                    <WarningPanel
                      severity="info"
                      title={dict.demoAuth.signInPromptTitle}
                      message={`${dict.demoAuth.signInPromptBody} (${dict.demoAuth.goToDemoAuth}: /${locale}/demo)`}
                    />
                  )}
                </CardContent>
              </Card>

              {result.evidence[0] && (
                <EvidenceInspector evidence={result.evidence[0]} dict={dict} />
              )}

              <Card>
                <CardHeader className="py-3">
                  <CardTitle className="text-sm">{dict.validate.nlNoteTitle}</CardTitle>
                  <CardDescription className="text-xs">{dict.validate.nlNoteBody}</CardDescription>
                </CardHeader>
                <CardContent className="space-y-3 py-3">
                  <label htmlFor="val-nl-input" className="block text-xs font-medium text-[var(--text-muted)]">
                    {dict.validate.nlInputLabel}
                  </label>
                  <div className="flex flex-col gap-2 sm:flex-row">
                    <input
                      id="val-nl-input"
                      type="text"
                      maxLength={1000}
                      value={nlClaim}
                      onChange={(e) => setNlClaim(e.target.value)}
                      placeholder={dict.validate.nlInputPlaceholder}
                      className="h-9 flex-1 rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--bg-surface)] px-3 text-sm"
                    />
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={loading || !nlClaim.trim()}
                      onClick={() => void evaluateNaturalLanguage()}
                      className="h-9"
                    >
                      <Sparkles className="h-3.5 w-3.5 text-[var(--action-primary)]" aria-hidden="true" />
                      <span>{dict.validate.nlExtractBtn}</span>
                    </Button>
                  </div>
                  {clarificationMsg && (
                    <WarningPanel
                      severity="warning"
                      title={dict.insights.modes.clarification_required}
                      message={clarificationMsg}
                    />
                  )}
                </CardContent>
              </Card>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
