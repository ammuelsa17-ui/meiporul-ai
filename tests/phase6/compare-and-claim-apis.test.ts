import { NextRequest } from "next/server";
import { describe, expect, it } from "vitest";
import { GET as getCompare } from "@/app/api/v1/compare/route";
import { POST as postValidateClaim } from "@/app/api/v1/validate-claim/route";
import { CURATED_CLAIM_FIXTURES } from "@/lib/claims";

const CHENNAI_ID = "10000000-0000-4000-8000-000000000003";
const KARUR_ID = "10000000-0000-4000-8000-000000000012";

describe("Phase 6 Comparison & Claim Validation APIs", () => {
  it("GET /api/v1/compare returns ranking reversal, trends, and evidence", async () => {
    const res = await getCompare(
      new NextRequest(
        `http://localhost:3000/api/v1/compare?districtA=${CHENNAI_ID}&districtB=${KARUR_ID}&year=2024&locale=en`
      )
    );
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.success).toBe(true);
    expect(json.meta.isSynthetic).toBe(true);
    expect(json.data.comparison.reversal.reversalDetected).toBe(true);
    expect(json.data.trends.districtA).toHaveLength(5);
    expect(json.data.trends.districtB).toHaveLength(5);
  });

  it("GET /api/v1/compare rejects invalid UUIDs and returns 404 for unknown district", async () => {
    const badRes = await getCompare(
      new NextRequest(
        `http://localhost:3000/api/v1/compare?districtA=invalid&districtB=${KARUR_ID}`
      )
    );
    expect(badRes.status).toBe(400);

    const notFoundRes = await getCompare(
      new NextRequest(
        `http://localhost:3000/api/v1/compare?districtA=10000000-0000-4000-8000-000000000099&districtB=${KARUR_ID}`
      )
    );
    expect(notFoundRes.status).toBe(404);
  });

  it("POST /api/v1/validate-claim evaluates all 5 curated verdicts accurately", async () => {
    const expectedVerdicts = {
      supported: "SUPPORTED",
      contradicted: "CONTRADICTED",
      misleading: "MISLEADING",
      insufficient: "INSUFFICIENT_EVIDENCE",
      unverifiableSafety: "NOT_VERIFIABLE",
    } as const;

    for (const [key, expected] of Object.entries(expectedVerdicts)) {
      const claim =
        CURATED_CLAIM_FIXTURES[key as keyof typeof CURATED_CLAIM_FIXTURES];
      const req = new NextRequest("http://localhost:3000/api/v1/validate-claim", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ claim, locale: "en" }),
      });
      const res = await postValidateClaim(req);
      expect(res.status).toBe(200);
      const json = await res.json();
      expect(json.data.result.verdict).toBe(expected);
      expect(json.meta.isSynthetic).toBe(true);
    }
  });

  it("POST /api/v1/validate-claim rejects oversized payloads, malformed JSON, and extra/invalid keys", async () => {
    const oversizedReq = new NextRequest(
      "http://localhost:3000/api/v1/validate-claim",
      {
        method: "POST",
        body: JSON.stringify({ claim: { pad: "x".repeat(20_000) } }),
      }
    );
    expect((await postValidateClaim(oversizedReq)).status).toBe(413);

    const badJsonReq = new NextRequest(
      "http://localhost:3000/api/v1/validate-claim",
      { method: "POST", body: "{not-json" }
    );
    expect((await postValidateClaim(badJsonReq)).status).toBe(400);

    const strictKeyReq = new NextRequest(
      "http://localhost:3000/api/v1/validate-claim",
      {
        method: "POST",
        body: JSON.stringify({
          claim: {
            ...CURATED_CLAIM_FIXTURES.supported,
            unexpectedField: "injection",
          },
          locale: "en",
        }),
      }
    );
    expect((await postValidateClaim(strictKeyReq)).status).toBe(400);
  });
});
