/**
 * Aggregate maintenance stats over a set of entries. Callers pass the
 * unfiltered ("both" statuses) list so "Total Entries" / "Total Cost"
 * mean total, not whatever tab happens to be selected. The average
 * is per entry (total / count) -- it was previously labelled
 * "Monthly Average" despite never involving months or dates.
 */
export function maintenanceStats(entries: { cost: string }[] | null | undefined): {
  count: number;
  total: number;
  averagePerEntry: number;
} {
  const list = entries ?? [];
  const count = list.length;
  let total = 0;
  for (const entry of list) {
    const cost = parseFloat(entry.cost);
    if (Number.isFinite(cost)) {
      total += cost;
    }
  }
  return { count, total, averagePerEntry: count > 0 ? total / count : 0 };
}
