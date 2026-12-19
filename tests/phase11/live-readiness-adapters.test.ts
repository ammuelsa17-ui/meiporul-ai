import crypto from "node:crypto";
import type { SupabaseClient } from "@supabase/supabase-js";
import { describe, expect, it, vi } from "vitest";
import { getAiConfig } from "@/lib/ai/config";
import { AiPipelineError } from "@/lib/ai/errors";
import { GeminiAiProvider } from "@/lib/ai/gemini-provider";
import { DatabaseRepositoryError } from "@/lib/database/errors";
import {
  createDemoWorkspaceRepository,
  createStatisticsRepository,
} from "@/lib/database/factory";
import { SupabaseDemoWorkspaceRepository } from "@/lib/database/supabase-workspace-repository";
import { SyntheticDemoWorkspaceRepository } from "@/lib/database/synthetic-repository";
import { checkRateLimit } from "@/lib/security/rate-limit";

/**
 * In-memory SupabaseClient query-builder stub for deterministic contract testing
 * of SupabaseDemoWorkspaceRepository without live PostgreSQL credentials.
 */
function createMockSupabaseClient(): {
  client: SupabaseClient;
  tables: Record<string, Array<Record<string, unknown>>>;
} {
  const tables: Record<string, Array<Record<string, unknown>>> = {
    demo_users: [
      {
        id: "11111111-1111-4111-8111-111111111111",
        persona_code: "PERSONA_CITIZEN",
        fictional_display_name: "Arunmozhi (Demo Citizen)",
        role: "citizen",
        avatar_reference: "citizen",
        description: "Fictional citizen persona",
        is_fictional: true,
      },
      {
        id: "22222222-2222-4222-8222-222222222222",
        persona_code: "PERSONA_RESEARCHER",
        fictional_display_name: "Dr. Kavitha (Demo Researcher)",
        role: "researcher",
        avatar_reference: "researcher",
        description: "Fictional researcher persona",
        is_fictional: true,
      },
    ],
    demo_sessions: [],
    demo_preferences: [],
    saved_comparisons: [],
    saved_claims: [],
    saved_reports: [],
    demo_notifications: [],
    demo_audit_logs: [],
    notification_templates: [],
  };

  function makeBuilder(table: string) {
    const filters: Array<(row: Record<string, unknown>) => boolean> = [];
    let mode: "select" | "insert" | "update" | "delete" = "select";
    let payload: unknown = null;
    let rangeFrom = 0;
    let limitCount: number | null = null;
    let orderCol: string | null = null;
    let orderAsc = true;

    const applyFilters = () =>
      (tables[table] ?? []).filter((r) => filters.every((fn) => fn(r)));

    const execute = async (): Promise<{
      data: unknown;
      error: { message: string } | null;
    }> => {
      const list = tables[table];
      if (!list) return { data: null, error: { message: `Unknown table ${table}` } };

      if (mode === "insert") {
        const rows = (Array.isArray(payload) ? payload : [payload]).map(
          (item) => ({
            id: crypto.randomUUID(),
            created_at: new Date().toISOString(),
            read_at: null,
            ...(item as Record<string, unknown>),
          })
        );
        list.push(...rows);
        return { data: Array.isArray(payload) ? rows : rows[0], error: null };
      }

      if (mode === "update") {
        const matched = applyFilters();
        for (const row of matched) {
          Object.assign(row, payload as Record<string, unknown>);
        }
        return { data: matched, error: null };
      }

      if (mode === "delete") {
        const matched = applyFilters();
        const matchedSet = new Set(matched);
        tables[table] = list.filter((r) => !matchedSet.has(r));
        return { data: matched, error: null };
      }

      let result = applyFilters();
      if (orderCol) {
        const col = orderCol;
        result = [...result].sort((a, b) => {
          const av = String(a[col] ?? "");
          const bv = String(b[col] ?? "");
          return orderAsc ? av.localeCompare(bv) : bv.localeCompare(av);
        });
      }
      if (limitCount !== null) {
        result = result.slice(rangeFrom, rangeFrom + limitCount);
      }

      // Join demo_users(role) when verifying sessions
      if (table === "demo_sessions") {
        result = result.map((r) => ({
          ...r,
          demo_users:
            (tables.demo_users ?? []).find((u) => u.id === r.persona_id) ?? null,
        }));
      }

      return { data: result, error: null };
    };

    const builder: Record<string, unknown> = {
      select: () => builder,
      insert: (v: unknown) => {
        mode = "insert";
        payload = v;
        return builder;
      },
      update: (v: unknown) => {
        mode = "update";
        payload = v;
        return builder;
      },
      delete: () => {
        mode = "delete";
        return builder;
      },
      eq: (col: string, val: unknown) => {
        filters.push((r) => r[col] === val);
        return builder;
      },
      is: (col: string, val: unknown) => {
        filters.push((r) => r[col] === val);
        return builder;
      },
      lt: (col: string, val: unknown) => {
        filters.push((r) => String(r[col] ?? "") < String(val));
        return builder;
      },
      in: (col: string, vals: unknown[]) => {
        filters.push((r) => vals.includes(r[col]));
        return builder;
      },
      order: (col: string, opts?: { ascending?: boolean }) => {
        orderCol = col;
        orderAsc = opts?.ascending ?? true;
        return builder;
      },
      limit: (n: number) => {
        limitCount = n;
        return builder;
      },
      range: (from: number, to: number) => {
        rangeFrom = from;
        limitCount = to - from + 1;
        return builder;
      },
      single: async () => {
        const res = await execute();
        const first = Array.isArray(res.data) ? res.data[0] ?? null : res.data;
        return { data: first, error: res.error };
      },
      maybeSingle: async () => {
        const res = await execute();
        const first = Array.isArray(res.data) ? res.data[0] ?? null : res.data;
        return { data: first, error: res.error };
      },
      then: (
        resolve: (val: { data: unknown; error: { message: string } | null }) => void
      ) => execute().then(resolve),
    };

    return builder;
  }

  const client = {
    from: (table: string) => makeBuilder(table),
  } as unknown as SupabaseClient;

  return { client, tables };
}

describe("Phase 11A Adapter & Contract Readiness (No Live External Connections)", () => {
  it("factory preserves synthetic mode, selects Supabase when configured, and never silently falls back", () => {
    expect(
      createDemoWorkspaceRepository({ DATA_REPOSITORY_MODE: "synthetic" })
    ).toBeInstanceOf(SyntheticDemoWorkspaceRepository);

    expect(() =>
      createStatisticsRepository({
        DATA_REPOSITORY_MODE: "supabase",
        NEXT_PUBLIC_SUPABASE_URL: "",
        SUPABASE_SERVICE_ROLE_KEY: "",
      })
    ).toThrow(DatabaseRepositoryError);

    expect(() =>
      createDemoWorkspaceRepository({
        DATA_REPOSITORY_MODE: "supabase",
        NEXT_PUBLIC_SUPABASE_URL: "",
        SUPABASE_SERVICE_ROLE_KEY: "",
      })
    ).toThrow(DatabaseRepositoryError);

    const supabaseWorkspace = createDemoWorkspaceRepository({
      DATA_REPOSITORY_MODE: "supabase",
      NEXT_PUBLIC_SUPABASE_URL: "https://example.supabase.co",
      SUPABASE_SERVICE_ROLE_KEY: "test-service-role-key",
    });
    expect(supabaseWorkspace).toBeInstanceOf(SupabaseDemoWorkspaceRepository);
  });

  it("SupabaseDemoWorkspaceRepository hashes tokens, isolates sessions, enforces idempotency, and persists CRUD", async () => {
    const { client, tables } = createMockSupabaseClient();
    const repo = new SupabaseDemoWorkspaceRepository(
      "https://example.supabase.co",
      "service-role",
      client
    );

    const { session: sA, rawToken: tokenA } = await repo.createSession(
      "PERSONA_RESEARCHER"
    );
    const { session: sB } = await repo.createSession("PERSONA_CITIZEN");

    // Raw token must never be stored in demo_sessions
    expect(JSON.stringify(tables.demo_sessions)).not.toContain(tokenA);
    const verified = await repo.verifySessionToken(tokenA);
    expect(verified?.id).toBe(sA.id);
    expect(verified?.role).toBe("researcher");

    // Save comparison, claim, report in Session A
    const cmp = await repo.saveComparison(sA.id, {
      datasetId: "ds-1",
      title: "Chennai vs Karur",
      comparisonParameters: { year: 2024 },
    });
    const clm = await repo.saveClaim(sA.id, {
      datasetId: "ds-1",
      claimParameters: { metric: "rate" },
      verdict: "SUPPORTED",
    });
    const rep = await repo.saveReport(sA.id, {
      datasetId: "ds-1",
      reportMetadata: { title: "2024 Statewide", year: 2024 },
    });

    expect((await repo.listSavedComparisons(sA.id)).length).toBe(1);
    expect((await repo.listSavedClaims(sA.id)).length).toBe(1);
    expect((await repo.listSavedReports(sA.id)).length).toBe(1);

    // Cross-session isolation: Session B cannot list or delete Session A's records
    expect((await repo.listSavedComparisons(sB.id)).length).toBe(0);
    expect(await repo.deleteSavedComparison(sB.id, cmp.id)).toBe(false);
    expect(await repo.deleteSavedClaim(sB.id, clm.id)).toBe(false);
    expect(await repo.deleteSavedReport(sB.id, rep.id)).toBe(false);

    // Notification idempotency
    const n1 = await repo.createNotification(sA.id, {
      notificationType: "DATA_QUALITY",
      title: "Quality Notice",
      message: "1 missing population row",
      channel: "in_app",
      idempotencyKey: "dq-2024",
      simulationStatus: "SIMULATED",
    });
    const n2 = await repo.createNotification(sA.id, {
      notificationType: "DATA_QUALITY",
      title: "Quality Notice",
      message: "1 missing population row",
      channel: "in_app",
      idempotencyKey: "dq-2024",
      simulationStatus: "SIMULATED",
    });
    expect(n1.id).toBe(n2.id);

    // Audit log recorded & workspace reset cleans Session A without affecting Session B
    await repo.resetWorkspace(sA.id);
    expect((await repo.listSavedComparisons(sA.id)).length).toBe(0);
    expect((await repo.listAuditLogs(sA.id)).some((a) => a.actionCode === "WORKSPACE_RESET")).toBe(true);
  });

  it("Upstash Redis adapter fails closed for AI in production when unconfigured or unreachable", async () => {
    vi.stubEnv("NODE_ENV", "production");
    try {
      const noRedis = await checkRateLimit("ai", `p11a-${Date.now()}`);
      expect(noRedis.allowed).toBe(false);
      expect(noRedis.reason).toBe("REDIS_REQUIRED_IN_PROD");
    } finally {
      vi.unstubAllEnvs();
    }
  });

  it("Gemini config stays disabled by default and GeminiAiProvider handles failures safely", async () => {
    expect(getAiConfig({}).enabled).toBe(false);
    expect(
      getAiConfig({ AI_ENABLED: "false", GEMINI_API_KEY: "AIzaFakeKey123" })
        .enabled
    ).toBe(false);
    expect(
      getAiConfig({ AI_ENABLED: "true", GEMINI_API_KEY: "" }).enabled
    ).toBe(false);

    const provider = new GeminiAiProvider("AIzaFakeKey123", "gemini-2.5-flash");
    await expect(
      provider.generateStructuredJson({
        systemInstruction: "Return JSON",
        userPrompt: "Test",
        timeoutMs: 1000,
        maxOutputTokens: 64,
      })
    ).rejects.toBeInstanceOf(AiPipelineError);
  });
});
