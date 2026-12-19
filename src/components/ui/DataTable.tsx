import React from "react";
import { EmptyState } from "@/components/ui/States";

export interface ColumnDef<T> {
  key: string;
  header: string;
  align?: "left" | "right";
  render: (row: T) => React.ReactNode;
}

export function DataTable<T>({
  caption,
  columns,
  rows,
  rowKey,
  emptyTitle = "No records",
  emptyDescription = "No statistical records match the current filter.",
}: {
  caption: string;
  columns: readonly ColumnDef<T>[];
  rows: readonly T[];
  rowKey: (row: T) => string;
  emptyTitle?: string;
  emptyDescription?: string;
}) {
  if (rows.length === 0) {
    return <EmptyState title={emptyTitle} description={emptyDescription} />;
  }

  return (
    <div className="w-full overflow-x-auto rounded-[var(--radius-lg)] border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
      <table className="w-full border-collapse text-left text-sm">
        <caption className="sr-only">{caption}</caption>
        <thead>
          <tr className="border-b border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
            {columns.map((col) => (
              <th
                key={col.key}
                scope="col"
                className={
                  col.align === "right" ? "px-4 py-3 text-right" : "px-4 py-3"
                }
              >
                {col.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-[var(--border-subtle)]">
          {rows.map((row) => (
            <tr
              key={rowKey(row)}
              className="transition-colors hover:bg-[var(--bg-subtle)]/50"
            >
              {columns.map((col) => (
                <td
                  key={col.key}
                  className={
                    col.align === "right"
                      ? "px-4 py-3 text-right tabular-nums"
                      : "px-4 py-3"
                  }
                >
                  {col.render(row)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
