"use client";

import React, { useState } from "react";
import { useSearchParams } from "next/navigation";
import { Check, Copy, Send, Sparkles, Trash2 } from "lucide-react";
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
import { EmptyState, ErrorState, SkeletonLoader } from "@/components/ui/States";
import type { AiInsightsResult, AiResponseMode } from "@/lib/ai/types";
import type { Dictionary } from "@/lib/i18n";
import type { District, Locale } from "@/types/domain";

interface ConversationEntry {
  id: string;
  question: string;
  response: AiInsightsResult;
}

function modeBadgeVariant(mode: AiResponseMode): "teal" | "amber" | "info" | "outline" {
  switch (mode) {
    case "gemini_grounded":
    case "cached_validated":
      return "teal";
    case "clarification_required":
    case "usage_limit_reached":
      return "amber";
    case "deterministic_fallback":
      return "info";
    case "ai_unavailable":
      return "outline";
  }
}

export function InsightsClient({
  locale,
  dict,
  districts,
  datasetVersion,
}: {
  locale: Locale;
  dict: Dictionary;
  districts: District[];
  datasetVersion: string;
}) {
  const searchParams = useSearchParams();
  const [question, setQuestion] = useState(
    () => searchParams.get("q") || ""
  );
  const [contextDistrictId, setContextDistrictId] = useState(
    () => searchParams.get("district") || ""
  );
  const [contextYear, setContextYear] = useState<number>(() => {
    const y = Number(searchParams.get("year"));
    return y >= 2021 && y <= 2025 ? y : 2024;
  });

  const [entries, setEntries] = useState<ConversationEntry[]>([]);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const submitQuestion = async (qText: string) => {
    const trimmed = qText.trim();
    if (!trimmed) return;

    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/v1/insights", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          question: trimmed,
          locale,
          context: {
            ...(contextDistrictId ? { districtIds: [contextDistrictId] } : {}),
            year: contextYear,
          },
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json?.error?.message || "Failed to analyze question.");
      }

      const result = json.data as AiInsightsResult;
      setEntries((prev) => [
        { id: result.requestId, question: trimmed, response: result },
        ...prev,
      ]);
      setQuestion("");
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Failed to analyze question."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 2000);
    } catch {
      // Ignore clipboard errors
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            {dict.insights.title}
          </h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            {dict.insights.subtitle}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant="amber">{datasetVersion}</Badge>
          {entries.length > 0 && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => setEntries([])}
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{dict.insights.clearBtn}</span>
            </Button>
          )}
        </div>
      </div>

      <WarningPanel
        severity="warning"
        title={dict.common.demoBadge}
        message={dict.insights.privacyWarning}
      />

      {/* Question Workbench */}
      <Card>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="ins-district"
                className="block text-xs font-medium text-[var(--text-muted)]"
              >
                {dict.insights.contextDistrict}
              </label>
              <select
                id="ins-district"
                value={contextDistrictId}
                onChange={(e) => setContextDistrictId(e.target.value)}
                className="mt-1 h-9 w-full rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--bg-surface)] px-2.5 text-sm"
              >
                <option value="">{dict.dashboard.filterAllDistricts}</option>
                {districts.map((d) => (
                  <option key={d.id} value={d.id}>
                    {locale === "ta" ? d.nameTa : d.nameEn}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="ins-year"
                className="block text-xs font-medium text-[var(--text-muted)]"
              >
                {dict.insights.contextYear}
              </label>
              <select
                id="ins-year"
                value={contextYear}
                onChange={(e) => setContextYear(Number(e.target.value))}
                className="mt-1 h-9 w-full rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--bg-surface)] px-2.5 text-sm"
              >
                {[2021, 2022, 2023, 2024, 2025].map((y) => (
                  <option key={y} value={y}>
                    {y}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              void submitQuestion(question);
            }}
            className="space-y-3"
          >
            <div>
              <div className="flex items-center justify-between text-xs font-medium text-[var(--text-muted)]">
                <label htmlFor="ins-question">{dict.insights.questionLabel}</label>
                <span className="tabular-nums">{question.length}/1000</span>
              </div>
              <textarea
                id="ins-question"
                rows={3}
                maxLength={1000}
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                placeholder={dict.insights.questionPlaceholder}
                className="mt-1 w-full rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--bg-surface)] p-3 text-sm"
              />
            </div>
            <div className="flex justify-end">
              <Button type="submit" variant="primary" disabled={loading || !question.trim()}>
                <Send className="h-4 w-4" aria-hidden="true" />
                <span>{dict.insights.askBtn}</span>
              </Button>
            </div>
          </form>

          {/* Suggested Questions */}
          <div className="border-t border-[var(--border-subtle)] pt-3">
            <p className="mb-2 text-xs font-semibold text-[var(--text-muted)]">
              {dict.insights.suggestedTitle}
            </p>
            <div className="flex flex-wrap gap-2">
              {dict.insights.suggestedQuestions.map((sq) => (
                <Button
                  key={sq}
                  variant="outline"
                  size="sm"
                  onClick={() => void submitQuestion(sq)}
                  className="h-auto py-1.5 text-left text-xs"
                >
                  <Sparkles className="h-3 w-3 shrink-0 text-[var(--action-primary)]" aria-hidden="true" />
                  <span>{sq}</span>
                </Button>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>

      {errorMsg && <ErrorState title="Insights Error" description={errorMsg} />}
      <div className="sr-only" role="status" aria-live="polite" aria-atomic="true">
        {copiedId ? dict.insights.copiedBtn : ""}
      </div>

      {loading && <SkeletonLoader className="h-48 w-full" />}

      {entries.length === 0 && !loading ? (
        <EmptyState
          title={dict.insights.emptyTitle}
          description={dict.insights.emptyDesc}
        />
      ) : (
        <div className="space-y-5">
          {entries.map((entry) => (
            <Card key={entry.id}>
              <CardHeader className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <CardTitle className="text-base">{entry.question}</CardTitle>
                  <CardDescription className="font-mono text-xs">
                    Intent: {entry.response.intent.intent} • {entry.response.datasetVersion}
                  </CardDescription>
                </div>
                <Badge variant={modeBadgeVariant(entry.response.mode)}>
                  {dict.insights.modes[entry.response.mode]}
                </Badge>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2 border-l-4 border-l-[var(--action-primary)] pl-4 text-sm leading-relaxed text-[var(--text-primary)]">
                  {entry.response.explanationSegments.map((seg, i) => (
                    <p key={i}>{seg}</p>
                  ))}
                </div>

                <div className="flex justify-end">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() =>
                      void handleCopy(entry.id, entry.response.explanation)
                    }
                  >
                    {copiedId === entry.id ? (
                      <Check className="h-3.5 w-3.5" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" />
                    )}
                    <span>
                      {copiedId === entry.id
                        ? dict.insights.copiedBtn
                        : dict.insights.copyBtn}
                    </span>
                  </Button>
                </div>

                {entry.response.evidence[0] && (
                  <EvidenceInspector
                    evidence={entry.response.evidence[0]}
                    dict={dict}
                  />
                )}

                {entry.response.suggestedFollowUps.length > 0 && (
                  <div className="space-y-2 border-t border-[var(--border-subtle)] pt-3">
                    <p className="text-xs font-semibold text-[var(--text-muted)]">
                      {dict.insights.followUpsTitle}
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {entry.response.suggestedFollowUps.map((fq) => (
                        <Button
                          key={fq}
                          variant="ghost"
                          size="sm"
                          onClick={() => void submitQuestion(fq)}
                          className="h-auto py-1 text-xs"
                        >
                          {fq}
                        </Button>
                      ))}
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
