import { describe, expect, test } from "vitest";
import { applyBulkTagRows, bulkTagsDirty, cycleTagState, initialBulkTagRows, type BulkTagRow } from "./bulk-tags";

const items = [{ tags: [{ id: "a" }, { id: "b" }] }, { tags: [{ id: "a" }] }, { tags: [] }];

describe("initialBulkTagRows", () => {
  test("classifies all/some/none with counts", () => {
    const rows = initialBulkTagRows(items, ["a", "b", "c"]);
    expect(rows).toEqual([
      { id: "a", count: 2, initial: "some", current: "some" },
      { id: "b", count: 1, initial: "some", current: "some" },
      { id: "c", count: 0, initial: "none", current: "none" },
    ]);
    const allRows = initialBulkTagRows([{ tags: [{ id: "a" }] }], ["a"]);
    expect(allRows[0]).toMatchObject({ count: 1, initial: "all", current: "all" });
  });

  test("handles items without tags", () => {
    expect(initialBulkTagRows([{ tags: null }, {}], ["a"])[0]).toMatchObject({ count: 0, initial: "none" });
  });
});

describe("cycleTagState", () => {
  test("some cycles all -> none -> back to some", () => {
    const row: BulkTagRow = { id: "a", count: 1, initial: "some", current: "some" };
    row.current = cycleTagState(row);
    expect(row.current).toBe("all");
    row.current = cycleTagState(row);
    expect(row.current).toBe("none");
    row.current = cycleTagState(row);
    expect(row.current).toBe("some");
  });

  test("all and none toggle between each other", () => {
    const all: BulkTagRow = { id: "a", count: 2, initial: "all", current: "all" };
    all.current = cycleTagState(all);
    expect(all.current).toBe("none");
    all.current = cycleTagState(all);
    expect(all.current).toBe("all");

    const none: BulkTagRow = { id: "b", count: 0, initial: "none", current: "none" };
    none.current = cycleTagState(none);
    expect(none.current).toBe("all");
    none.current = cycleTagState(none);
    expect(none.current).toBe("none");
  });
});

describe("applyBulkTagRows", () => {
  test("all adds, none removes, some leaves membership alone", () => {
    const rows = initialBulkTagRows(items, ["a", "b", "c"]);
    rows[0]!.current = "all"; // a: add to everyone
    rows[1]!.current = "none"; // b: remove from everyone
    // c stays "none" (initial) — no-op; also verify an untouched "some":
    const untouched = initialBulkTagRows(items, ["a"]);
    expect(applyBulkTagRows(["a"], untouched)).toEqual(["a"]);
    expect(applyBulkTagRows([], untouched)).toEqual([]);

    expect(applyBulkTagRows(["b"], rows).sort()).toEqual(["a"]);
    expect(applyBulkTagRows(["a", "b"], rows).sort()).toEqual(["a"]);
    expect(applyBulkTagRows([], rows)).toEqual(["a"]);
  });

  test("dirty only when a row differs from its initial state", () => {
    const rows = initialBulkTagRows(items, ["a", "b"]);
    expect(bulkTagsDirty(rows)).toBe(false);
    rows[0]!.current = "all";
    expect(bulkTagsDirty(rows)).toBe(true);
  });
});
