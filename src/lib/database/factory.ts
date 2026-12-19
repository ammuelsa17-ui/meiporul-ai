import type {
  CrimeStatisticsRepository,
  DemoWorkspaceRepository,
} from "@/lib/database/contracts";
import { DatabaseRepositoryError } from "@/lib/database/errors";
import { SupabaseStatisticsRepository } from "@/lib/database/supabase-repository";
import { SupabaseDemoWorkspaceRepository } from "@/lib/database/supabase-workspace-repository";
import {
  SyntheticDemoWorkspaceRepository,
  SyntheticStatisticsRepository,
} from "@/lib/database/synthetic-repository";
import { getServerEnv, validateSupabaseCredentials } from "@/lib/env";

const globalForRepos = globalThis as unknown as {
  __meiporulStatsRepo?: SyntheticStatisticsRepository;
  __meiporulWorkspaceRepo?: SyntheticDemoWorkspaceRepository;
};

export function createStatisticsRepository(
  envOverride?: Record<string, string | undefined>
): CrimeStatisticsRepository {
  const env = getServerEnv(envOverride);

  if (env.DATA_REPOSITORY_MODE === "supabase") {
    try {
      const creds = validateSupabaseCredentials(env);
      return new SupabaseStatisticsRepository(creds.url, creds.serviceRoleKey);
    } catch (err) {
      throw new DatabaseRepositoryError(
        "CONFIGURATION_ERROR",
        err instanceof Error ? err.message : "Invalid Supabase configuration.",
        500
      );
    }
  }

  if (!globalForRepos.__meiporulStatsRepo) {
    globalForRepos.__meiporulStatsRepo = new SyntheticStatisticsRepository();
  }
  return globalForRepos.__meiporulStatsRepo;
}

export function createDemoWorkspaceRepository(
  envOverride?: Record<string, string | undefined>
): DemoWorkspaceRepository {
  const env = getServerEnv(envOverride);

  if (env.DATA_REPOSITORY_MODE === "supabase") {
    try {
      const creds = validateSupabaseCredentials(env);
      return new SupabaseDemoWorkspaceRepository(
        creds.url,
        creds.serviceRoleKey
      );
    } catch (err) {
      throw new DatabaseRepositoryError(
        "CONFIGURATION_ERROR",
        err instanceof Error ? err.message : "Invalid Supabase configuration.",
        500
      );
    }
  }

  if (!globalForRepos.__meiporulWorkspaceRepo) {
    globalForRepos.__meiporulWorkspaceRepo =
      new SyntheticDemoWorkspaceRepository();
  }
  return globalForRepos.__meiporulWorkspaceRepo;
}
