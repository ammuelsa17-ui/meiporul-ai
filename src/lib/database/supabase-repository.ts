import crypto from "node:crypto";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { Redis } from "@upstash/redis";
import type {
  CrimeStatisticsRepository,
  StatisticalFilter,
} from "@/lib/database/contracts";
import { DatabaseRepositoryError } from "@/lib/database/errors";
import { getServerEnv } from "@/lib/env";
import {
  mapCategoryRow,
  mapCrimeStatisticRow,
  mapDatasetRow,
  mapDistrictRow,
  mapPopulationRow,
  mapQualityIssueRow,
  type CrimeCategoryRow,
  type CrimeStatisticRow,
  type DataQualityIssueRow,
  type DatasetRow,
  type DistrictRow,
  type PopulationRecordRow,
} from "@/lib/database/mappers";
import type {
  CrimeCategory,
  CrimeStatisticRecord,
  DataQualityIssue,
  DatasetMetadata,
  District,
  PopulationRecord,
} from "@/types/domain";

const DATASET_CACHE_TTL_SECONDS = 3600;
const DATASET_CACHE_MAX_MEMORY_ENTRIES = 64;

const memoryStatsCache = new Map<
  string,
  { data: CrimeStatisticRecord[]; expiresAt: number }
>();

let cachedStatsRedis: Redis | null = null;
function getStatsRedis(): Redis | null {
  const env = getServerEnv();
  if (!env.UPSTASH_REDIS_REST_URL || !env.UPSTASH_REDIS_REST_TOKEN) {
    return null;
  }
  if (!cachedStatsRedis) {
    cachedStatsRedis = new Redis({
      url: env.UPSTASH_REDIS_REST_URL,
      token: env.UPSTASH_REDIS_REST_TOKEN,
    });
  }
  return cachedStatsRedis;
}

function buildCrimeStatsCacheKey(
  datasetVersion: string,
  datasetId: string,
  filter: StatisticalFilter
): string {
  const normalized = {
    districtId: filter.districtId ?? null,
    districtIds: filter.districtIds ? [...filter.districtIds].sort() : null,
    categoryId: filter.categoryId ?? null,
    year: filter.year ?? null,
    years: filter.years ? [...filter.years].sort((a, b) => a - b) : null,
  };
  const hash = crypto
    .createHash("sha256")
    .update(JSON.stringify(normalized))
    .digest("hex")
    .slice(0, 16);
  return `meiporul:ds:${datasetVersion}:${datasetId}:crime:${hash}`;
}

/**
 * Server-side Supabase PostgreSQL repository adapter.
 * Uses parameterized PostgREST filters and NEVER silently falls back to synthetic data on failure.
 */
export class SupabaseStatisticsRepository implements CrimeStatisticsRepository {
  private readonly client: SupabaseClient;

  constructor(supabaseUrl: string, serviceRoleKey: string) {
    this.client = createClient(supabaseUrl, serviceRoleKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    });
  }

  async getDistricts(): Promise<District[]> {
    const { data, error } = await this.client
      .from("districts")
      .select(
        "id, district_code, name_en, name_ta, boundary_version, administrative_region, provenance"
      )
      .order("district_code", { ascending: true });

    if (error) {
      throw new DatabaseRepositoryError(
        "QUERY_FAILED",
        `Failed to fetch districts from PostgreSQL: ${error.message}`,
        502
      );
    }

    return (data as DistrictRow[]).map(mapDistrictRow);
  }

  async getDistrictById(id: string): Promise<District | null> {
    const { data, error } = await this.client
      .from("districts")
      .select(
        "id, district_code, name_en, name_ta, boundary_version, administrative_region, provenance"
      )
      .eq("id", id)
      .maybeSingle();

    if (error) {
      throw new DatabaseRepositoryError(
        "QUERY_FAILED",
        `Failed to fetch district '${id}': ${error.message}`,
        502
      );
    }

    return data ? mapDistrictRow(data as DistrictRow) : null;
  }

  async getCategories(): Promise<CrimeCategory[]> {
    const { data, error } = await this.client
      .from("crime_categories")
      .select(
        "id, category_code, name_en, name_ta, description, inclusion_rules, exclusion_rules, is_demo_category"
      )
      .order("category_code", { ascending: true });

    if (error) {
      throw new DatabaseRepositoryError(
        "QUERY_FAILED",
        `Failed to fetch crime categories: ${error.message}`,
        502
      );
    }

    return (data as CrimeCategoryRow[]).map(mapCategoryRow);
  }

  async getDatasets(): Promise<DatasetMetadata[]> {
    const { data, error } = await this.client
      .from("datasets")
      .select(
        "id, version, name, is_synthetic, source, license, methodology, random_seed, created_at"
      )
      .order("created_at", { ascending: false });

    if (error) {
      throw new DatabaseRepositoryError(
        "QUERY_FAILED",
        `Failed to fetch datasets: ${error.message}`,
        502
      );
    }

    return (data as DatasetRow[]).map(mapDatasetRow);
  }

  async getActiveDataset(version?: string): Promise<DatasetMetadata> {
    let query = this.client
      .from("datasets")
      .select(
        "id, version, name, is_synthetic, source, license, methodology, random_seed, created_at"
      );

    if (version) {
      query = query.eq("version", version);
    } else {
      query = query.order("created_at", { ascending: false }).limit(1);
    }

    const { data, error } = await query.maybeSingle();

    if (error) {
      throw new DatabaseRepositoryError(
        "QUERY_FAILED",
        `Failed to fetch dataset metadata: ${error.message}`,
        502
      );
    }
    if (!data) {
      throw new DatabaseRepositoryError(
        "NOT_FOUND",
        `Dataset${version ? ` '${version}'` : ""} not found.`,
        404
      );
    }

    return mapDatasetRow(data as DatasetRow);
  }

  async getPopulationRecords(
    filter: StatisticalFilter = {}
  ): Promise<PopulationRecord[]> {
    const dataset = await this.getActiveDataset(filter.datasetVersion);
    let query = this.client
      .from("population_records")
      .select("id, district_id, dataset_id, year, population, data_status")
      .eq("dataset_id", dataset.id);

    if (filter.districtId) {
      query = query.eq("district_id", filter.districtId);
    }
    if (filter.districtIds && filter.districtIds.length > 0) {
      query = query.in("district_id", filter.districtIds);
    }
    if (filter.year !== undefined) {
      query = query.eq("year", filter.year);
    }
    if (filter.years && filter.years.length > 0) {
      query = query.in("year", filter.years);
    }

    const { data, error } = await query;
    if (error) {
      throw new DatabaseRepositoryError(
        "QUERY_FAILED",
        `Failed to fetch population records: ${error.message}`,
        502
      );
    }

    return (data as PopulationRecordRow[]).map(mapPopulationRow);
  }

  async getCrimeStatistics(
    filter: StatisticalFilter = {}
  ): Promise<CrimeStatisticRecord[]> {
    const dataset = await this.getActiveDataset(filter.datasetVersion);
    const cacheKey = buildCrimeStatsCacheKey(dataset.version, dataset.id, filter);
    const now = Date.now();

    if (dataset.isSynthetic) {
      const memHit = memoryStatsCache.get(cacheKey);
      if (memHit && memHit.expiresAt > now) {
        return memHit.data;
      }

      const redis = getStatsRedis();
      if (redis) {
        try {
          const cached = await redis.get<CrimeStatisticRecord[]>(cacheKey);
          if (Array.isArray(cached)) {
            if (memoryStatsCache.size >= DATASET_CACHE_MAX_MEMORY_ENTRIES) {
              const oldest = memoryStatsCache.keys().next().value;
              if (oldest) memoryStatsCache.delete(oldest);
            }
            memoryStatsCache.set(cacheKey, {
              data: cached,
              expiresAt: now + DATASET_CACHE_TTL_SECONDS * 1000,
            });
            return cached;
          }
        } catch {
          // Graceful fallback to Supabase if Redis is unavailable
        }
      }
    }

    let query = this.client
      .from("crime_statistics")
      .select(
        "id, district_id, category_id, dataset_id, year, registered_cases, data_status"
      )
      .eq("dataset_id", dataset.id);

    if (filter.districtId) {
      query = query.eq("district_id", filter.districtId);
    }
    if (filter.districtIds && filter.districtIds.length > 0) {
      query = query.in("district_id", filter.districtIds);
    }
    if (filter.categoryId) {
      query = query.eq("category_id", filter.categoryId);
    }
    if (filter.year !== undefined) {
      query = query.eq("year", filter.year);
    }
    if (filter.years && filter.years.length > 0) {
      query = query.in("year", filter.years);
    }

    const { data, error } = await query;
    if (error) {
      throw new DatabaseRepositoryError(
        "QUERY_FAILED",
        `Failed to fetch crime statistics: ${error.message}`,
        502
      );
    }

    const mapped = (data as CrimeStatisticRow[]).map(mapCrimeStatisticRow);

    if (dataset.isSynthetic) {
      if (memoryStatsCache.size >= DATASET_CACHE_MAX_MEMORY_ENTRIES) {
        const oldest = memoryStatsCache.keys().next().value;
        if (oldest) memoryStatsCache.delete(oldest);
      }
      memoryStatsCache.set(cacheKey, {
        data: mapped,
        expiresAt: now + DATASET_CACHE_TTL_SECONDS * 1000,
      });

      const redis = getStatsRedis();
      if (redis) {
        try {
          await redis.set(cacheKey, mapped, { ex: DATASET_CACHE_TTL_SECONDS });
        } catch {
          // Graceful degradation if Redis write fails
        }
      }
    }

    return mapped;
  }

  async getDataQualityIssues(datasetId: string): Promise<DataQualityIssue[]> {
    const { data, error } = await this.client
      .from("data_quality_issues")
      .select(
        "id, dataset_id, issue_type, severity, affected_record_reference, description, status"
      )
      .eq("dataset_id", datasetId);

    if (error) {
      throw new DatabaseRepositoryError(
        "QUERY_FAILED",
        `Failed to fetch data quality issues: ${error.message}`,
        502
      );
    }

    return (data as DataQualityIssueRow[]).map(mapQualityIssueRow);
  }
}
