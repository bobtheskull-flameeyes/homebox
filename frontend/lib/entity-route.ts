/**
 * Canonical route for an entity. Items and locations are the same
 * underlying entity, but they render different pages (the location view
 * has no maintenance section, for one), so links must route by the
 * entity's type, never by assuming a parent is a location.
 */
export function entityRoute(id: string, isLocation: boolean | null | undefined): string {
  return `/${isLocation ? "location" : "item"}/${id}`;
}

/**
 * Route for an entity summary's parent. Parent summaries normally carry
 * their entity type; when it is missing, fall back to the historical
 * location route rather than guessing "item".
 */
export function parentRoute(parent: { id: string; entityType?: { isLocation: boolean } | null }): string {
  return entityRoute(parent.id, parent.entityType?.isLocation ?? true);
}

/**
 * If an entity was loaded through the wrong route kind (e.g. an item
 * under /location/<id>), the canonical route to redirect to; otherwise
 * null. Unknown type never redirects.
 */
export function canonicalRedirect(
  id: string,
  isLocation: boolean | null | undefined,
  loadedAs: "item" | "location"
): string | null {
  if (isLocation === null || isLocation === undefined) {
    return null;
  }
  const kind = isLocation ? "location" : "item";
  return kind === loadedAs ? null : `/${kind}/${id}`;
}
