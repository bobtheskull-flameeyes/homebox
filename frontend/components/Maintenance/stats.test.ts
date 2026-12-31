import { describe, expect, test } from "vitest";
import { maintenanceStats } from "./stats";

describe("maintenanceStats", () => {
  test("counts and sums every entry passed in", () => {
    expect(maintenanceStats([{ cost: "10" }, { cost: "2.50" }, { cost: "0" }])).toEqual({
      count: 3,
      total: 12.5,
      averagePerEntry: 12.5 / 3,
    });
  });

  test("empty or missing list is all zeroes, not NaN", () => {
    expect(maintenanceStats([])).toEqual({ count: 0, total: 0, averagePerEntry: 0 });
    expect(maintenanceStats(null)).toEqual({ count: 0, total: 0, averagePerEntry: 0 });
    expect(maintenanceStats(undefined)).toEqual({ count: 0, total: 0, averagePerEntry: 0 });
  });

  test("unparseable costs count as entries but add nothing", () => {
    expect(maintenanceStats([{ cost: "" }, { cost: "5" }])).toEqual({ count: 2, total: 5, averagePerEntry: 2.5 });
  });
});
