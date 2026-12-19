import { NextRequest } from "next/server";
import { describe, expect, it } from "vitest";
import { GET as getAdminOverview } from "@/app/api/v1/demo/admin/overview/route";
import { POST as postAdminSimulate } from "@/app/api/v1/demo/admin/notifications/simulate/route";
import { POST as postAdminReset } from "@/app/api/v1/demo/admin/reset/route";
import { PATCH as patchPreferences } from "@/app/api/v1/demo/preferences/route";
import {
  DELETE as deleteSession,
  POST as postSession,
} from "@/app/api/v1/demo/session/route";
import { POST as postReadAll } from "@/app/api/v1/notifications/read-all/route";
import { GET as getNotifications } from "@/app/api/v1/notifications/route";
import {
  GET as getClaims,
  POST as postClaim,
} from "@/app/api/v1/workspace/claims/route";
import { DELETE as deleteComparison } from "@/app/api/v1/workspace/comparisons/[id]/route";
import {
  GET as getComparisons,
  POST as postComparison,
} from "@/app/api/v1/workspace/comparisons/route";
import { DEMO_SESSION_COOKIE } from "@/lib/auth/session";
import { CURATED_CLAIM_FIXTURES } from "@/lib/claims/claim-fixtures";

function extractCookie(res: Response): string {
  const setCookie = res.headers.get("set-cookie") ?? "";
  const match = setCookie.match(new RegExp(`${DEMO_SESSION_COOKIE}=([^;]+)`));
  return match?.[1] ?? "";
}

describe("Phase 8 Demo Auth, RBAC, CSRF & Cross-Session Isolation", () => {
  it("creates HttpOnly session cookie without exposing raw token, enforces private no-store, and revokes on logout", async () => {
    const loginRes = await postSession(
      new NextRequest("http://localhost:3000/api/v1/demo/session", {
        method: "POST",
        headers: { origin: "http://localhost:3000" },
        body: JSON.stringify({ personaCode: "PERSONA_CITIZEN" }),
      })
    );
    expect(loginRes.status).toBe(200);
    expect(loginRes.headers.get("cache-control")).toBe("private, no-store");

    const setCookie = loginRes.headers.get("set-cookie") ?? "";
    expect(setCookie.toLowerCase()).toContain("httponly");
    expect(setCookie.toLowerCase()).toContain("samesite=lax");

    const token = extractCookie(loginRes);
    expect(token.length).toBeGreaterThanOrEqual(32);

    const loginJson = await loginRes.json();
    expect(JSON.stringify(loginJson)).not.toContain(token);
    expect(loginJson.data.session.role).toBe("citizen");

    // Logout revokes server-side session
    const logoutRes = await deleteSession(
      new NextRequest("http://localhost:3000/api/v1/demo/session", {
        method: "DELETE",
        headers: {
          origin: "http://localhost:3000",
          cookie: `${DEMO_SESSION_COOKIE}=${token}`,
        },
      })
    );
    expect(logoutRes.status).toBe(200);

    const afterLogout = await getComparisons(
      new NextRequest("http://localhost:3000/api/v1/workspace/comparisons", {
        headers: { cookie: `${DEMO_SESSION_COOKIE}=${token}` },
      })
    );
    expect(afterLogout.status).toBe(401);
  });

  it("isolates two independent visitors using the SAME persona and blocks cross-session delete", async () => {
    const loginA = await postSession(
      new NextRequest("http://localhost:3000/api/v1/demo/session", {
        method: "POST",
        headers: { origin: "http://localhost:3000" },
        body: JSON.stringify({ personaCode: "PERSONA_CITIZEN" }),
      })
    );
    const tokenA = extractCookie(loginA);

    const loginB = await postSession(
      new NextRequest("http://localhost:3000/api/v1/demo/session", {
        method: "POST",
        headers: { origin: "http://localhost:3000" },
        body: JSON.stringify({ personaCode: "PERSONA_CITIZEN" }),
      })
    );
    const tokenB = extractCookie(loginB);
    expect(tokenA).not.toBe(tokenB);

    const saveRes = await postComparison(
      new NextRequest("http://localhost:3000/api/v1/workspace/comparisons", {
        method: "POST",
        headers: {
          origin: "http://localhost:3000",
          cookie: `${DEMO_SESSION_COOKIE}=${tokenA}`,
        },
        body: JSON.stringify({
          title: "Visitor A Private Comparison",
          districtAId: "10000000-0000-4000-8000-000000000003",
          districtBId: "10000000-0000-4000-8000-000000000012",
          yearA: 2024,
          yearB: 2024,
          categoryId: "ALL",
          metric: "rate",
          reversalDetected: true,
        }),
      })
    );
    expect(saveRes.status).toBe(201);
    const savedId = (await saveRes.json()).data.comparison.id;

    // Visitor B cannot see or delete Visitor A's comparison
    const listB = await getComparisons(
      new NextRequest("http://localhost:3000/api/v1/workspace/comparisons", {
        headers: { cookie: `${DEMO_SESSION_COOKIE}=${tokenB}` },
      })
    );
    expect((await listB.json()).data.comparisons).toHaveLength(0);

    const delByB = await deleteComparison(
      new NextRequest(`http://localhost:3000/api/v1/workspace/comparisons/${savedId}`, {
        method: "DELETE",
        headers: {
          origin: "http://localhost:3000",
          cookie: `${DEMO_SESSION_COOKIE}=${tokenB}`,
        },
      }),
      { params: Promise.resolve({ id: savedId }) }
    );
    expect(delByB.status).toBe(404);
  });

  it("enforces RBAC on admin endpoints, rejects CSRF cross-origin requests, and supports notifications/preferences", async () => {
    const citizenLogin = await postSession(
      new NextRequest("http://localhost:3000/api/v1/demo/session", {
        method: "POST",
        headers: { origin: "http://localhost:3000" },
        body: JSON.stringify({ personaCode: "PERSONA_CITIZEN" }),
      })
    );
    const citizenToken = extractCookie(citizenLogin);

    // Citizen denied admin overview
    const deniedAdmin = await getAdminOverview(
      new NextRequest("http://localhost:3000/api/v1/demo/admin/overview", {
        headers: { cookie: `${DEMO_SESSION_COOKIE}=${citizenToken}` },
      })
    );
    expect(deniedAdmin.status).toBe(403);

    // CSRF cross-origin rejected
    const csrfRes = await patchPreferences(
      new NextRequest("http://localhost:3000/api/v1/demo/preferences", {
        method: "PATCH",
        headers: {
          cookie: `${DEMO_SESSION_COOKIE}=${citizenToken}`,
          host: "localhost:3000",
          origin: "https://attacker.example",
        },
        body: JSON.stringify({ theme: "dark" }),
      })
    );
    expect(csrfRes.status).toBe(403);

    // Save claim & mark notifications read
    const claimRes = await postClaim(
      new NextRequest("http://localhost:3000/api/v1/workspace/claims", {
        method: "POST",
        headers: {
          origin: "http://localhost:3000",
          cookie: `${DEMO_SESSION_COOKIE}=${citizenToken}`,
        },
        body: JSON.stringify({
          claim: CURATED_CLAIM_FIXTURES.misleading,
          verdict: "MISLEADING",
          evidenceIds: ["ev_1234567890abcdef"],
        }),
      })
    );
    expect(claimRes.status).toBe(201);

    const listClaims = await getClaims(
      new NextRequest("http://localhost:3000/api/v1/workspace/claims", {
        headers: { cookie: `${DEMO_SESSION_COOKIE}=${citizenToken}` },
      })
    );
    expect((await listClaims.json()).data.claims).toHaveLength(1);

    const readAll = await postReadAll(
      new NextRequest("http://localhost:3000/api/v1/notifications/read-all", {
        method: "POST",
        headers: {
          origin: "http://localhost:3000",
          cookie: `${DEMO_SESSION_COOKIE}=${citizenToken}`,
        },
      })
    );
    expect(readAll.status).toBe(200);

    const notifAfter = await getNotifications(
      new NextRequest("http://localhost:3000/api/v1/notifications", {
        headers: { cookie: `${DEMO_SESSION_COOKIE}=${citizenToken}` },
      })
    );
    expect((await notifAfter.json()).data.unreadCount).toBe(0);

    // Admin persona succeeds on admin overview, simulate, and reset
    const adminLogin = await postSession(
      new NextRequest("http://localhost:3000/api/v1/demo/session", {
        method: "POST",
        headers: { origin: "http://localhost:3000" },
        body: JSON.stringify({ personaCode: "PERSONA_ADMIN" }),
      })
    );
    const adminToken = extractCookie(adminLogin);

    const adminOv = await getAdminOverview(
      new NextRequest("http://localhost:3000/api/v1/demo/admin/overview", {
        headers: { cookie: `${DEMO_SESSION_COOKIE}=${adminToken}` },
      })
    );
    expect(adminOv.status).toBe(200);

    const simRes = await postAdminSimulate(
      new NextRequest(
        "http://localhost:3000/api/v1/demo/admin/notifications/simulate",
        {
          method: "POST",
          headers: {
            origin: "http://localhost:3000",
            cookie: `${DEMO_SESSION_COOKIE}=${adminToken}`,
          },
          body: JSON.stringify({
            templateCode: "DATASET_UPDATED",
            channel: "email_preview",
            locale: "en",
          }),
        }
      )
    );
    expect(simRes.status).toBe(201);
    const simJson = await simRes.json();
    expect(simJson.data.notification.isSimulated).toBe(true);
    expect(simJson.data.notification.simulationStatus).toBe("PREVIEW_GENERATED");

    const resetRes = await postAdminReset(
      new NextRequest("http://localhost:3000/api/v1/demo/admin/reset", {
        method: "POST",
        headers: {
          origin: "http://localhost:3000",
          cookie: `${DEMO_SESSION_COOKIE}=${adminToken}`,
        },
      })
    );
    expect(resetRes.status).toBe(200);
  });
});
