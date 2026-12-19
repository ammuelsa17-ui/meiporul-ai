import type { NextRequest } from "next/server";
import {
  requireDemoSession,
  type AuthenticatedDemoContext,
} from "@/lib/auth/session";
import { DatabaseRepositoryError } from "@/lib/database/errors";
import { createDemoWorkspaceRepository } from "@/lib/database/factory";
import type { DemoRole } from "@/types/domain";

export type RbacPermission =
  | "workspace:read"
  | "workspace:write"
  | "notifications:manage"
  | "admin:demo_console";

const ROLE_PERMISSIONS: Record<DemoRole, ReadonlySet<RbacPermission>> = {
  citizen: new Set(["workspace:read", "workspace:write", "notifications:manage"]),
  researcher: new Set(["workspace:read", "workspace:write", "notifications:manage"]),
  journalist: new Set(["workspace:read", "workspace:write", "notifications:manage"]),
  admin: new Set([
    "workspace:read",
    "workspace:write",
    "notifications:manage",
    "admin:demo_console",
  ]),
};

export function hasPermission(role: DemoRole, perm: RbacPermission): boolean {
  return ROLE_PERMISSIONS[role].has(perm);
}

export async function requireDemoRole(
  request: NextRequest,
  permission: RbacPermission
): Promise<AuthenticatedDemoContext> {
  const ctx = await requireDemoSession(request);
  if (!hasPermission(ctx.session.role, permission)) {
    const repo = createDemoWorkspaceRepository();
    await repo.recordAuditLog(ctx.session.id, {
      actionCode: "UNAUTHORIZED_ACCESS_DENIED",
      status: "denied",
      metadata: { role: ctx.session.role, permission },
    });
    throw new DatabaseRepositoryError(
      "UNAUTHORIZED_SESSION",
      `Role '${ctx.session.role}' is not authorized for '${permission}'.`,
      403
    );
  }
  return ctx;
}
