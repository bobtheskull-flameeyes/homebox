/**
 * Three-state bulk tag editing.
 *
 * For a selection of items, every tag is in one of three states:
 *   - "all":  every selected item has the tag
 *   - "some": some, but not all, selected items have the tag
 *   - "none": no selected item has the tag
 *
 * Clicking a tag cycles its target state. A tag left at "some" (its
 * initial state) means "no change for this tag" — items keep whatever
 * they already have. Cycling a "some" tag goes some -> all -> none ->
 * some, so the original mixed state is always reachable again.
 */
export type TagState = "all" | "some" | "none";

export interface BulkTagRow {
  id: string;
  /** How many of the selected items currently have this tag. */
  count: number;
  initial: TagState;
  current: TagState;
}

export function initialBulkTagRows(items: { tags?: { id: string }[] | null }[], allTagIds: string[]): BulkTagRow[] {
  const counts = new Map<string, number>();
  for (const item of items) {
    for (const id of new Set((item.tags ?? []).map(t => t.id))) {
      counts.set(id, (counts.get(id) ?? 0) + 1);
    }
  }
  return allTagIds.map(id => {
    const count = counts.get(id) ?? 0;
    const initial: TagState = count === 0 ? "none" : count === items.length ? "all" : "some";
    return { id, count, initial, current: initial };
  });
}

export function cycleTagState(row: BulkTagRow): TagState {
  switch (row.current) {
    case "some":
      return "all";
    case "all":
      return "none";
    case "none":
      // Return to the original mixed state if there was one, otherwise
      // back to "all" (initial "all" -> "none" -> "all", and initial
      // "none" -> "all" -> "none" both work through this branch).
      return row.initial === "some" ? "some" : "all";
  }
}

export function bulkTagsDirty(rows: BulkTagRow[]): boolean {
  return rows.some(r => r.current !== r.initial);
}

/**
 * Compute one item's new tag ID set from the row targets: "all" adds,
 * "none" removes, "some" leaves the item's existing membership alone.
 */
export function applyBulkTagRows(itemTagIds: string[], rows: BulkTagRow[]): string[] {
  const result = new Set(itemTagIds);
  for (const row of rows) {
    if (row.current === "all") {
      result.add(row.id);
    } else if (row.current === "none") {
      result.delete(row.id);
    }
  }
  return Array.from(result);
}
