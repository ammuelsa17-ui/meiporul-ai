import crypto from "node:crypto";
import { CRIME_CATEGORIES } from "@/data/categories";
import { DEMO_PERSONAS } from "@/data/demo-personas";
import { TAMIL_NADU_DISTRICTS } from "@/data/districts";
import syntheticDatasetJson from "@/data/generated/synthetic-dataset.json";
import { NOTIFICATION_TEMPLATES } from "@/data/notification-templates";
import type { GeneratedSyntheticDataset } from "@/data/seed-generator";
import type {
  CrimeStatisticsRepository,
  DemoAuditLogRecord,
  DemoNotificationRecord,
  DemoWorkspaceRepository,
  SavedClaimRecord,
  SavedComparisonRecord,
  SavedReportRecord,
  StatisticalFilter,
} from "@/lib/database/contracts";
import { DatabaseRepositoryError } from "@/lib/database/errors";
import type {
  CrimeCategory,
  CrimeStatisticRecord,
  DataQualityIssue,
  DatasetMetadata,
  DemoPersona,
  DemoPreferences,
  DemoSession,
  District,
  NotificationTemplate,
  PopulationRecord,
} from "@/types/domain";

const BUNDLED_DATASET = syntheticDatasetJson as GeneratedSyntheticDataset;

export const MAX_SAVED_COMPARISONS = 25;
export const MAX_SAVED_CLAIMS = 25;
export const MAX_NOTIFICATIONS = 50;

function hashToken(rawToken: string): string {
  return crypto.createHash("sha256").update(rawToken).digest("hex");
}

export class SyntheticStatisticsRepository
  implements CrimeStatisticsRepository
{
  private readonly districts: District[] = [...TAMIL_NADU_DISTRICTS];
  private readonly categories: CrimeCategory[] = [...CRIME_CATEGORIES];
  private readonly dataset: DatasetMetadata = BUNDLED_DATASET.dataset;
  private readonly populationRecords: PopulationRecord[] =
    BUNDLED_DATASET.populationRecords;
  private readonly crimeStatistics: CrimeStatisticRecord[] =
    BUNDLED_DATASET.crimeStatistics;
  private readonly qualityIssues: DataQualityIssue[] =
    BUNDLED_DATASET.dataQualityIssues;

  async getDistricts(): Promise<District[]> {
    return this.districts;
  }

  async getDistrictById(id: string): Promise<District | null> {
    return this.districts.find((d) => d.id === id) ?? null;
  }

  async getCategories(): Promise<CrimeCategory[]> {
    return this.categories;
  }

  async getDatasets(): Promise<DatasetMetadata[]> {
    return [this.dataset];
  }

  async getActiveDataset(version?: string): Promise<DatasetMetadata> {
    if (version && version !== this.dataset.version) {
      throw new DatabaseRepositoryError(
        "NOT_FOUND",
        `Dataset version '${version}' not found in synthetic repository.`,
        404
      );
    }
    return this.dataset;
  }

  async getPopulationRecords(
    filter: StatisticalFilter = {}
  ): Promise<PopulationRecord[]> {
    if (filter.datasetVersion && filter.datasetVersion !== this.dataset.version) {
      throw new DatabaseRepositoryError(
        "NOT_FOUND",
        `Dataset version '${filter.datasetVersion}' not found.`,
        404
      );
    }

    return this.populationRecords.filter((rec) => {
      if (filter.districtId && rec.districtId !== filter.districtId) return false;
      if (
        filter.districtIds &&
        filter.districtIds.length > 0 &&
        !filter.districtIds.includes(rec.districtId)
      ) {
        return false;
      }
      if (filter.year !== undefined && rec.year !== filter.year) return false;
      if (filter.years && filter.years.length > 0 && !filter.years.includes(rec.year)) {
        return false;
      }
      return true;
    });
  }

  async getCrimeStatistics(
    filter: StatisticalFilter = {}
  ): Promise<CrimeStatisticRecord[]> {
    if (filter.datasetVersion && filter.datasetVersion !== this.dataset.version) {
      throw new DatabaseRepositoryError(
        "NOT_FOUND",
        `Dataset version '${filter.datasetVersion}' not found.`,
        404
      );
    }

    return this.crimeStatistics.filter((rec) => {
      if (filter.districtId && rec.districtId !== filter.districtId) return false;
      if (
        filter.districtIds &&
        filter.districtIds.length > 0 &&
        !filter.districtIds.includes(rec.districtId)
      ) {
        return false;
      }
      if (filter.categoryId && rec.categoryId !== filter.categoryId) return false;
      if (filter.year !== undefined && rec.year !== filter.year) return false;
      if (filter.years && filter.years.length > 0 && !filter.years.includes(rec.year)) {
        return false;
      }
      return true;
    });
  }

  async getDataQualityIssues(datasetId: string): Promise<DataQualityIssue[]> {
    return this.qualityIssues.filter((issue) => issue.datasetId === datasetId);
  }
}

interface StoredSession {
  session: DemoSession;
  tokenHash: string;
}

export class SyntheticDemoWorkspaceRepository
  implements DemoWorkspaceRepository
{
  private readonly sessions = new Map<string, StoredSession>();
  private readonly tokenIndex = new Map<string, string>();
  private readonly preferences = new Map<string, DemoPreferences>();
  private readonly comparisons = new Map<string, SavedComparisonRecord[]>();
  private readonly claims = new Map<string, SavedClaimRecord[]>();
  private readonly reports = new Map<string, SavedReportRecord[]>();
  private readonly notifications = new Map<string, DemoNotificationRecord[]>();
  private readonly auditLogs = new Map<string, DemoAuditLogRecord[]>();

  private requireActiveSession(sessionId: string): void {
    const stored = this.sessions.get(sessionId);
    if (!stored) {
      throw new DatabaseRepositoryError(
        "UNAUTHORIZED_SESSION",
        "Demo session not found or expired.",
        401
      );
    }
    if (new Date(stored.session.expiresAt).getTime() <= Date.now()) {
      void this.deleteSession(sessionId);
      throw new DatabaseRepositoryError(
        "SESSION_EXPIRED",
        "Demo session has expired.",
        401
      );
    }
  }

  async listPersonas(): Promise<DemoPersona[]> {
    return [...DEMO_PERSONAS];
  }

  async listNotificationTemplates(): Promise<NotificationTemplate[]> {
    return [...NOTIFICATION_TEMPLATES];
  }

  async createSession(
    personaCode: string,
    ttlMinutes: number = 1440
  ): Promise<{ session: DemoSession; rawToken: string }> {
    const persona = DEMO_PERSONAS.find((p) => p.personaCode === personaCode);
    if (!persona) {
      throw new DatabaseRepositoryError(
        "NOT_FOUND",
        `Unknown demo persona '${personaCode}'.`,
        404
      );
    }

    const now = new Date();
    const expiresAt = new Date(now.getTime() + ttlMinutes * 60_000);
    const sessionId = crypto.randomUUID();
    const rawToken = crypto.randomBytes(32).toString("hex");
    const tokenHash = hashToken(rawToken);

    const session: DemoSession = {
      id: sessionId,
      personaId: persona.id,
      role: persona.role,
      createdAt: now.toISOString(),
      expiresAt: expiresAt.toISOString(),
    };

    this.sessions.set(sessionId, { session, tokenHash });
    this.tokenIndex.set(tokenHash, sessionId);
    this.preferences.set(sessionId, {
      sessionId,
      locale: "en",
      theme: "light",
      defaultYear: 2024,
      defaultCategory: "ALL",
      defaultMetric: "rate",
      notificationPreferences: {
        in_app: true,
        email_preview: false,
        sms_preview: false,
        push_preview: false,
      },
    });
    this.comparisons.set(sessionId, []);
    this.claims.set(sessionId, []);
    this.reports.set(sessionId, []);
    this.notifications.set(sessionId, [
      {
        id: crypto.randomUUID(),
        sessionId,
        notificationType: "SESSION_STARTED",
        title: `[Demo] Signed in as ${persona.fictionalDisplayName}`,
        message:
          "Isolated demo workspace initialized with synthetic dataset synth-tn-v1.0.0. Notifications are simulated.",
        channel: "in_app",
        idempotencyKey: `session-start:${sessionId}`,
        simulationStatus: "SIMULATED",
        isSimulated: true,
        readAt: null,
        createdAt: now.toISOString(),
      },
    ]);
    this.auditLogs.set(sessionId, [
      {
        id: crypto.randomUUID(),
        sessionId,
        actionCode: "SESSION_CREATED",
        status: "success",
        metadata: { role: persona.role, personaCode: persona.personaCode },
        createdAt: now.toISOString(),
      },
    ]);

    return { session, rawToken };
  }

  async verifySessionToken(rawToken: string): Promise<DemoSession | null> {
    if (!rawToken) return null;
    const tokenHash = hashToken(rawToken);
    const sessionId = this.tokenIndex.get(tokenHash);
    if (!sessionId) return null;

    const stored = this.sessions.get(sessionId);
    if (!stored) return null;

    if (new Date(stored.session.expiresAt).getTime() <= Date.now()) {
      await this.deleteSession(sessionId);
      return null;
    }

    return stored.session;
  }

  async deleteSession(sessionId: string): Promise<void> {
    const stored = this.sessions.get(sessionId);
    if (stored) {
      this.tokenIndex.delete(stored.tokenHash);
    }
    this.sessions.delete(sessionId);
    this.preferences.delete(sessionId);
    this.comparisons.delete(sessionId);
    this.claims.delete(sessionId);
    this.reports.delete(sessionId);
    this.notifications.delete(sessionId);
    this.auditLogs.delete(sessionId);
  }

  async getPreferences(sessionId: string): Promise<DemoPreferences> {
    this.requireActiveSession(sessionId);
    const prefs = this.preferences.get(sessionId);
    if (!prefs) {
      throw new DatabaseRepositoryError(
        "UNAUTHORIZED_SESSION",
        "Demo session preferences not found.",
        401
      );
    }
    return prefs;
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
    this.preferences.set(sessionId, updated);
    await this.recordAuditLog(sessionId, {
      actionCode: "PREFERENCES_UPDATED",
      status: "success",
      metadata: { locale: updated.locale, theme: updated.theme },
    });
    return updated;
  }

  async listSavedComparisons(
    sessionId: string
  ): Promise<SavedComparisonRecord[]> {
    this.requireActiveSession(sessionId);
    return [...(this.comparisons.get(sessionId) ?? [])];
  }

  async saveComparison(
    sessionId: string,
    input: Omit<SavedComparisonRecord, "id" | "sessionId" | "createdAt">
  ): Promise<SavedComparisonRecord> {
    this.requireActiveSession(sessionId);
    const existing = this.comparisons.get(sessionId) ?? [];
    if (existing.length >= MAX_SAVED_COMPARISONS) {
      throw new DatabaseRepositoryError(
        "VALIDATION_ERROR",
        `Maximum saved comparisons limit (${MAX_SAVED_COMPARISONS}) reached for this demo session.`,
        400
      );
    }
    const record: SavedComparisonRecord = {
      id: crypto.randomUUID(),
      sessionId,
      datasetId: input.datasetId,
      title: input.title,
      comparisonParameters: input.comparisonParameters,
      createdAt: new Date().toISOString(),
    };
    this.comparisons.set(sessionId, [record, ...existing]);
    await this.recordAuditLog(sessionId, {
      actionCode: "COMPARISON_SAVED",
      status: "success",
      metadata: { comparisonId: record.id },
    });
    return record;
  }

  async deleteSavedComparison(
    sessionId: string,
    comparisonId: string
  ): Promise<boolean> {
    this.requireActiveSession(sessionId);
    const existing = this.comparisons.get(sessionId) ?? [];
    const filtered = existing.filter((c) => c.id !== comparisonId);
    this.comparisons.set(sessionId, filtered);
    if (filtered.length < existing.length) {
      await this.recordAuditLog(sessionId, {
        actionCode: "COMPARISON_DELETED",
        status: "success",
        metadata: { comparisonId },
      });
      return true;
    }
    return false;
  }

  async listSavedClaims(sessionId: string): Promise<SavedClaimRecord[]> {
    this.requireActiveSession(sessionId);
    return [...(this.claims.get(sessionId) ?? [])];
  }

  async saveClaim(
    sessionId: string,
    input: Omit<SavedClaimRecord, "id" | "sessionId" | "createdAt">
  ): Promise<SavedClaimRecord> {
    this.requireActiveSession(sessionId);
    const existing = this.claims.get(sessionId) ?? [];
    if (existing.length >= MAX_SAVED_CLAIMS) {
      throw new DatabaseRepositoryError(
        "VALIDATION_ERROR",
        `Maximum saved claims limit (${MAX_SAVED_CLAIMS}) reached for this demo session.`,
        400
      );
    }
    const record: SavedClaimRecord = {
      id: crypto.randomUUID(),
      sessionId,
      datasetId: input.datasetId,
      claimParameters: input.claimParameters,
      verdict: input.verdict,
      createdAt: new Date().toISOString(),
    };
    this.claims.set(sessionId, [record, ...existing]);
    await this.recordAuditLog(sessionId, {
      actionCode: "CLAIM_SAVED",
      status: "success",
      metadata: { claimId: record.id, verdict: record.verdict },
    });
    return record;
  }

  async deleteSavedClaim(sessionId: string, claimId: string): Promise<boolean> {
    this.requireActiveSession(sessionId);
    const existing = this.claims.get(sessionId) ?? [];
    const filtered = existing.filter((c) => c.id !== claimId);
    this.claims.set(sessionId, filtered);
    if (filtered.length < existing.length) {
      await this.recordAuditLog(sessionId, {
        actionCode: "CLAIM_DELETED",
        status: "success",
        metadata: { claimId },
      });
      return true;
    }
    return false;
  }

  async listSavedReports(sessionId: string): Promise<SavedReportRecord[]> {
    this.requireActiveSession(sessionId);
    return [...(this.reports.get(sessionId) ?? [])];
  }

  async saveReport(
    sessionId: string,
    input: Omit<SavedReportRecord, "id" | "sessionId" | "createdAt">
  ): Promise<SavedReportRecord> {
    this.requireActiveSession(sessionId);
    const existing = this.reports.get(sessionId) ?? [];
    if (existing.length >= 25) {
      throw new DatabaseRepositoryError(
        "VALIDATION_ERROR",
        "Maximum saved reports limit (25) reached for this demo session.",
        400
      );
    }
    const record: SavedReportRecord = {
      id: crypto.randomUUID(),
      sessionId,
      datasetId: input.datasetId,
      reportMetadata: input.reportMetadata,
      createdAt: new Date().toISOString(),
    };
    this.reports.set(sessionId, [record, ...existing]);
    await this.recordAuditLog(sessionId, {
      actionCode: "REPORT_GENERATED",
      status: "success",
      metadata: { reportId: record.id },
    });
    await this.createNotification(sessionId, {
      notificationType: "REPORT_GENERATED",
      title: "[Demo] Statistical Report Saved",
      message: `Report '${String(input.reportMetadata.title ?? "Statistical Report")}' saved to your demo workspace.`,
      channel: "in_app",
      idempotencyKey: `report:${sessionId}:${record.id}`,
      simulationStatus: "SIMULATED",
    });
    return record;
  }

  async deleteSavedReport(
    sessionId: string,
    reportId: string
  ): Promise<boolean> {
    this.requireActiveSession(sessionId);
    const existing = this.reports.get(sessionId) ?? [];
    const filtered = existing.filter((r) => r.id !== reportId);
    this.reports.set(sessionId, filtered);
    return filtered.length < existing.length;
  }

  async listNotifications(sessionId: string): Promise<DemoNotificationRecord[]> {
    this.requireActiveSession(sessionId);
    return [...(this.notifications.get(sessionId) ?? [])];
  }

  async createNotification(
    sessionId: string,
    input: Omit<
      DemoNotificationRecord,
      "id" | "sessionId" | "readAt" | "createdAt" | "isSimulated"
    >
  ): Promise<DemoNotificationRecord> {
    this.requireActiveSession(sessionId);
    const existing = this.notifications.get(sessionId) ?? [];
    if (input.idempotencyKey) {
      const dup = existing.find(
        (n) => n.idempotencyKey === input.idempotencyKey
      );
      if (dup) return dup;
    }
    const record: DemoNotificationRecord = {
      id: crypto.randomUUID(),
      sessionId,
      notificationType: input.notificationType,
      title: input.title,
      message: input.message,
      channel: input.channel,
      idempotencyKey: input.idempotencyKey,
      simulationStatus: input.simulationStatus,
      isSimulated: true,
      readAt: null,
      createdAt: new Date().toISOString(),
    };
    const next = [record, ...existing].slice(0, MAX_NOTIFICATIONS);
    this.notifications.set(sessionId, next);
    return record;
  }

  async markNotificationRead(
    sessionId: string,
    notificationId: string
  ): Promise<boolean> {
    this.requireActiveSession(sessionId);
    const existing = this.notifications.get(sessionId) ?? [];
    let updated = false;
    const next = existing.map((n) => {
      if (n.id === notificationId && n.readAt === null) {
        updated = true;
        return { ...n, readAt: new Date().toISOString() };
      }
      return n;
    });
    this.notifications.set(sessionId, next);
    return updated;
  }

  async markAllNotificationsRead(sessionId: string): Promise<number> {
    this.requireActiveSession(sessionId);
    const existing = this.notifications.get(sessionId) ?? [];
    const now = new Date().toISOString();
    let count = 0;
    const next = existing.map((n) => {
      if (n.readAt === null) {
        count += 1;
        return { ...n, readAt: now };
      }
      return n;
    });
    this.notifications.set(sessionId, next);
    return count;
  }

  async deleteNotification(
    sessionId: string,
    notificationId: string
  ): Promise<boolean> {
    this.requireActiveSession(sessionId);
    const existing = this.notifications.get(sessionId) ?? [];
    const filtered = existing.filter((n) => n.id !== notificationId);
    this.notifications.set(sessionId, filtered);
    return filtered.length < existing.length;
  }

  async recordAuditLog(
    sessionId: string,
    input: Omit<DemoAuditLogRecord, "id" | "sessionId" | "createdAt">
  ): Promise<void> {
    if (!this.sessions.has(sessionId)) return;
    const existing = this.auditLogs.get(sessionId) ?? [];
    const entry: DemoAuditLogRecord = {
      id: crypto.randomUUID(),
      sessionId,
      actionCode: input.actionCode,
      status: input.status,
      metadata: input.metadata,
      createdAt: new Date().toISOString(),
    };
    this.auditLogs.set(sessionId, [entry, ...existing].slice(0, 100));
  }

  async listAuditLogs(sessionId: string): Promise<DemoAuditLogRecord[]> {
    this.requireActiveSession(sessionId);
    return [...(this.auditLogs.get(sessionId) ?? [])];
  }

  async resetWorkspace(sessionId: string): Promise<void> {
    this.requireActiveSession(sessionId);
    this.comparisons.set(sessionId, []);
    this.claims.set(sessionId, []);
    this.reports.set(sessionId, []);
    this.notifications.set(sessionId, []);
    await this.recordAuditLog(sessionId, {
      actionCode: "WORKSPACE_RESET",
      status: "success",
      metadata: {},
    });
  }

  async cleanupExpiredSessions(): Promise<number> {
    const now = Date.now();
    let removed = 0;
    for (const [sessionId, stored] of this.sessions.entries()) {
      if (new Date(stored.session.expiresAt).getTime() <= now) {
        await this.deleteSession(sessionId);
        removed += 1;
      }
    }
    return removed;
  }
}
