import { lt, valid } from "semver";

/**
 * Fork build versions look like v<upstream>-bob.N (see PATCHES.md).
 * Those tags exist only in the fork, so version links must point there;
 * plain upstream versions keep pointing upstream. The footer i18n
 * strings take the repository as a {repo} placeholder for this.
 */
export const FORK_REPO = "bobtheskull-flameeyes/homebox";
export const UPSTREAM_REPO = "sysadminsmedia/homebox";

const BOB_VERSION = /^v?\d+\.\d+\.\d+-bob\.\d+$/;

export function isBobVersion(version: string): boolean {
  return BOB_VERSION.test(version.trim());
}

/** Repository that actually carries the tag for this build version. */
export function buildVersionRepo(version: string): string {
  return isBobVersion(version) ? FORK_REPO : UPSTREAM_REPO;
}

/** Release/tag page for this build version, in the right repository. */
export function buildVersionUrl(version: string): string {
  const tag = version.trim().replace(/^v/, "");
  return `https://github.com/${buildVersionRepo(version)}/releases/tag/v${tag}`;
}

/**
 * Upstream version this build is based on: v0.27.1-bob.2 -> 0.27.1.
 * Plain versions are returned unchanged (minus a leading v).
 */
export function baseVersion(version: string): string {
  return version
    .trim()
    .replace(/^v/, "")
    .replace(/-bob\.\d+$/, "");
}

/**
 * Whether upstream has released something newer than this build's base.
 * Comparing the raw bob version would always say yes for the pinned
 * release itself, since v0.27.1-bob.2 is a semver prerelease of 0.27.1.
 */
export function isOutdatedVersion(current: string, latest: string): boolean {
  const currentBase = valid(baseVersion(current));
  const latestValid = valid(latest.trim());
  if (!currentBase || !latestValid) {
    return false;
  }
  return lt(currentBase, latestValid);
}
