import { describe, expect, test } from "vitest";
import { validateMaintenanceEntry } from "./validation";

const valid = { name: "Filter change", completedDate: "2026-12-30", scheduledDate: "", cost: "12.50" };

describe("validateMaintenanceEntry", () => {
  test("accepts a complete entry", () => {
    expect(validateMaintenanceEntry(valid)).toBeNull();
    expect(validateMaintenanceEntry({ ...valid, completedDate: "", scheduledDate: "2027-01-15" })).toBeNull();
    expect(validateMaintenanceEntry({ ...valid, cost: "" })).toBeNull();
  });

  test("requires a name", () => {
    expect(validateMaintenanceEntry({ ...valid, name: "  " })).toBe("name");
  });

  test("requires at least one date", () => {
    expect(validateMaintenanceEntry({ ...valid, completedDate: "", scheduledDate: "" })).toBe("date");
  });

  test("rejects a non-numeric cost", () => {
    expect(validateMaintenanceEntry({ ...valid, cost: "abc" })).toBe("cost");
  });
});
