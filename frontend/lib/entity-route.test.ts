import { describe, expect, test } from "vitest";
import { canonicalRedirect, entityRoute, parentRoute } from "./entity-route";

describe("entityRoute", () => {
  test("routes by entity type", () => {
    expect(entityRoute("abc", true)).toBe("/location/abc");
    expect(entityRoute("abc", false)).toBe("/item/abc");
  });
});

describe("parentRoute", () => {
  test("an item parent routes to the item page, not the location page", () => {
    expect(parentRoute({ id: "p1", entityType: { isLocation: false } })).toBe("/item/p1");
  });

  test("a location parent routes to the location page", () => {
    expect(parentRoute({ id: "p2", entityType: { isLocation: true } })).toBe("/location/p2");
  });

  test("missing entity type falls back to the historical location route", () => {
    expect(parentRoute({ id: "p3" })).toBe("/location/p3");
    expect(parentRoute({ id: "p3", entityType: null })).toBe("/location/p3");
  });
});

describe("canonicalRedirect", () => {
  test("redirects an item loaded as a location and vice versa", () => {
    expect(canonicalRedirect("x", false, "location")).toBe("/item/x");
    expect(canonicalRedirect("x", true, "item")).toBe("/location/x");
  });

  test("no redirect when the route already matches or type is unknown", () => {
    expect(canonicalRedirect("x", false, "item")).toBeNull();
    expect(canonicalRedirect("x", true, "location")).toBeNull();
    expect(canonicalRedirect("x", undefined, "location")).toBeNull();
    expect(canonicalRedirect("x", null, "item")).toBeNull();
  });
});
