import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { apiError, apiSuccess } from "@/lib/api/response";
import { createStatisticsRepository } from "@/lib/database/factory";
import { buildVerifiedStatisticalReport } from "@/lib/reports/report-builder";

const ExportQuerySchema = z.object({
  scope: z
    .enum(["statewide_overview", "district_comparison"])
    .default("statewide_overview"),
  year: z.coerce.number().int().min(2021).max(2025).default(2024),
  category: z.union([z.literal("ALL"), z.string().uuid()]).default("ALL"),
  districtA: z.string().uuid().optional(),
  districtB: z.string().uuid().optional(),
  locale: z.enum(["en", "ta"]).default("en"),
  format: z.enum(["json", "csv"]).default("json"),
});

export async function GET(request: NextRequest) {
  try {
    const sp = request.nextUrl.searchParams;
    const query = ExportQuerySchema.parse({
      scope: sp.get("scope") ?? "statewide_overview",
      year: sp.get("year") ?? 2024,
      category: sp.get("category") ?? "ALL",
      districtA: sp.get("districtA") ?? undefined,
      districtB: sp.get("districtB") ?? undefined,
      locale: sp.get("locale") ?? "en",
      format: sp.get("format") ?? "json",
    });

    const repo = createStatisticsRepository();
    const report = await buildVerifiedStatisticalReport({
      repo,
      scope: query.scope,
      year: query.year,
      categoryId: query.category,
      districtAId: query.districtA,
      districtBId: query.districtB,
      locale: query.locale,
    });

    if (query.format === "csv") {
      return new NextResponse(report.csvContent, {
        status: 200,
        headers: {
          "Content-Type": "text/csv; charset=utf-8",
          "Content-Disposition": `attachment; filename="meiporul-${report.scope}-${report.year}.csv"`,
          "Cache-Control": "public, max-age=120",
          "X-Content-Type-Options": "nosniff",
        },
      });
    }

    return apiSuccess({
      data: { report },
      datasetVersion: report.datasetVersion,
      cacheControl: "public, max-age=120",
    });
  } catch (err) {
    return apiError(err);
  }
}
