export type Locale = "en" | "ta";

export type DataStatus =
  | "valid"
  | "missing"
  | "invalid"
  | "incomplete_coverage";

export type DemoRole = "citizen" | "researcher" | "journalist" | "admin";

export type NotificationChannel =
  | "in_app"
  | "email_preview"
  | "sms_preview"
  | "push_preview";

export type IssueSeverity = "error" | "warning" | "info";

export interface ValidationIssue {
  code: string;
  severity: IssueSeverity;
  recordRef: string;
  messageKey: string;
  description?: string;
}

export interface District {
  id: string;
  districtCode: string;
  nameEn: string;
  nameTa: string;
  boundaryVersion: string;
  administrativeRegion: string;
  provenance: string;
}

export interface CrimeCategory {
  id: string;
  categoryCode: string;
  nameEn: string;
  nameTa: string;
  description: string;
  inclusionRules: string;
  exclusionRules: string;
  isDemoCategory: true;
}

export interface DatasetMetadata {
  id: string;
  version: string;
  name: string;
  isSynthetic: true;
  source: string;
  license: string;
  methodology: string;
  randomSeed: string;
  createdAt: string;
}

export interface PopulationRecord {
  id: string;
  districtId: string;
  datasetId: string;
  year: number;
  population: number | null;
  dataStatus: DataStatus;
}

export interface CrimeStatisticRecord {
  id: string;
  districtId: string;
  categoryId: string;
  datasetId: string;
  year: number;
  registeredCases: number | null;
  dataStatus: DataStatus;
}

export interface DataQualityIssue {
  id: string;
  datasetId: string;
  issueType: string;
  severity: IssueSeverity;
  affectedRecordReference: string;
  description: string;
  status: "open" | "acknowledged" | "resolved";
}

export interface DemoPersona {
  id: string;
  personaCode: string;
  fictionalDisplayName: string;
  role: DemoRole;
  avatarReference: string;
  description: string;
  isFictional: true;
}

export interface DemoSession {
  id: string;
  personaId: string;
  role: DemoRole;
  expiresAt: string;
  createdAt: string;
}

export interface DemoPreferences {
  sessionId: string;
  locale: Locale;
  theme: "light" | "dark";
  defaultYear: number;
  defaultCategory: string;
  defaultMetric: "rate" | "cases";
  notificationPreferences: Record<NotificationChannel, boolean>;
}

export interface NotificationTemplate {
  id: string;
  channel: NotificationChannel;
  templateCode: string;
  subjectEn: string;
  subjectTa: string;
  templateContentEn: string;
  templateContentTa: string;
  isSimulated: true;
}

export interface ApiResponse<T> {
  success: boolean;
  data: T | null;
  warnings: ValidationIssue[];
  error?: {
    code: string;
    message: string;
  };
  meta: {
    requestId: string;
    datasetVersion: string;
    isSynthetic: true;
    timestamp: string;
  };
}
