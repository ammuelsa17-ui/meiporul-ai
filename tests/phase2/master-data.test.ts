import { describe, expect, it } from "vitest";
import { CRIME_CATEGORIES } from "@/data/categories";
import { DEMO_PERSONAS } from "@/data/demo-personas";
import { TAMIL_NADU_DISTRICTS } from "@/data/districts";
import { GEOGRAPHIC_METADATA_MANIFEST } from "@/data/geo-manifest";
import { NOTIFICATION_TEMPLATES } from "@/data/notification-templates";

describe("Tamil Nadu Master Data & Demo Metadata", () => {
  it("contains exactly 38 unique Tamil Nadu districts with English and Tamil names", () => {
    expect(TAMIL_NADU_DISTRICTS).toHaveLength(38);

    const ids = new Set(TAMIL_NADU_DISTRICTS.map((d) => d.id));
    const codes = new Set(TAMIL_NADU_DISTRICTS.map((d) => d.districtCode));
    const namesEn = new Set(TAMIL_NADU_DISTRICTS.map((d) => d.nameEn));
    const namesTa = new Set(TAMIL_NADU_DISTRICTS.map((d) => d.nameTa));

    expect(ids.size).toBe(38);
    expect(codes.size).toBe(38);
    expect(namesEn.size).toBe(38);
    expect(namesTa.size).toBe(38);

    for (const d of TAMIL_NADU_DISTRICTS) {
      expect(d.districtCode).toMatch(/^TN-INT-\d{2}$/);
      expect(d.nameEn.trim().length).toBeGreaterThan(0);
      expect(d.nameTa.trim().length).toBeGreaterThan(0);
      expect(d.boundaryVersion).toBe(GEOGRAPHIC_METADATA_MANIFEST.boundaryVersion);
    }
  });

  it("defines 12 mutually exclusive demonstration crime categories", () => {
    expect(CRIME_CATEGORIES).toHaveLength(12);

    const codes = new Set(CRIME_CATEGORIES.map((c) => c.categoryCode));
    expect(codes.size).toBe(12);

    for (const c of CRIME_CATEGORIES) {
      expect(c.isDemoCategory).toBe(true);
      expect(c.nameEn.trim().length).toBeGreaterThan(0);
      expect(c.nameTa.trim().length).toBeGreaterThan(0);
      expect(c.inclusionRules.trim().length).toBeGreaterThan(0);
      expect(c.exclusionRules.trim().length).toBeGreaterThan(0);
    }

    const fraud = CRIME_CATEGORIES.find((c) => c.categoryCode === "CAT_FRAUD");
    const theft = CRIME_CATEGORIES.find((c) => c.categoryCode === "CAT_THEFT");
    expect(fraud?.exclusionRules.toLowerCase()).toContain("cyber");
    expect(theft?.exclusionRules.toLowerCase()).toContain("motor vehicle");
  });

  it("defines 4 fictional demo personas without real PII", () => {
    expect(DEMO_PERSONAS).toHaveLength(4);
    const roles = new Set(DEMO_PERSONAS.map((p) => p.role));
    expect(roles).toEqual(new Set(["citizen", "researcher", "journalist", "admin"]));

    for (const p of DEMO_PERSONAS) {
      expect(p.isFictional).toBe(true);
      expect(p.fictionalDisplayName.length).toBeGreaterThan(0);
    }
  });

  it("marks all notification templates as simulated and uses reserved .example domain", () => {
    expect(NOTIFICATION_TEMPLATES).toHaveLength(5);
    for (const tpl of NOTIFICATION_TEMPLATES) {
      expect(tpl.isSimulated).toBe(true);
      expect(tpl.subjectEn.length).toBeGreaterThan(0);
      expect(tpl.subjectTa.length).toBeGreaterThan(0);
    }

    const emailTpl = NOTIFICATION_TEMPLATES.find(
      (t) => t.channel === "email_preview"
    );
    expect(emailTpl?.templateContentEn).toContain("@meiporul.example");
  });
});
