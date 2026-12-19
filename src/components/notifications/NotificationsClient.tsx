"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Bell, CheckCheck, Trash2 } from "lucide-react";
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
import { EmptyState, SkeletonLoader } from "@/components/ui/States";
import type { DemoNotificationRecord } from "@/lib/database/contracts";
import { formatLocalizedDate, type Dictionary } from "@/lib/i18n";
import type { Locale, NotificationTemplate } from "@/types/domain";

export function NotificationsClient({
  locale,
  dict,
}: {
  locale: Locale;
  dict: Dictionary;
}) {
  const [notifications, setNotifications] = useState<DemoNotificationRecord[]>([]);
  const [templates, setTemplates] = useState<NotificationTemplate[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [channelFilter, setChannelFilter] = useState<string>("ALL");
  const [unauth, setUnauth] = useState(false);
  const [loading, setLoading] = useState(true);

  const loadNotifications = async () => {
    try {
      const res = await fetch("/api/v1/notifications", { cache: "no-store" });
      if (res.status === 401) {
        setUnauth(true);
        return;
      }
      const json = await res.json();
      setNotifications(json.data?.notifications ?? []);
      setUnreadCount(json.data?.unreadCount ?? 0);
      setTemplates(json.data?.templates ?? []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadNotifications();
  }, []);

  const markRead = async (id: string) => {
    await fetch(`/api/v1/notifications/${id}`, { method: "PATCH" });
    setNotifications((prev) =>
      prev.map((n) =>
        n.id === id && !n.readAt
          ? { ...n, readAt: new Date().toISOString() }
          : n
      )
    );
    setUnreadCount((c) => Math.max(0, c - 1));
  };

  const markAllRead = async () => {
    await fetch("/api/v1/notifications/read-all", { method: "POST" });
    const now = new Date().toISOString();
    setNotifications((prev) => prev.map((n) => ({ ...n, readAt: n.readAt ?? now })));
    setUnreadCount(0);
  };

  const deleteNotification = async (id: string) => {
    const target = notifications.find((n) => n.id === id);
    await fetch(`/api/v1/notifications/${id}`, { method: "DELETE" });
    setNotifications((prev) => prev.filter((n) => n.id !== id));
    if (target && !target.readAt) setUnreadCount((c) => Math.max(0, c - 1));
  };

  if (loading) return <SkeletonLoader className="h-64 w-full" />;

  if (unauth) {
    return (
      <div className="space-y-4">
        <WarningPanel
          severity="info"
          title={dict.demoAuth.signInPromptTitle}
          message={dict.demoAuth.signInPromptBody}
        />
        <Link
          href={`/${locale}/demo`}
          className="inline-flex h-10 items-center rounded-[var(--radius-md)] bg-[var(--action-primary)] px-4 text-sm font-semibold text-white"
        >
          {dict.demoAuth.goToDemoAuth}
        </Link>
      </div>
    );
  }

  const filtered =
    channelFilter === "ALL"
      ? notifications
      : notifications.filter((n) => n.channel === channelFilter);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            {dict.notifications.title}
          </h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            {dict.notifications.subtitle}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant="amber">
            {dict.notifications.unreadLabel}: {unreadCount}
          </Badge>
          {unreadCount > 0 && (
            <Button variant="outline" size="sm" onClick={() => void markAllRead()}>
              <CheckCheck className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{dict.notifications.markAllRead}</span>
            </Button>
          )}
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {(["ALL", "in_app", "email_preview", "sms_preview", "push_preview"] as const).map(
          (ch) => (
            <Button
              key={ch}
              variant={channelFilter === ch ? "primary" : "outline"}
              size="sm"
              onClick={() => setChannelFilter(ch)}
            >
              {ch}
            </Button>
          )
        )}
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          title={dict.notifications.emptyTitle}
          description={dict.notifications.emptyDesc}
        />
      ) : (
        <div className="space-y-3">
          {filtered.map((n) => (
            <Card key={n.id} className={!n.readAt ? "border-[var(--action-primary)]" : undefined}>
              <CardHeader className="flex flex-wrap items-start justify-between gap-2">
                <div className="flex items-start gap-2.5">
                  <Bell className="mt-0.5 h-4 w-4 text-[var(--action-primary)]" aria-hidden="true" />
                  <div>
                    <CardTitle className="text-sm">{n.title}</CardTitle>
                    <CardDescription>
                      {formatLocalizedDate(n.createdAt, locale)} • {n.channel} •{" "}
                      {n.simulationStatus}
                    </CardDescription>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant="amber">{dict.notifications.simulatedBadge}</Badge>
                  {!n.readAt && (
                    <Button variant="outline" size="sm" onClick={() => void markRead(n.id)}>
                      {dict.notifications.markRead}
                    </Button>
                  )}
                  <Button
                    variant="ghost"
                    size="sm"
                    aria-label={dict.notifications.deleteBtn}
                    onClick={() => void deleteNotification(n.id)}
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-[var(--text-secondary)]">{n.message}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Simulated External Communication Previews */}
      <Card>
        <CardHeader>
          <CardTitle>{dict.notifications.simulatedPreviewsTitle}</CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {templates
            .filter((t) => t.channel !== "in_app")
            .map((tpl) => (
              <div
                key={tpl.id}
                className="rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-3 text-xs"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono font-semibold">{tpl.channel}</span>
                  <Badge variant="outline">PREVIEW_GENERATED</Badge>
                </div>
                <p className="mt-2 font-semibold text-[var(--text-primary)]">
                  {locale === "ta" ? tpl.subjectTa : tpl.subjectEn}
                </p>
                <p className="mt-1 text-[var(--text-muted)]">
                  {locale === "ta" ? tpl.templateContentTa : tpl.templateContentEn}
                </p>
              </div>
            ))}
        </CardContent>
      </Card>
    </div>
  );
}
