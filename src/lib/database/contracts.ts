import type {
  CrimeCategory,
  CrimeStatisticRecord,
  DataQualityIssue,
  DatasetMetadata,
  DemoPersona,
  DemoPreferences,
  DemoSession,
  District,
  NotificationChannel,
  NotificationTemplate,
  PopulationRecord,
} from "@/types/domain";

export interface StatisticalFilter {
  datasetVersion?: string;
  districtId?: string;
  districtIds?: string[];
  categoryId?: string;
  year?: number;
  years?: number[];
}

export interface CrimeStatisticsRepository {
  getDistricts(): Promise<District[]>;
  getDistrictById(id: string): Promise<District | null>;
  getCategories(): Promise<CrimeCategory[]>;
  getDatasets(): Promise<DatasetMetadata[]>;
  getActiveDataset(version?: string): Promise<DatasetMetadata>;
  getPopulationRecords(filter?: StatisticalFilter): Promise<PopulationRecord[]>;
  getCrimeStatistics(filter?: StatisticalFilter): Promise<CrimeStatisticRecord[]>;
  getDataQualityIssues(datasetId: string): Promise<DataQualityIssue[]>;
}

export interface SavedComparisonRecord {
  id: string;
  sessionId: string;
  datasetId: string;
  title: string;
  comparisonParameters: Record<string, unknown>;
  createdAt: string;
}

export interface SavedClaimRecord {
  id: string;
  sessionId: string;
  datasetId: string;
  claimParameters: Record<string, unknown>;
  verdict:
    | "SUPPORTED"
    | "CONTRADICTED"
    | "MISLEADING"
    | "INSUFFICIENT_EVIDENCE"
    | "NOT_VERIFIABLE";
  createdAt: string;
}

export interface SavedReportRecord {
  id: string;
  sessionId: string;
  datasetId: string;
  reportMetadata: Record<string, unknown>;
  createdAt: string;
}

export interface DemoNotificationRecord {
  id: string;
  sessionId: string;
  notificationType: string;
  title: string;
  message: string;
  channel: NotificationChannel;
  idempotencyKey?: string;
  simulationStatus: "SIMULATED" | "PREVIEW_GENERATED";
  isSimulated: true;
  readAt: string | null;
  createdAt: string;
}

export interface DemoAuditLogRecord {
  id: string;
  sessionId: string;
  actionCode: string;
  status: "success" | "warning" | "denied" | "error";
  metadata: Record<string, string | number | boolean | null>;
  createdAt: string;
}

export interface DemoWorkspaceRepository {
  listPersonas(): Promise<DemoPersona[]>;
  listNotificationTemplates(): Promise<NotificationTemplate[]>;
  createSession(
    personaCode: string,
    ttlMinutes?: number
  ): Promise<{
    session: DemoSession;
    rawToken: string;
  }>;
  verifySessionToken(rawToken: string): Promise<DemoSession | null>;
  deleteSession(sessionId: string): Promise<void>;
  getPreferences(sessionId: string): Promise<DemoPreferences>;
  updatePreferences(
    sessionId: string,
    patch: Partial<Omit<DemoPreferences, "sessionId">>
  ): Promise<DemoPreferences>;
  listSavedComparisons(sessionId: string): Promise<SavedComparisonRecord[]>;
  saveComparison(
    sessionId: string,
    input: Omit<SavedComparisonRecord, "id" | "sessionId" | "createdAt">
  ): Promise<SavedComparisonRecord>;
  deleteSavedComparison(sessionId: string, comparisonId: string): Promise<boolean>;
  listSavedClaims(sessionId: string): Promise<SavedClaimRecord[]>;
  saveClaim(
    sessionId: string,
    input: Omit<SavedClaimRecord, "id" | "sessionId" | "createdAt">
  ): Promise<SavedClaimRecord>;
  deleteSavedClaim(sessionId: string, claimId: string): Promise<boolean>;
  listSavedReports(sessionId: string): Promise<SavedReportRecord[]>;
  saveReport(
    sessionId: string,
    input: Omit<SavedReportRecord, "id" | "sessionId" | "createdAt">
  ): Promise<SavedReportRecord>;
  deleteSavedReport(sessionId: string, reportId: string): Promise<boolean>;
  listNotifications(sessionId: string): Promise<DemoNotificationRecord[]>;
  createNotification(
    sessionId: string,
    input: Omit<
      DemoNotificationRecord,
      "id" | "sessionId" | "readAt" | "createdAt" | "isSimulated"
    >
  ): Promise<DemoNotificationRecord>;
  markNotificationRead(
    sessionId: string,
    notificationId: string
  ): Promise<boolean>;
  markAllNotificationsRead(sessionId: string): Promise<number>;
  deleteNotification(
    sessionId: string,
    notificationId: string
  ): Promise<boolean>;
  recordAuditLog(
    sessionId: string,
    input: Omit<DemoAuditLogRecord, "id" | "sessionId" | "createdAt">
  ): Promise<void>;
  listAuditLogs(sessionId: string): Promise<DemoAuditLogRecord[]>;
  resetWorkspace(sessionId: string): Promise<void>;
  cleanupExpiredSessions(): Promise<number>;
}
