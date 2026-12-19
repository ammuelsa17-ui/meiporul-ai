import { NextRequest } from "next/server";
import { describe, expect, it } from "vitest";
import { POST as postSession } from "@/app/api/v1/demo/session/route";
import { GET as exportReport } from "@/app/api/v1/reports/export/route";
import { DELETE as deleteSavedReport } from "@/app/api/v1/workspace/reports/[id]/route";
import {
  GET as getSavedReports,
  POST as postSavedReport,
} from "@/app/api/v1/workspace/reports/route";
import { DEMO_SESSION_COOKIE } from "@/lib/auth/session";
import { createStatisticsRepository } from "@/lib/database/factory";
import {
  buildVerifiedStatisticalReport,
  sanitizeCsvCell,
  serializeToSafeCsv,
} from "@/lib/reports";

function extractCookie(res: Response): string {
  const setCookie = res.headers.get("set-cookie") ?? "";
  const match = setCookie.match(new RegExp(`${DEMO_SESSION_COOKIE}=([^;]+)`));
  return match?.[1] ?? "";
}

describe("Phase 9 Report Generation, CSV Formula Injection & Workspace Persistence", () => {
  it("neutralizes all dangerous CSV formula prefixes (=, +, -, @, tab, CR) and quotes safely", () => {
    expect(sanitizeCsvCell("=CMD|'/C calc'!A0")).toBe("'=CMD|'/C calc'!A0");
    expect(sanitizeCsvCell("+SUM(A1:A2)")).toBe("'+SUM(A1:A2)");
    expect(sanitizeCsvCell("-1+1")).toBe("'-1+1");
    expect(sanitizeCsvCell("@SUM(1,1)")).toBe("\"'@SUM(1,1)\"");
    expect(sanitizeCsvCell("\t=1+1")).toBe("'\t=1+1");
    expect(sanitizeCsvCell("\r=1+1")).toBe("\"'\\r=1+1\"".replace("\\r", "\r"));
    expect(sanitizeCsvCell(null)).toBe("Unavailable");
    expect(sanitizeCsvCell(undefined)).toBe("Unavailable");
    expect(sanitizeCsvCell(42)).toBe("42");

    const csv = serializeToSafeCsv({
      metadataRows: [["Dataset", "synth-tn-v1.0.0"]],
      headers: ["District", "Formula"],
      rows: [["Chennai", '=HYPERLINK("http://evil.invalid","Click")']],
    });
    expect(csv).toContain("\"'=HYPERLINK");
    expect(csv.endsWith("\r\n")).toBe(true);
  });

  it("builds verified statewide and district comparison reports from synth-tn-v1.0.0", async () => {
    const repo = createStatisticsRepository();
    const districts = await repo.getDistricts();

    const statewide = await buildVerifiedStatisticalReport({
      repo,
      scope: "statewide_overview",
      year: 2024,
      locale: "en",
    });

    expect(statewide.datasetVersion).toBe("synth-tn-v1.0.0");
    expect(statewide.isSynthetic).toBe(true);
    expect(statewide.rows.length).toBe(38);
    expect(statewide.evidence.length).toBeGreaterThan(0);
    expect(statewide.limitations.length).toBeGreaterThan(0);

    const comparison = await buildVerifiedStatisticalReport({
      repo,
      scope: "district_comparison",
      year: 2024,
      districtAId: districts[0]!.id,
      districtBId: districts[1]!.id,
      locale: "ta",
    });

    expect(comparison.scope).toBe("district_comparison");
    expect(comparison.rows.length).toBe(2);
    expect(comparison.csvContent).toContain("synth-tn-v1.0.0");
  });

  it("serves JSON and formula-safe CSV downloads from /api/v1/reports/export", async () => {
    const jsonRes = await exportReport(
      new NextRequest(
        "http://localhost:3000/api/v1/reports/export?scope=statewide_overview&year=2024&format=json"
      )
    );
    expect(jsonRes.status).toBe(200);
    const jsonPayload = await jsonRes.json();
    expect(jsonPayload.success).toBe(true);
    expect(jsonPayload.data.report.rows.length).toBe(38);

    const csvRes = await exportReport(
      new NextRequest(
        "http://localhost:3000/api/v1/reports/export?scope=statewide_overview&year=2024&format=csv"
      )
    );
    expect(csvRes.status).toBe(200);
    expect(csvRes.headers.get("content-type")).toContain("text/csv");
    expect(csvRes.headers.get("content-disposition")).toContain("attachment");
    expect(csvRes.headers.get("x-content-type-options")).toBe("nosniff");
    const csvBody = await csvRes.text();
    expect(csvBody).toContain("synth-tn-v1.0.0");
  });

  it("persists saved reports in session-isolated workspace and enforces CSRF + ownership", async () => {
    const loginARes = await postSession(
      new NextRequest("http://localhost:3000/api/v1/demo/session", {
        method: "POST",
        headers: { origin: "http://localhost:3000" },
        body: JSON.stringify({ personaCode: "PERSONA_RESEARCHER" }),
      })
    );
    const tokenA = extractCookie(loginARes);

    const loginBRes = await postSession(
      new NextRequest("http://localhost:3000/api/v1/demo/session", {
        method: "POST",
        headers: { origin: "http://localhost:3000" },
        body: JSON.stringify({ personaCode: "PERSONA_CITIZEN" }),
      })
    );
    const tokenB = extractCookie(loginBRes);

    // Cross-origin CSRF block
    const csrfBlocked = await postSavedReport(
      new NextRequest("http://localhost:3000/api/v1/workspace/reports", {
        method: "POST",
        headers: {
          origin: "https://evil.example",
          cookie: `${DEMO_SESSION_COOKIE}=${tokenA}`,
        },
        body: JSON.stringify({
          title: "Statewide 2024",
          scope: "statewide_overview",
          year: 2024,
        }),
      })
    );
    expect(csrfBlocked.status).toBe(403);

    // Save report for Session A
    const createRes = await postSavedReport(
      new NextRequest("http://localhost:3000/api/v1/workspace/reports", {
        method: "POST",
        headers: {
          origin: "http://localhost:3000",
          cookie: `${DEMO_SESSION_COOKIE}=${tokenA}`,
        },
        body: JSON.stringify({
          title: "Statewide 2024 Overview",
          scope: "statewide_overview",
          year: 2024,
          categoryId: "ALL",
          evidenceIds: ["EV-STATE-2024"],
        }),
      })
    );
    expect(createRes.status).toBe(201);
    expect(createRes.headers.get("cache-control")).toBe("private, no-store");
    const createdJson = await createRes.json();
    const reportId = createdJson.data.report.id as string;

    // Session A sees its report
    const listARes = await getSavedReports(
      new NextRequest("http://localhost:3000/api/v1/workspace/reports", {
        headers: { cookie: `${DEMO_SESSION_COOKIE}=${tokenA}` },
      })
    );
    expect(listARes.status).toBe(200);
    const listAJson = await listARes.json();
    expect(listAJson.data.reports.length).toBe(1);
    expect(listAJson.data.reportGenerationAvailable).toBe(true);

    // Session B cannot see or delete Session A's report
    const listBRes = await getSavedReports(
      new NextRequest("http://localhost:3000/api/v1/workspace/reports", {
        headers: { cookie: `${DEMO_SESSION_COOKIE}=${tokenB}` },
      })
    );
    const listBJson = await listBRes.json();
    expect(listBJson.data.reports.length).toBe(0);

    const deleteByB = await deleteSavedReport(
      new NextRequest(
        `http://localhost:3000/api/v1/workspace/reports/${reportId}`,
        {
          method: "DELETE",
          headers: {
            origin: "http://localhost:3000",
            cookie: `${DEMO_SESSION_COOKIE}=${tokenB}`,
          },
        }
      ),
      { params: Promise.resolve({ id: reportId }) }
    );
    expect(deleteByB.status).toBe(404);

    // Session A deletes its own report
    const deleteByA = await deleteSavedReport(
      new NextRequest(
        `http://localhost:3000/api/v1/workspace/reports/${reportId}`,
        {
          method: "DELETE",
          headers: {
            origin: "http://localhost:3000",
            cookie: `${DEMO_SESSION_COOKIE}=${tokenA}`,
          },
        }
      ),
      { params: Promise.resolve({ id: reportId }) }
    );
    expect(deleteByA.status).toBe(200);
  });
});
