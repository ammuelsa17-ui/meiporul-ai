import { describe, expect, it } from "vitest";
import { DatabaseRepositoryError } from "@/lib/database/errors";
import { createStatisticsRepository } from "@/lib/database/factory";
import {
  SyntheticDemoWorkspaceRepository,
  SyntheticStatisticsRepository,
} from "@/lib/database/synthetic-repository";
import { getServerEnv } from "@/lib/env";

describe("Data Access Layer, Environment Validation & Session Isolation", () => {
  it("supports local synthetic repository mode without external credentials", async () => {
    const repo = createStatisticsRepository({
      NODE_ENV: "test",
      DATA_REPOSITORY_MODE: "synthetic",
    });
    expect(repo).toBeInstanceOf(SyntheticStatisticsRepository);

    const districts = await repo.getDistricts();
    expect(districts).toHaveLength(38);

    const categories = await repo.getCategories();
    expect(categories).toHaveLength(12);

    const chennai = districts.find((d) => d.districtCode === "TN-INT-03")!;
    const stats2024 = await repo.getCrimeStatistics({
      districtId: chennai.id,
      year: 2024,
    });
    expect(stats2024).toHaveLength(12);

    const pop2024 = await repo.getPopulationRecords({
      districtId: chennai.id,
      year: 2024,
    });
    expect(pop2024).toHaveLength(1);
  });

  it("fails explicitly when DATA_REPOSITORY_MODE=supabase lacks credentials", () => {
    expect(() =>
      createStatisticsRepository({
        NODE_ENV: "test",
        DATA_REPOSITORY_MODE: "supabase",
        NEXT_PUBLIC_SUPABASE_URL: "",
        SUPABASE_SERVICE_ROLE_KEY: "",
      })
    ).toThrowError(DatabaseRepositoryError);
  });

  it("validates environment variables strictly", () => {
    const env = getServerEnv({
      NODE_ENV: "development",
      DATA_REPOSITORY_MODE: "synthetic",
    });
    expect(env.DATA_REPOSITORY_MODE).toBe("synthetic");

    expect(() =>
      getServerEnv({
        NODE_ENV: "development",
        DATA_REPOSITORY_MODE: "invalid_mode",
      })
    ).toThrow();
  });

  it("enforces server-verified demo session tokens, expiration, and cross-session isolation", async () => {
    const workspace = new SyntheticDemoWorkspaceRepository();
    const { session: sessionA, rawToken: tokenA } =
      await workspace.createSession("PERSONA_CITIZEN", 60);
    const { session: sessionB, rawToken: tokenB } =
      await workspace.createSession("PERSONA_ADMIN", 60);

    expect(await workspace.verifySessionToken(tokenA)).toEqual(sessionA);
    expect(await workspace.verifySessionToken(tokenB)).toEqual(sessionB);
    expect(await workspace.verifySessionToken("forged-token")).toBeNull();

    await workspace.saveComparison(sessionA.id, {
      datasetId: "50000000-0000-4000-8000-000000000001",
      title: "Session A Comparison",
      comparisonParameters: { year: 2024 },
    });

    const listA = await workspace.listSavedComparisons(sessionA.id);
    const listB = await workspace.listSavedComparisons(sessionB.id);
    expect(listA).toHaveLength(1);
    expect(listB).toHaveLength(0);

    // Session B cannot delete Session A's comparison
    const deletedByB = await workspace.deleteSavedComparison(
      sessionB.id,
      listA[0]!.id
    );
    expect(deletedByB).toBe(false);
    expect(await workspace.listSavedComparisons(sessionA.id)).toHaveLength(1);

    // Expired session cleanup
    const { session: expiredSession, rawToken: expiredToken } =
      await workspace.createSession("PERSONA_RESEARCHER", -1);
    expect(await workspace.verifySessionToken(expiredToken)).toBeNull();
    expect(
      await workspace.listSavedComparisons(expiredSession.id).catch((e) => e)
    ).toBeInstanceOf(DatabaseRepositoryError);
  });
});
