"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ArrowLeftRight,
  Bell,
  Bookmark,
  ChevronLeft,
  ChevronRight,
  FileText,
  LayoutDashboard,
  Map as MapIcon,
  Menu,
  Scale,
  Settings,
  Shield,
  ShieldCheck,
  Sparkles,
  UserCheck,
  X,
} from "lucide-react";
import { BrandLogo } from "@/components/brand/BrandLogo";
import { Badge } from "@/components/ui/Badge";
import { LanguageSwitcher, ThemeToggle } from "@/components/ui/Controls";
import { DemoBanner } from "@/components/ui/DataDisplay";
import { cn } from "@/lib/cn";
import type { Dictionary } from "@/lib/i18n";
import { APP_NAV_GROUPS, type NavItemKey } from "@/lib/navigation";
import type { Locale } from "@/types/domain";

const ICONS: Record<NavItemKey, React.ComponentType<{ className?: string }>> = {
  landing: LayoutDashboard,
  overview: LayoutDashboard,
  explorer: MapIcon,
  compare: ArrowLeftRight,
  validate: Scale,
  insights: Sparkles,
  workspace: Bookmark,
  reports: FileText,
  notifications: Bell,
  methodology: ShieldCheck,
  settings: Settings,
  demo: UserCheck,
  admin: Shield,
  privacy: ShieldCheck,
  terms: FileText,
};

export function AppShell({
  locale,
  dict,
  pageTitle,
  datasetVersion = "synth-tn-v1.0.0",
  children,
}: {
  locale: Locale;
  dict: Dictionary;
  pageTitle: string;
  datasetVersion?: string;
  children: React.ReactNode;
}) {
  const pathname = usePathname() || "";
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [activeRole, setActiveRole] = useState<string | null>(null);
  const [unreadCount, setUnreadCount] = useState<number>(0);

  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const drawerRef = useRef<HTMLElement>(null);
  const wasMobileOpenRef = useRef(false);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/v1/demo/session", { cache: "no-store" })
      .then((r) => r.json())
      .then((json) => {
        if (cancelled) return;
        const role = json?.data?.session?.role ?? null;
        setActiveRole(role);
        if (role) {
          return fetch("/api/v1/notifications", { cache: "no-store" })
            .then((nr) => (nr.ok ? nr.json() : null))
            .then((nJson) => {
              if (!cancelled && nJson?.data) {
                setUnreadCount(nJson.data.unreadCount ?? 0);
              }
            });
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [pathname]);

  useEffect(() => {
    if (mobileOpen) {
      wasMobileOpenRef.current = true;
      closeButtonRef.current?.focus();
    } else if (wasMobileOpenRef.current) {
      wasMobileOpenRef.current = false;
      menuButtonRef.current?.focus();
    }

    if (!mobileOpen) return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setMobileOpen(false);
        return;
      }
      if (e.key === "Tab" && drawerRef.current) {
        const focusable = drawerRef.current.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])'
        );
        if (focusable.length === 0) return;
        const first = focusable[0]!;
        const last = focusable[focusable.length - 1]!;
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [mobileOpen]);

  const visibleNavGroups = APP_NAV_GROUPS.filter(
    (group) => group.groupKey !== "administration" || activeRole === "admin"
  );

  const renderNavContent = (isCollapsed: boolean, onNavigate?: () => void) => (
    <nav aria-label="Workspace Navigation" className="space-y-6 px-3 py-4">
      {visibleNavGroups.map((group) => (
        <div key={group.groupKey}>
          {!isCollapsed && (
            <p className="mb-2 px-2 text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              {dict.nav.groups[group.groupKey]}
            </p>
          )}
          <ul className="space-y-1">
            {group.items.map((item) => {
              const href = `/${locale}/${item.slug}`;
              const active = pathname === href || pathname.startsWith(`${href}/`);
              const Icon = ICONS[item.key];
              const label = dict.nav.items[item.key];
              return (
                <li key={item.key} className="relative">
                  <Link
                    href={href}
                    onClick={onNavigate}
                    aria-label={isCollapsed ? label : undefined}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "group/nav relative flex items-center gap-3 rounded-[var(--radius-md)] px-2.5 py-2 text-sm font-medium transition-colors",
                      active
                        ? "bg-[var(--action-primary)] text-[var(--text-on-primary)]"
                        : "text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]",
                      isCollapsed && "justify-center px-2"
                    )}
                  >
                    <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                    {!isCollapsed && <span className="truncate">{label}</span>}
                    {isCollapsed && (
                      <span
                        role="tooltip"
                        className="pointer-events-none absolute left-full top-1/2 z-50 ml-2 -translate-y-1/2 whitespace-nowrap rounded-[var(--radius-sm)] bg-[var(--brand-navy)] px-2 py-1 text-xs font-medium text-white opacity-0 shadow-md transition-opacity group-hover/nav:opacity-100 group-focus-visible/nav:opacity-100"
                      >
                        {label}
                      </span>
                    )}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      <a
        href="#shell-main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-[var(--radius-md)] focus:bg-[var(--action-primary)] focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white"
      >
        {dict.common.skipToContent}
      </a>

      <DemoBanner
        label={dict.common.demoBadge}
        datasetVersion={datasetVersion}
      />

      <div className="flex min-h-[calc(100vh-30px)]">
        {/* Desktop Sidebar */}
        <aside
          className={cn(
            "hidden shrink-0 border-r border-[var(--border-subtle)] bg-[var(--bg-surface)] transition-all duration-150 lg:flex lg:flex-col",
            collapsed ? "w-16" : "w-64"
          )}
        >
          <div className="flex h-14 items-center justify-between border-b border-[var(--border-subtle)] px-3">
            <Link href={`/${locale}`} aria-label={collapsed ? dict.common.brandName : undefined}>
              <BrandLogo compact={collapsed} />
            </Link>
            <button
              type="button"
              onClick={() => setCollapsed((c) => !c)}
              aria-expanded={!collapsed}
              aria-label={
                collapsed
                  ? dict.common.expandSidebar
                  : dict.common.collapseSidebar
              }
              className="rounded-[var(--radius-sm)] p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              {collapsed ? (
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              ) : (
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          </div>
          <div className="flex-1 overflow-y-auto">
            {renderNavContent(collapsed)}
          </div>
        </aside>

        {/* Mobile Drawer */}
        {mobileOpen && (
          <div
            className="fixed inset-0 z-50 flex lg:hidden"
            role="dialog"
            aria-modal="true"
            aria-label={dict.common.openMenu}
          >
            <div
              className="fixed inset-0 bg-black/40"
              onClick={() => setMobileOpen(false)}
              aria-hidden="true"
            />
            <aside
              id="mobile-nav-drawer"
              ref={drawerRef}
              className="relative z-10 flex w-72 max-w-[85vw] flex-col bg-[var(--bg-surface)] shadow-xl"
            >
              <div className="flex h-14 items-center justify-between border-b border-[var(--border-subtle)] px-4">
                <Link
                  href={`/${locale}`}
                  onClick={() => setMobileOpen(false)}
                >
                  <BrandLogo />
                </Link>
                <button
                  ref={closeButtonRef}
                  type="button"
                  onClick={() => setMobileOpen(false)}
                  aria-label={dict.common.closeMenu}
                  className="rounded-[var(--radius-sm)] p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] cursor-pointer"
                >
                  <X className="h-5 w-5" aria-hidden="true" />
                </button>
              </div>
              <div className="flex-1 overflow-y-auto">
                {renderNavContent(false, () => setMobileOpen(false))}
              </div>
            </aside>
          </div>
        )}

        {/* Main Column */}
        <div className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-3 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)]/95 px-4 backdrop-blur sm:px-6">
            <div className="flex min-w-0 items-center gap-3">
              <button
                ref={menuButtonRef}
                type="button"
                onClick={() => setMobileOpen(true)}
                aria-expanded={mobileOpen}
                aria-controls="mobile-nav-drawer"
                aria-label={dict.common.openMenu}
                className="rounded-[var(--radius-sm)] p-1.5 text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] lg:hidden cursor-pointer"
              >
                <Menu className="h-5 w-5" aria-hidden="true" />
              </button>

              <nav aria-label="Breadcrumb" className="flex min-w-0 items-center gap-2 text-xs">
                <Link
                  href={`/${locale}`}
                  className="hidden text-[var(--text-muted)] hover:text-[var(--action-primary)] sm:inline"
                >
                  {dict.common.brandName}
                </Link>
                <span className="hidden text-[var(--text-muted)] sm:inline" aria-hidden="true">
                  /
                </span>
                <span
                  aria-current="page"
                  className="truncate text-sm font-semibold text-[var(--text-primary)]"
                >
                  {pageTitle}
                </span>
              </nav>
            </div>

            <div className="flex items-center gap-2">
              <span className="hidden md:inline-flex">
                <Badge variant="outline">{datasetVersion}</Badge>
              </span>
              <Link
                href={`/${locale}/notifications`}
                className="relative inline-flex h-9 w-9 items-center justify-center rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]"
              >
                <span className="sr-only">{dict.nav.items.notifications}</span>
                <Bell className="h-4 w-4" aria-hidden="true" />
                {unreadCount > 0 && (
                  <span className="absolute -right-1 -top-1 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-[var(--brand-amber)] px-1 text-[10px] font-bold text-white">
                    {unreadCount}
                  </span>
                )}
              </Link>
              <Link
                href={`/${locale}/demo`}
                aria-label={
                  activeRole
                    ? `${dict.nav.items.demo}: ${activeRole.toUpperCase()}`
                    : dict.nav.items.demo
                }
                className="hidden h-9 items-center gap-1.5 rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--bg-surface)] px-2.5 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] sm:inline-flex"
              >
                <UserCheck className="h-3.5 w-3.5 text-[var(--action-primary)]" aria-hidden="true" />
                <span>{activeRole ? activeRole.toUpperCase() : dict.nav.items.demo}</span>
              </Link>
              <LanguageSwitcher
                locale={locale}
                label={dict.common.languageLabel}
                switchLabel={
                  locale === "en"
                    ? dict.common.switchToTamil
                    : dict.common.switchToEnglish
                }
              />
              <ThemeToggle
                lightLabel={dict.common.themeLight}
                darkLabel={dict.common.themeDark}
              />
            </div>
          </header>

          <main id="shell-main" className="flex-1 p-4 sm:p-6">
            <div className="mx-auto max-w-6xl">{children}</div>
          </main>
        </div>
      </div>
    </div>
  );
}
