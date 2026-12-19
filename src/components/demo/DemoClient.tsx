"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { LogOut, Shield, UserCheck } from "lucide-react";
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
import { formatLocalizedDate, type Dictionary } from "@/lib/i18n";
import type { DemoPersona, DemoSession, Locale } from "@/types/domain";

export function DemoClient({
  locale,
  dict,
}: {
  locale: Locale;
  dict: Dictionary;
}) {
  const [personas, setPersonas] = useState<DemoPersona[]>([]);
  const [activeSession, setActiveSession] = useState<DemoSession | null>(null);
  const [activePersona, setActivePersona] = useState<DemoPersona | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/v1/demo/session", { cache: "no-store" })
      .then((res) => res.json())
      .then((json) => {
        if (!cancelled && json.success) {
          setPersonas(json.data.personas ?? []);
          setActiveSession(json.data.session ?? null);
          setActivePersona(json.data.persona ?? null);
        }
      })
      .catch(() => {
        if (!cancelled) setErrorMsg("Failed to load demo session status.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const signInAs = async (personaCode: string) => {
    setSubmitting(true);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/v1/demo/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ personaCode }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json?.error?.message || "Sign-in failed.");
      }
      setActiveSession(json.data.session);
      setActivePersona(json.data.persona);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to start session.");
    } finally {
      setSubmitting(false);
    }
  };

  const signOut = async () => {
    setSubmitting(true);
    setErrorMsg(null);
    try {
      await fetch("/api/v1/demo/session", { method: "DELETE" });
      setActiveSession(null);
      setActivePersona(null);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return <SkeletonLoader className="h-64 w-full" />;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">
          {dict.demoAuth.title}
        </h1>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          {dict.demoAuth.subtitle}
        </p>
      </div>

      <WarningPanel
        severity="info"
        title={dict.common.demoBadge}
        message={dict.demoAuth.storageNotice}
      />

      {errorMsg && <ErrorState title="Session Error" description={errorMsg} />}

      {activeSession && activePersona && (
        <Card className="border-[var(--action-primary)]">
          <CardHeader className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <UserCheck className="h-5 w-5 text-[var(--action-primary)]" aria-hidden="true" />
              <div>
                <CardTitle>{activePersona.fictionalDisplayName}</CardTitle>
                <CardDescription>
                  {activePersona.personaCode} • Role: {activePersona.role.toUpperCase()} •{" "}
                  {dict.demoAuth.expiresLabel}:{" "}
                  {formatLocalizedDate(activeSession.expiresAt, locale)}
                </CardDescription>
              </div>
            </div>
            <Badge variant="teal">{dict.demoAuth.activeBadge}</Badge>
          </CardHeader>
          <CardContent className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-[var(--text-muted)]">
              {dict.demoAuth.switchRoleHint}
            </p>
            <div className="flex flex-wrap gap-2">
              <Link
                href={`/${locale}/workspace`}
                className="inline-flex h-9 items-center rounded-[var(--radius-md)] border border-[var(--border-default)] px-3 text-xs font-semibold hover:bg-[var(--bg-subtle)]"
              >
                {dict.nav.items.workspace}
              </Link>
              <Button variant="outline" size="sm" onClick={signOut} disabled={submitting}>
                <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{dict.demoAuth.signOutBtn}</span>
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        {personas.map((p) => {
          const isCurrent = activePersona?.id === p.id;
          return (
            <Card key={p.id}>
              <CardHeader className="flex flex-row items-start justify-between gap-2">
                <div>
                  <CardTitle className="text-base">
                    {p.fictionalDisplayName}
                  </CardTitle>
                  <CardDescription className="font-mono text-xs">
                    {p.personaCode} • {p.role.toUpperCase()}
                  </CardDescription>
                </div>
                {p.role === "admin" && (
                  <Shield className="h-4 w-4 text-[var(--brand-amber)]" aria-hidden="true" />
                )}
              </CardHeader>
              <CardContent className="space-y-4">
                <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
                  {p.description}
                </p>
                <p className="font-mono text-xs text-[var(--text-muted)]">
                  {p.role}@meiporul.example
                </p>
                <Button
                  variant={isCurrent ? "outline" : "primary"}
                  size="sm"
                  disabled={submitting || isCurrent}
                  onClick={() => void signInAs(p.personaCode)}
                  className="w-full"
                >
                  {isCurrent ? dict.demoAuth.activeBadge : dict.demoAuth.signInBtn}
                </Button>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
