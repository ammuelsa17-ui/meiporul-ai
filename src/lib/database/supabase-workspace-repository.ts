import crypto from "node:crypto";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type {
  DemoAuditLogRecord,
  DemoNotificationRecord,
  DemoWorkspaceRepository,
  SavedClaimRecord,
  SavedComparisonRecord,
  SavedReportRecord,
} from "@/lib/database/contracts";
import { DatabaseRepositoryError } from "@/lib/database/errors";
import type {
  DemoPersona,
  DemoPreferences,
  DemoRole,
  DemoSession,
  NotificationChannel,
  NotificationTemplate,
} from "@/types/domain";

const MAX_SAVED_COMPARISONS = 25;
const MAX_SAVED_CLAIMS = 25;
const MAX_SAVED_REPORTS = 25;
const MAX_NOTIFICATIONS = 50;
const MAX_AUDIT_LOGS = 100;

function hashToken(rawToken: string): string {
  return crypto.createHash("sha256").update(rawToken).digest("hex");
}

function mapDbRoleToDomain(role: string): DemoRole {
  switch (role) {
    case "researcher":
      return "researcher";
    case "journalist":
      return "journalist";
    case "admin":
      return "admin";
    case "citizen":
    default:
      return "citizen";
  }
}

interface PersonaRow {
  id: string;
  persona_code: string;
  fictional_display_name: string;
  role: string;
  avatar_reference: string;
  description: string;
  is_fictional: boolean;
}

interface SessionRow {
  id: string;
  persona_id: string;
  expires_at: string;
  created_at: string;
  demo_users?: { role: string } | Array<{ role: string }> | null;
}

interface PreferencesRow {
  session_id: string;
  locale: "en" | "ta";
  theme: "light" | "dark";
  default_year?: number;
  default_category?: string;
  default_metric?: "rate" | "cases";
  notification_preferences: Record<NotificationChannel, boolean>;
}

/**
 * Server-side Supabase PostgreSQL Demo Workspace Repository.
 * Enforces opaque SHA-256 session-token hashing, session-scoped ownership,
 * bounded record caps, and idempotent simulated notifications.
 * Never exposes service-role credentials to client code.
 */
export class SupabaseDemoWorkspaceRepository implements DemoWorkspaceRepository {
  private readonly client: SupabaseClient;

  constructor(
    supabaseUrl: string,
    serviceRoleKey: string,
    injectedClient?: SupabaseClient
  ) {
    this.client =
      injectedClient ??
      createClient(supabaseUrl, serviceRoleKey, {
        auth: {
          persistSession: false,
          autoRefreshToken: false,
        },
      });
  }

  private async requireActiveSession(sessionId: string): Promise<void> {
    const { data, error } = await this.client
      .from("demo_sessions")
      .select("id, expires_at")
      .eq("id", sessionId)
      .maybeSingle();

    if (error) {
      throw new DatabaseRepositoryError(
        "QUERY_FAILED",
        "Failed to verify demo session.",
        502
      );
    }

    if (!data) {
      throw new DatabaseRepositoryError(
        "UNAUTHORIZED_SESSION",
        "Demo session not found or expired.",
        401
      );
    }

    if (new Date((data as { expires_at: string }).expires_at).getTime() <= Date.now()) {
      await this.deleteSession(sessionId);
      throw new DatabaseRepositoryError(
        "SESSION_EXPIRED",
        "Demo session has expired.",
        401
      );
    }
  }

  private async enforceMaxRows(
    table: string,
    sessionId: string,
    maxRows: number
  ): Promise<void> {
    const { data, error } = await this.client
      .from(table)
      .select("id")
      .eq("session_id", sessionId)
      .order("created_at", { ascending: false })
      .range(maxRows, maxRows + 50);

    if (error || !data || data.length === 0) return;

    const idsToDelete = (data as Array<{ id: string }>).map((r) => r.id);
    await this.client
      .from(table)
      .delete()
      .eq("session_id", sessionId)
      .in("id", idsToDelete);
  }

  async listPersonas(): Promise<DemoPersona[]> {
    const { data, error } = await this.client
      .from("demo_users")
      .select(
        "id, persona_code, fictional_display_name, role, avatar_reference, description, is_fictional"
      )
      .eq("is_fictional", true)
      .order("persona_code", { ascending: true });

    if (error) {
      throw new DatabaseRepositoryError(
        "QUERY_FAILED",
        "Failed to fetch demo personas.",
        502
      );
    }

    const roleOrder: Record<DemoRole, number> = {
      citizen: 0,
      researcher: 1,
      journalist: 2,
      admin: 3,
    };

    return (data as PersonaRow[])
      .map((row) => ({
        id: row.id,
        personaCode: row.persona_code,
        fictionalDisplayName: row.fictional_display_name,
        role: mapDbRoleToDomain(row.role),
        avatarReference: row.avatar_reference,
        description: row.description,
        isFictional: true as const,
      }))
      .sort((a, b) => roleOrder[a.role] - roleOrder[b.role]);
  }

  async listNotificationTemplates(): Promise<NotificationTemplate[]> {
    const { data, error } = await this.client
      .from("notification_templates")
      .select(
        "id, channel, template_code, subject_en, subject_ta, template_content_en, template_content_ta, is_simulated"
      )
      .eq("is_simulated", true);

    if (error) {
      throw new DatabaseRepositoryError(
        "QUERY_FAILED",
        "Failed to fetch notification templates.",
        502
      );
    }

    return (
      data as Array<{
        id: string;
        channel: NotificationChannel;
        template_code: string;
        subject_en: string;
        subject_ta: string;
        template_content_en: string;
        template_content_ta: string;
      }>
    ).map((row) => ({
      id: row.id,
      channel: row.channel,
      templateCode: row.template_code,
      subjectEn: row.subject_en,
      subjectTa: row.subject_ta,
      templateContentEn: row.template_content_en,
      templateContentTa: row.template_content_ta,
      isSimulated: true,
    }));
  }

  async createSession(
    personaCode: string,
    ttlMinutes: number = 1440
  ): Promise<{ session: DemoSession; rawToken: string }> {
    const { data: personaData, error: personaErr } = await this.client
      .from("demo_users")
      .select("id, persona_code, fictional_display_name, role")
      .eq("persona_code", personaCode)
      .eq("is_fictional", true)
      .maybeSingle();

    if (personaErr) {
      throw new DatabaseRepositoryError(
        "QUERY_FAILED",
        "Failed to load demo persona.",
        502
      );
    }

    if (!personaData) {
      throw new DatabaseRepositoryError(
        "NOT_FOUND",
        `Unknown demo persona '${personaCode}'.`,
        404
      );
    }

    const persona = personaData as PersonaRow;
    const now = new Date();
    const expiresAt = new Date(now.getTime() + ttlMinutes * 60_000);
    const rawToken = crypto.randomBytes(32).toString("hex");
    const tokenHash = hashToken(rawToken);

    const { data: sessionData, error: sessionErr } = await this.client
      .from("demo_sessions")
      .insert({
        persona_id: persona.id,
        session_token_hash: tokenHash,
        expires_at: expiresAt.toISOString(),
        created_at: now.toISOString(),
      })
      .select("id, persona_id, expires_at, created_at")
      .single();

    if (sessionErr || !sessionData) {
      throw new DatabaseRepositoryError(
        "QUERY_FAILED",
        "Failed to initialize demo session.",
        502
      );
    }

    const row = sessionData as SessionRow;
    const domainRole = mapDbRoleToDomain(persona.role);

    const { error: prefErr } = await this.client.from("demo_preferences").insert({
      session_id: row.id,
      locale: "en",
      theme: "light",
      default_year: 2024,
      default_category: "ALL",
      default_metric: "rate",
      notification_preferences: {
        in_app: true,
        email_preview: false,
        sms_preview: false,
        push_preview: false,
      },
    });

    const [, , auditErr] = await Promise.all([
      (async () => {
        if (prefErr) {
          await this.deleteSession(row.id);
          throw new DatabaseRepositoryError(
            "QUERY_FAILED",
            "Failed to initialize session preferences.",
            502
          );
        }
      })(),
      this.client.from("demo_notifications").insert({
        session_id: row.id,
        notification_type: "SESSION_STARTED",
        title: `[Demo] Signed in as ${persona.fictional_display_name}`,
        message:
          "Isolated demo workspace initialized with synthetic dataset synth-tn-v1.0.0. Notifications are simulated.",
        channel: "in_app",
        idempotency_key: `session-start:${row.id}`,
        simulation_status: "SIMULATED",
        is_simulated: true,
      }),
      this.client.from("demo_audit_logs").insert({
        session_id: row.id,
        action_code: "SESSION_CREATED",
        status: "success",
        metadata: { role: domainRole, personaCode: persona.persona_code },
      }),
    ]);
    void auditErr;

    return {
      session: {
        id: row.id,
        personaId: row.persona_id,
        role: domainRole,
        createdAt: row.created_at,
        expiresAt: row.expires_at,
      },
      rawToken,
    };
  }

  async verifySessionToken(rawToken: string): Promise<DemoSession | null> {
    if (!rawToken) return null;
    const tokenHash = hashToken(rawToken);

    const { data, error } = await this.client
      .from("demo_sessions")
      .select("id, persona_id, expires_at, created_at, demo_users(role)")
      .eq("session_token_hash", tokenHash)
      .maybeSingle();

    if (error) {
      throw new DatabaseRepositoryError(
        "QUERY_FAILED",
        "Failed to verify session token.",
        502
      );
    }

    if (!data) return null;

    const row = data as SessionRow;
    if (new Date(row.expires_at).getTime() <= Date.now()) {
      await this.deleteSession(row.id);
      return null;
    }

    const joinedUser = Array.isArray(row.demo_users)
      ? row.demo_users[0]
      : row.demo_users;

    return {
      id: row.id,
      personaId: row.persona_id,
      role: mapDbRoleToDomain(joinedUser?.role ?? "citizen"),
      createdAt: row.created_at,
      expiresAt: row.expires_at,
    };
  }

  async deleteSession(sessionId: string): Promise<void> {
    const { error } = await this.client
      .from("demo_sessions")
      .delete()
      .eq("id", sessionId);

    if (error) {
      throw new DatabaseRepositoryError(
        "QUERY_FAILED",
        "Failed to delete demo session.",
        502
      );
    }
  }

  async getPreferences(sessionId: string): Promise<DemoPreferences> {
    await this.requireActiveSession(sessionId);

    const { data, error } = await this.client
      .from("demo_preferences")
      .select(
        "session_id, locale, theme, default_year, default_category, default_metric, notification_preferences"
      )
      .eq("session_id", sessionId)
      .maybeSingle();

    if (error) {
      throw new DatabaseRepositoryError(
        "QUERY_FAILED",
        "Failed to load session preferences.",
        502
      );
    }

    if (!data) {
      throw new DatabaseRepositoryError(
        "UNAUTHORIZED_SESSION",
        "Demo session preferences not found.",
        401
      );
    }

    const row = data as PreferencesRow;
    return {
      sessionId: row.session_id,
      locale: row.locale,
      theme: row.theme,
      defaultYear: row.default_year ?? 2024,
      defaultCategory: row.default_category ?? "ALL",
      defaultMetric: row.default_metric ?? "rate",
      notificationPreferences: row.notification_preferences,
    };
  }

  async updatePreferences(
    sessionId: string,
    patch: Partial<Omit<DemoPreferences, "sessionId">>
  ): Promise<DemoPreferences> {
    const current = await this.getPreferences(sessionId);
    const updated: DemoPreferences = {
      ...current,
      ...patch,
      sessionId,
      notificationPreferences: {
        ...current.notificationPreferences,
        ...(patch.notificationPreferences ?? {}),
      },
    };

    const { error } = await this.client
      .from("demo_preferences")
      .update({
        locale: updated.locale,
        theme: updated.theme,
        default_year: updated.defaultYear,
        default_category: updated.defaultCategory,
        default_metric: updated.defaultMetric,
        notification_preferences: updated.notificationPreferences,
        updated_at: new Date().toISOString(),
      })
      .eq("session_id", sessionId);

    if (error) {
      throw new DatabaseRepositoryError(
        "QUERY_FAILED",
        "Failed to update session preferences.",
        502
      );
    }

    await this.recordAuditLog(sessionId, {
      actionCode: "PREFERENCES_UPDATED",
      status: "success",
      metadata: { locale: updated.locale, theme: updated.theme },
    });

    return updated;
  }

  async listSavedComparisons(sessionId: string): Promise<SavedComparisonRecord[]> {
    await this.requireActiveSession(sessionId);

    const { data, error } = await this.client
      .from("saved_comparisons")
      .select("id, session_id, dataset_id, title, comparison_parameters, created_at")
      .eq("session_id", sessionId)
      .order("created_at", { ascending: false })
      .limit(MAX_SAVED_COMPARISONS);

    if (error) {
      throw new DatabaseRepositoryError(
        "QUERY_FAILED",
        "Failed to list saved comparisons.",
        502
      );
    }

    return (
      data as Array<{
        id: string;
        session_id: string;
        dataset_id: string;
        title: string;
        comparison_parameters: Record<string, unknown>;
        created_at: string;
      }>
    ).map((r) => ({
      id: r.id,
      sessionId: r.session_id,
      datasetId: r.dataset_id,
      title: r.title,
      comparisonParameters: r.comparison_parameters,
      createdAt: r.created_at,
    }));
  }

  async saveComparison(
    sessionId: string,
    input: Omit<SavedComparisonRecord, "id" | "sessionId" | "createdAt">
  ): Promise<SavedComparisonRecord> {
    await this.requireActiveSession(sessionId);

    const { data, error } = await this.client
      .from("saved_comparisons")
      .insert({
        session_id: sessionId,
        dataset_id: input.datasetId,
        title: input.title,
        comparison_parameters: input.comparisonParameters,
      })
      .select("id, session_id, dataset_id, title, comparison_parameters, created_at")
      .single();

    if (error || !data) {
      throw new DatabaseRepositoryError(
        "QUERY_FAILED",
        "Failed to save comparison.",
        502
      );
    }

    const row = data as {
      id: string;
      session_id: string;
      dataset_id: string;
      title: string;
      comparison_parameters: Record<string, unknown>;
      created_at: string;
    };

    const record: SavedComparisonRecord = {
      id: row.id,
      sessionId: row.session_id,
      datasetId: row.dataset_id,
      title: row.title,
      comparisonParameters: row.comparison_parameters,
      createdAt: row.created_at,
    };

    await Promise.all([
      this.enforceMaxRows("saved_comparisons", sessionId, MAX_SAVED_COMPARISONS),
      this.client.from("demo_audit_logs").insert({
        session_id: sessionId,
        action_code: "COMPARISON_SAVED",
        status: "success",
        metadata: { title: input.title },
      }),
      this.client.from("demo_notifications").insert({
        session_id: sessionId,
        notification_type: "COMPARISON_SAVED",
        title: `Saved comparison: ${input.title}`,
        message: "Your statistical comparison is stored in this demo workspace.",
        channel: "in_app",
        idempotency_key: `cmp:${record.id}`,
        simulation_status: "SIMULATED",
        is_simulated: true,
      }),
    ]);

    return record;
  }

  async deleteSavedComparison(
    sessionId: string,
    comparisonId: string
  ): Promise<boolean> {
    await this.requireActiveSession(sessionId);

    const { data, error } = await this.client
      .from("saved_comparisons")
      .delete()
      .eq("id", comparisonId)
      .eq("session_id", sessionId)
      .select("id");

    if (error) {
      throw new DatabaseRepositoryError(
        "QUERY_FAILED",
        "Failed to delete saved comparison.",
        502
      );
    }

    const deleted = (data?.length ?? 0) > 0;
    if (deleted) {
      await this.recordAuditLog(sessionId, {
        actionCode: "COMPARISON_DELETED",
        status: "success",
        metadata: { comparisonId },
      });
    }
    return deleted;
  }

  async listSavedClaims(sessionId: string): Promise<SavedClaimRecord[]> {
    await this.requireActiveSession(sessionId);

    const { data, error } = await this.client
      .from("saved_claims")
      .select("id, session_id, dataset_id, claim_parameters, verdict, created_at")
      .eq("session_id", sessionId)
      .order("created_at", { ascending: false })
      .limit(MAX_SAVED_CLAIMS);

    if (error) {
      throw new DatabaseRepositoryError(
        "QUERY_FAILED",
        "Failed to list saved claims.",
        502
      );
    }

    return (
      data as Array<{
        id: string;
        session_id: string;
        dataset_id: string;
        claim_parameters: Record<string, unknown>;
        verdict: SavedClaimRecord["verdict"];
        created_at: string;
      }>
    ).map((r) => ({
      id: r.id,
      sessionId: r.session_id,
      datasetId: r.dataset_id,
      claimParameters: r.claim_parameters,
      verdict: r.verdict,
      createdAt: r.created_at,
    }));
  }

  async saveClaim(
    sessionId: string,
    input: Omit<SavedClaimRecord, "id" | "sessionId" | "createdAt">
  ): Promise<SavedClaimRecord> {
    await this.requireActiveSession(sessionId);

    const { data, error } = await this.client
      .from("saved_claims")
      .insert({
        session_id: sessionId,
        dataset_id: input.datasetId,
        claim_parameters: input.claimParameters,
        verdict: input.verdict,
      })
      .select("id, session_id, dataset_id, claim_parameters, verdict, created_at")
      .single();

    if (error || !data) {
      throw new DatabaseRepositoryError(
        "QUERY_FAILED",
        "Failed to save claim validation.",
        502
      );
    }

    await this.enforceMaxRows("saved_claims", sessionId, MAX_SAVED_CLAIMS);

    const row = data as {
      id: string;
      session_id: string;
      dataset_id: string;
      claim_parameters: Record<string, unknown>;
      verdict: SavedClaimRecord["verdict"];
      created_at: string;
    };

    const record: SavedClaimRecord = {
      id: row.id,
      sessionId: row.session_id,
      datasetId: row.dataset_id,
      claimParameters: row.claim_parameters,
      verdict: row.verdict,
      createdAt: row.created_at,
    };

    await Promise.all([
      this.client.from("demo_audit_logs").insert({
        session_id: sessionId,
        action_code: "CLAIM_SAVED",
        status: "success",
        metadata: { verdict: input.verdict },
      }),
      this.client.from("demo_notifications").insert({
        session_id: sessionId,
        notification_type: "CLAIM_SAVED",
        title: `Saved claim verdict: ${input.verdict}`,
        message: "Structured claim parameters and verdict stored in workspace.",
        channel: "in_app",
        idempotency_key: `clm:${record.id}`,
        simulation_status: "SIMULATED",
        is_simulated: true,
      }),
    ]);

    return record;
  }

  async deleteSavedClaim(sessionId: string, claimId: string): Promise<boolean> {
    await this.requireActiveSession(sessionId);

    const { data, error } = await this.client
      .from("saved_claims")
      .delete()
      .eq("id", claimId)
      .eq("session_id", sessionId)
      .select("id");

    if (error) {
      throw new DatabaseRepositoryError(
        "QUERY_FAILED",
        "Failed to delete saved claim.",
        502
      );
    }

    const deleted = (data?.length ?? 0) > 0;
    if (deleted) {
      await this.recordAuditLog(sessionId, {
        actionCode: "CLAIM_DELETED",
        status: "success",
        metadata: { claimId },
      });
    }
    return deleted;
  }

  async listSavedReports(sessionId: string): Promise<SavedReportRecord[]> {
    await this.requireActiveSession(sessionId);

    const { data, error } = await this.client
      .from("saved_reports")
      .select("id, session_id, dataset_id, report_metadata, created_at")
      .eq("session_id", sessionId)
      .order("created_at", { ascending: false })
      .limit(MAX_SAVED_REPORTS);

    if (error) {
      throw new DatabaseRepositoryError(
        "QUERY_FAILED",
        "Failed to list saved reports.",
        502
      );
    }

    return (
      data as Array<{
        id: string;
        session_id: string;
        dataset_id: string;
        report_metadata: Record<string, unknown>;
        created_at: string;
      }>
    ).map((r) => ({
      id: r.id,
      sessionId: r.session_id,
      datasetId: r.dataset_id,
      reportMetadata: r.report_metadata,
      createdAt: r.created_at,
    }));
  }

  async saveReport(
    sessionId: string,
    input: Omit<SavedReportRecord, "id" | "sessionId" | "createdAt">
  ): Promise<SavedReportRecord> {
    await this.requireActiveSession(sessionId);

    const { data, error } = await this.client
      .from("saved_reports")
      .insert({
        session_id: sessionId,
        dataset_id: input.datasetId,
        report_metadata: input.reportMetadata,
      })
      .select("id, session_id, dataset_id, report_metadata, created_at")
      .single();

    if (error || !data) {
      throw new DatabaseRepositoryError(
        "QUERY_FAILED",
        "Failed to save report.",
        502
      );
    }

    await this.enforceMaxRows("saved_reports", sessionId, MAX_SAVED_REPORTS);

    const row = data as {
      id: string;
      session_id: string;
      dataset_id: string;
      report_metadata: Record<string, unknown>;
      created_at: string;
    };

    const record: SavedReportRecord = {
      id: row.id,
      sessionId: row.session_id,
      datasetId: row.dataset_id,
      reportMetadata: row.report_metadata,
      createdAt: row.created_at,
    };

    await Promise.all([
      this.client.from("demo_audit_logs").insert({
        session_id: sessionId,
        action_code: "REPORT_GENERATED",
        status: "success",
        metadata: {
          title: String(input.reportMetadata.title ?? "Statistical Report"),
        },
      }),
      this.client.from("demo_notifications").insert({
        session_id: sessionId,
        notification_type: "REPORT_GENERATED",
        title: `Report saved: ${String(input.reportMetadata.title ?? "Statistical Report")}`,
        message: "Verified synthetic report metadata saved to your demo workspace.",
        channel: "in_app",
        idempotency_key: `rep:${record.id}`,
        simulation_status: "SIMULATED",
        is_simulated: true,
      }),
    ]);

    return record;
  }

  async deleteSavedReport(sessionId: string, reportId: string): Promise<boolean> {
    await this.requireActiveSession(sessionId);

    const { data, error } = await this.client
      .from("saved_reports")
      .delete()
      .eq("id", reportId)
      .eq("session_id", sessionId)
      .select("id");

    if (error) {
      throw new DatabaseRepositoryError(
        "QUERY_FAILED",
        "Failed to delete saved report.",
        502
      );
    }

    const deleted = (data?.length ?? 0) > 0;
    if (deleted) {
      await this.recordAuditLog(sessionId, {
        actionCode: "REPORT_DELETED",
        status: "success",
        metadata: { reportId },
      });
    }
    return deleted;
  }

  async listNotifications(sessionId: string): Promise<DemoNotificationRecord[]> {
    await this.requireActiveSession(sessionId);

    const { data, error } = await this.client
      .from("demo_notifications")
      .select(
        "id, session_id, notification_type, title, message, channel, idempotency_key, simulation_status, is_simulated, read_at, created_at"
      )
      .eq("session_id", sessionId)
      .order("created_at", { ascending: false })
      .limit(MAX_NOTIFICATIONS);

    if (error) {
      throw new DatabaseRepositoryError(
        "QUERY_FAILED",
        "Failed to list notifications.",
        502
      );
    }

    return (
      data as Array<{
        id: string;
        session_id: string;
        notification_type: string;
        title: string;
        message: string;
        channel: NotificationChannel;
        idempotency_key: string | null;
        simulation_status: "SIMULATED" | "PREVIEW_GENERATED";
        read_at: string | null;
        created_at: string;
      }>
    ).map((r) => ({
      id: r.id,
      sessionId: r.session_id,
      notificationType: r.notification_type,
      title: r.title,
      message: r.message,
      channel: r.channel,
      idempotencyKey: r.idempotency_key ?? undefined,
      simulationStatus: r.simulation_status ?? "SIMULATED",
      isSimulated: true,
      readAt: r.read_at,
      createdAt: r.created_at,
    }));
  }

  async createNotification(
    sessionId: string,
    input: Omit<
      DemoNotificationRecord,
      "id" | "sessionId" | "readAt" | "createdAt" | "isSimulated"
    >
  ): Promise<DemoNotificationRecord> {
    await this.requireActiveSession(sessionId);

    if (input.idempotencyKey) {
      const { data: existing } = await this.client
        .from("demo_notifications")
        .select(
          "id, session_id, notification_type, title, message, channel, idempotency_key, simulation_status, read_at, created_at"
        )
        .eq("session_id", sessionId)
        .eq("idempotency_key", input.idempotencyKey)
        .maybeSingle();

      if (existing) {
        const r = existing as {
          id: string;
          session_id: string;
          notification_type: string;
          title: string;
          message: string;
          channel: NotificationChannel;
          idempotency_key: string | null;
          simulation_status: "SIMULATED" | "PREVIEW_GENERATED";
          read_at: string | null;
          created_at: string;
        };
        return {
          id: r.id,
          sessionId: r.session_id,
          notificationType: r.notification_type,
          title: r.title,
          message: r.message,
          channel: r.channel,
          idempotencyKey: r.idempotency_key ?? undefined,
          simulationStatus: r.simulation_status ?? "SIMULATED",
          isSimulated: true,
          readAt: r.read_at,
          createdAt: r.created_at,
        };
      }
    }

    const { data, error } = await this.client
      .from("demo_notifications")
      .insert({
        session_id: sessionId,
        notification_type: input.notificationType,
        title: input.title,
        message: input.message,
        channel: input.channel,
        idempotency_key: input.idempotencyKey ?? null,
        simulation_status: input.simulationStatus,
        is_simulated: true,
      })
      .select(
        "id, session_id, notification_type, title, message, channel, idempotency_key, simulation_status, read_at, created_at"
      )
      .single();

    if (error || !data) {
      throw new DatabaseRepositoryError(
        "QUERY_FAILED",
        "Failed to create notification.",
        502
      );
    }

    await this.enforceMaxRows("demo_notifications", sessionId, MAX_NOTIFICATIONS);

    const r = data as {
      id: string;
      session_id: string;
      notification_type: string;
      title: string;
      message: string;
      channel: NotificationChannel;
      idempotency_key: string | null;
      simulation_status: "SIMULATED" | "PREVIEW_GENERATED";
      read_at: string | null;
      created_at: string;
    };

    return {
      id: r.id,
      sessionId: r.session_id,
      notificationType: r.notification_type,
      title: r.title,
      message: r.message,
      channel: r.channel,
      idempotencyKey: r.idempotency_key ?? undefined,
      simulationStatus: r.simulation_status ?? "SIMULATED",
      isSimulated: true,
      readAt: r.read_at,
      createdAt: r.created_at,
    };
  }

  async markNotificationRead(
    sessionId: string,
    notificationId: string
  ): Promise<boolean> {
    await this.requireActiveSession(sessionId);

    const { data, error } = await this.client
      .from("demo_notifications")
      .update({ read_at: new Date().toISOString() })
      .eq("id", notificationId)
      .eq("session_id", sessionId)
      .select("id");

    if (error) {
      throw new DatabaseRepositoryError(
        "QUERY_FAILED",
        "Failed to mark notification read.",
        502
      );
    }

    return (data?.length ?? 0) > 0;
  }

  async markAllNotificationsRead(sessionId: string): Promise<number> {
    await this.requireActiveSession(sessionId);

    const { data, error } = await this.client
      .from("demo_notifications")
      .update({ read_at: new Date().toISOString() })
      .eq("session_id", sessionId)
      .is("read_at", null)
      .select("id");

    if (error) {
      throw new DatabaseRepositoryError(
        "QUERY_FAILED",
        "Failed to mark notifications read.",
        502
      );
    }

    return data?.length ?? 0;
  }

  async deleteNotification(
    sessionId: string,
    notificationId: string
  ): Promise<boolean> {
    await this.requireActiveSession(sessionId);

    const { data, error } = await this.client
      .from("demo_notifications")
      .delete()
      .eq("id", notificationId)
      .eq("session_id", sessionId)
      .select("id");

    if (error) {
      throw new DatabaseRepositoryError(
        "QUERY_FAILED",
        "Failed to delete notification.",
        502
      );
    }

    return (data?.length ?? 0) > 0;
  }

  async recordAuditLog(
    sessionId: string,
    input: Omit<DemoAuditLogRecord, "id" | "sessionId" | "createdAt">
  ): Promise<void> {
    await this.requireActiveSession(sessionId);

    const { error } = await this.client.from("demo_audit_logs").insert({
      session_id: sessionId,
      action_code: input.actionCode,
      status: input.status,
      metadata: input.metadata,
    });

    if (error) {
      throw new DatabaseRepositoryError(
        "QUERY_FAILED",
        "Failed to record audit log.",
        502
      );
    }

    await this.enforceMaxRows("demo_audit_logs", sessionId, MAX_AUDIT_LOGS);
  }

  async listAuditLogs(sessionId: string): Promise<DemoAuditLogRecord[]> {
    await this.requireActiveSession(sessionId);

    const { data, error } = await this.client
      .from("demo_audit_logs")
      .select("id, session_id, action_code, status, metadata, created_at")
      .eq("session_id", sessionId)
      .order("created_at", { ascending: false })
      .limit(MAX_AUDIT_LOGS);

    if (error) {
      throw new DatabaseRepositoryError(
        "QUERY_FAILED",
        "Failed to list audit logs.",
        502
      );
    }

    return (
      data as Array<{
        id: string;
        session_id: string;
        action_code: string;
        status: DemoAuditLogRecord["status"];
        metadata: Record<string, string | number | boolean | null>;
        created_at: string;
      }>
    ).map((r) => ({
      id: r.id,
      sessionId: r.session_id,
      actionCode: r.action_code,
      status: r.status,
      metadata: r.metadata,
      createdAt: r.created_at,
    }));
  }

  async resetWorkspace(sessionId: string): Promise<void> {
    await this.requireActiveSession(sessionId);

    await Promise.all([
      this.client.from("saved_comparisons").delete().eq("session_id", sessionId),
      this.client.from("saved_claims").delete().eq("session_id", sessionId),
      this.client.from("saved_reports").delete().eq("session_id", sessionId),
      this.client.from("demo_notifications").delete().eq("session_id", sessionId),
    ]);

    await this.recordAuditLog(sessionId, {
      actionCode: "WORKSPACE_RESET",
      status: "success",
      metadata: { scope: "session" },
    });
  }

  async cleanupExpiredSessions(): Promise<number> {
    const { data, error } = await this.client
      .from("demo_sessions")
      .delete()
      .lt("expires_at", new Date().toISOString())
      .select("id");

    if (error) {
      throw new DatabaseRepositoryError(
        "QUERY_FAILED",
        "Failed to clean up expired demo sessions.",
        502
      );
    }

    return data?.length ?? 0;
  }
}
