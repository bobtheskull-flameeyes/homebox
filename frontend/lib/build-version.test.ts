import { describe, expect, test } from "vitest";
import { baseVersion, buildVersionRepo, buildVersionUrl, isBobVersion, isOutdatedVersion } from "./build-version";

describe("isBobVersion", () => {
  test("recognises fork revisions", () => {
    expect(isBobVersion("v0.27.1-bob.2")).toBe(true);
    expect(isBobVersion("0.27.1-bob.10")).toBe(true);
  });

  test("plain upstream versions are not bob versions", () => {
    expect(isBobVersion("v0.27.1")).toBe(false);
    expect(isBobVersion("v0.27.0-rc.1")).toBe(false);
    expect(isBobVersion("dev")).toBe(false);
  });
});

describe("buildVersionUrl", () => {
  test("bob builds link to the fork tag, not upstream", () => {
    expect(buildVersionUrl("v0.27.1-bob.2")).toBe(
      "https://github.com/bobtheskull-flameeyes/homebox/releases/tag/v0.27.1-bob.2"
    );
    expect(buildVersionRepo("v0.27.1-bob.2")).toBe("bobtheskull-flameeyes/homebox");
  });

  test("plain versions keep the upstream link", () => {
    expect(buildVersionUrl("v0.27.1")).toBe("https://github.com/sysadminsmedia/homebox/releases/tag/v0.27.1");
    expect(buildVersionUrl("0.27.1")).toBe("https://github.com/sysadminsmedia/homebox/releases/tag/v0.27.1");
  });
});

describe("baseVersion", () => {
  test("strips the bob revision", () => {
    expect(baseVersion("v0.27.1-bob.2")).toBe("0.27.1");
    expect(baseVersion("v0.27.1")).toBe("0.27.1");
  });
});

describe("isOutdatedVersion", () => {
  test("the pinned upstream release is not an update for a bob build of it", () => {
    expect(isOutdatedVersion("v0.27.1-bob.2", "v0.27.1")).toBe(false);
  });

  test("a newer upstream release is an update", () => {
    expect(isOutdatedVersion("v0.27.1-bob.2", "v0.27.2")).toBe(true);
    expect(isOutdatedVersion("v0.27.1-bob.2", "v0.28.0")).toBe(true);
    expect(isOutdatedVersion("v0.27.1", "v0.27.2")).toBe(true);
  });

  test("invalid versions never claim an update", () => {
    expect(isOutdatedVersion("dev", "v0.27.2")).toBe(false);
    expect(isOutdatedVersion("v0.27.1-bob.2", "")).toBe(false);
  });
});
