import type {
  CrimeCategory,
  CrimeStatisticRecord,
  DataQualityIssue,
  DataStatus,
  DatasetMetadata,
  DemoPersona,
  District,
  NotificationChannel,
  NotificationTemplate,
  PopulationRecord,
} from "@/types/domain";

export interface DistrictRow {
  id: string;
  district_code: string;
  name_en: string;
  name_ta: string;
  boundary_version: string;
  administrative_region: string | null;
  provenance: string;
}

export interface CrimeCategoryRow {
  id: string;
  category_code: string;
  name_en: string;
  name_ta: string;
  description: string;
  inclusion_rules: string;
  exclusion_rules: string;
  is_demo_category: boolean;
}

export interface DatasetRow {
  id: string;
  version: string;
  name: string;
  is_synthetic: boolean;
  source: string;
  license: string;
  methodology: string;
  random_seed: string;
  created_at: string;
}

export interface PopulationRecordRow {
  id: string;
  district_id: string;
  dataset_id: string;
  year: number;
  population: number | null;
  data_status: DataStatus;
}

export interface CrimeStatisticRow {
  id: string;
  district_id: string;
  category_id: string;
  dataset_id: string;
  year: number;
  registered_cases: number | null;
  data_status: DataStatus;
}

export interface DataQualityIssueRow {
  id: string;
  dataset_id: string;
  issue_type: string;
  severity: "error" | "warning" | "info";
  affected_record_reference: string;
  description: string;
  status: "open" | "acknowledged" | "resolved";
}

export interface DemoPersonaRow {
  id: string;
  persona_code: string;
  fictional_display_name: string;
  role: "citizen" | "researcher" | "journalist" | "admin";
  avatar_reference: string;
  description: string;
  is_fictional: boolean;
}

export interface NotificationTemplateRow {
  id: string;
  channel: NotificationChannel;
  template_code: string;
  subject_en: string;
  subject_ta: string;
  template_content_en: string;
  template_content_ta: string;
  is_simulated: boolean;
}

export function mapDistrictRow(row: DistrictRow): District {
  return {
    id: row.id,
    districtCode: row.district_code,
    nameEn: row.name_en,
    nameTa: row.name_ta,
    boundaryVersion: row.boundary_version,
    administrativeRegion: row.administrative_region ?? "Unspecified",
    provenance: row.provenance,
  };
}

export function mapCategoryRow(row: CrimeCategoryRow): CrimeCategory {
  return {
    id: row.id,
    categoryCode: row.category_code,
    nameEn: row.name_en,
    nameTa: row.name_ta,
    description: row.description,
    inclusionRules: row.inclusion_rules,
    exclusionRules: row.exclusion_rules,
    isDemoCategory: true,
  };
}

export function mapDatasetRow(row: DatasetRow): DatasetMetadata {
  return {
    id: row.id,
    version: row.version,
    name: row.name,
    isSynthetic: true,
    source: row.source,
    license: row.license,
    methodology: row.methodology,
    randomSeed: row.random_seed,
    createdAt: row.created_at,
  };
}

export function mapPopulationRow(row: PopulationRecordRow): PopulationRecord {
  return {
    id: row.id,
    districtId: row.district_id,
    datasetId: row.dataset_id,
    year: row.year,
    population: row.population,
    dataStatus: row.data_status,
  };
}

export function mapCrimeStatisticRow(
  row: CrimeStatisticRow
): CrimeStatisticRecord {
  return {
    id: row.id,
    districtId: row.district_id,
    categoryId: row.category_id,
    datasetId: row.dataset_id,
    year: row.year,
    registeredCases: row.registered_cases,
    dataStatus: row.data_status,
  };
}

export function mapQualityIssueRow(row: DataQualityIssueRow): DataQualityIssue {
  return {
    id: row.id,
    datasetId: row.dataset_id,
    issueType: row.issue_type,
    severity: row.severity,
    affectedRecordReference: row.affected_record_reference,
    description: row.description,
    status: row.status,
  };
}

export function mapDemoPersonaRow(row: DemoPersonaRow): DemoPersona {
  return {
    id: row.id,
    personaCode: row.persona_code,
    fictionalDisplayName: row.fictional_display_name,
    role: row.role,
    avatarReference: row.avatar_reference,
    description: row.description,
    isFictional: true,
  };
}

export function mapNotificationTemplateRow(
  row: NotificationTemplateRow
): NotificationTemplate {
  return {
    id: row.id,
    channel: row.channel,
    templateCode: row.template_code,
    subjectEn: row.subject_en,
    subjectTa: row.subject_ta,
    templateContentEn: row.template_content_en,
    templateContentTa: row.template_content_ta,
    isSimulated: true,
  };
}
