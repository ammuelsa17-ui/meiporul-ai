import type { Dictionary } from "@/lib/i18n";

export type NavItemKey = keyof Dictionary["nav"]["items"];

export interface NavItemConfig {
  key: NavItemKey;
  slug: string;
  phase: string;
}

export interface NavGroupConfig {
  groupKey: keyof Dictionary["nav"]["groups"];
  items: readonly NavItemConfig[];
}

export const APP_NAV_GROUPS: readonly NavGroupConfig[] = [
  {
    groupKey: "intelligence",
    items: [
      { key: "overview", slug: "dashboard", phase: "Phase 4/5" },
      { key: "explorer", slug: "explorer", phase: "Phase 5" },
      { key: "compare", slug: "compare", phase: "Phase 6" },
      { key: "validate", slug: "validate", phase: "Phase 6" },
      { key: "insights", slug: "insights", phase: "Phase 7" },
    ],
  },
  {
    groupKey: "workspace",
    items: [
      { key: "workspace", slug: "workspace", phase: "Phase 8" },
      { key: "reports", slug: "reports", phase: "Phase 9" },
      { key: "notifications", slug: "notifications", phase: "Phase 8" },
    ],
  },
  {
    groupKey: "resources",
    items: [
      { key: "methodology", slug: "methodology", phase: "Phase 9" },
      { key: "settings", slug: "settings", phase: "Phase 8" },
      { key: "demo", slug: "demo", phase: "Phase 8" },
    ],
  },
  {
    groupKey: "administration",
    items: [{ key: "admin", slug: "admin", phase: "Phase 8" }],
  },
];

export const ALL_LOCALIZED_SLUGS = [
  "",
  "dashboard",
  "explorer",
  "compare",
  "validate",
  "insights",
  "workspace",
  "reports",
  "notifications",
  "methodology",
  "settings",
  "demo",
  "admin",
  "privacy",
  "terms",
] as const;
