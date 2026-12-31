# Unofficial household fork — patch stack

This is an **unofficial, household-use fork** of
[sysadminsmedia/homebox](https://github.com/sysadminsmedia/homebox). It is
not affiliated with or endorsed by the HomeBox project, and no pull
requests are sent upstream from here (upstream does not accept AI-only
contributions; these patches are maintained locally instead). The AGPL-3.0
licence and upstream attribution are unchanged.

## Branch model: pinned releases only

There is **no `main` branch** in this fork. Each branch is pinned to one
upstream release, named `v<upstream>-bob` (e.g. `v0.27.1-bob`), and carries
the patches below as separate, clearly titled commits on top of that
release tag. Commits accumulate on the branch as patches are added or
fixed; published builds are distinguished by a patch-stack revision
(see Versioning below).

## Versioning: v<upstream>-bob.N

The branch name only encodes the upstream pin, so published images use
`v<upstream>-bob.N`, where `N` is the patch-stack revision on that pin:

- `N` lives in the **`BOB_REVISION`** file at the repository root (a
  single integer). CI reads it and derives the version as
  `<branch>.<BOB_REVISION>`; there is no other version source.
- **Bump rule:** increment `BOB_REVISION` in the same commit series as
  any change that will be published on the same pin — a new patch, a
  cherry-pick, or a fix to an existing patch. Revisions are never
  reused or overwritten: CI refuses to publish `v<upstream>-bob.N` if
  that git tag already exists on a different commit.
- Each revision gets a matching **immutable git tag**
  `v<upstream>-bob.N` on the exact commit the image was built from.
  Push the branch, then push the tag.
- The canonical image tag is
  `ghcr.io/bobtheskull-flameeyes/homebox:v<upstream>-bob.N` (rootless,
  multi-arch), and the app reports the same string as its build version
  (`/api/v1/status`). Deploy and roll back by pinning a revision tag.
- `v<upstream>-bob` (no `.N`) is also published as a **floating alias**
  pointing at the latest revision on that pin. It is a convenience
  only; never deploy or roll back to the alias, since it moves.
- `N` resets to `1` on each new upstream pin (set `BOB_REVISION` to
  `1` when creating the new `v<new>-bob` branch).
- Add a row to the revision table below for every published revision.

### Revisions

| Version | Contents |
| --- | --- |
| `v0.27.1-bob.1` | Initial five patches (below) + fork plumbing, golangci-lint fixes, and this versioning scheme |
| `v0.27.1-bob.2` | Patches 6–7 (breadcrumb routing, maintenance stats), cherry-pick of upstream PR #1917, pull-request CI trigger |
| `v0.27.1-bob.3` (pending, not tagged/published) | Patch 7 follow-up (Monthly Average relabelled Average per Entry), patch 8 (footer build link points at the fork tag; outdated check compares upstream base) |

## Patches on v0.27.1-bob

1. **Field order Manufacturer, Model, Serial** — item view/edit listed
   Serial, Model, Manufacturer, backwards for data entry.
2. **Manufacturer/model/serial table columns** — `EntitySummary` now
   carries the three identification fields (moved up from `EntityOut`,
   which embeds the summary, so detail JSON is unchanged; additive API,
   no schema change). The item table gains three optional columns, hidden
   by default, including for users with saved header preferences. Sorting
   is client-side over the loaded rows, as with existing columns. Note:
   serial numbers now ship in list responses to collection members, not
   only on the detail page.
3. **Native date input** — replaces `@vuepic/vue-datepicker` in the form
   date picker (it jumped around when flipping above the field, changed
   height between months, and needed a separate "Select" click). The
   native control is keyboard-editable and commits on selection;
   `YYYY-MM-DD` emit semantics and the clear button are preserved.
   Display format follows the browser locale, not the app setting. The
   invite-expiry picker still uses VueDatePicker directly.
4. **Maintenance form no longer loses content on error** — create closed
   the dialog unconditionally, so a validation failure lost the typed
   entry. Now client validation mirrors the backend rules with an inline
   message, the dialog only closes on success, multi-item creates keep
   only failed items for retry, and a dirty-form guard blocks
   click-outside/Escape from discarding typed content (the explicit
   close button still discards).
5. **Three-state bulk tag editor** — bulk change-tags shows every tag as
   all/some/none across the selection (with counts and search) instead of
   separate add/remove selectors that hid shared state. Clicking cycles
   the target; a tag left on "some" keeps each item unchanged. The dialog
   stays open if any item fails to patch, and has the dirty-close guard.
6. **Parent breadcrumbs route by entity type** — `PathForEntity`
   hard-coded every ancestor as a location, so a sub-item's breadcrumb
   linked its parent item to `/location/<id>`, which loads but renders
   the location view without maintenance. The path query now joins
   `entity_types` and reports each entry's real type; the item-card
   parent badge and location-page breadcrumb use the same routing
   (`lib/entity-route`), and both detail pages redirect to the
   canonical route when an entity is loaded through the wrong kind of
   URL.
7. **Maintenance stats are totals across all statuses** — "Total
   Entries" / "Total Cost" were computed from the selected tab, so the
   default Scheduled landing read "Total Entries 0" while completed
   entries existed. Stats now come from one extra unfiltered fetch. The filter also defaults to Both instead of Scheduled, remembering the last selected tab in the synced view preferences (maintenanceFilterStatus, default both). The third stat was labelled Monthly Average but computed total/count with no month or date involvement; pending .3 relabels it Average per Entry (new en i18n key maintenance.average_per_entry, other locales fall back to en until Weblate catches up; stale monthly_average keys in other locales left for Weblate cleanup).

8. **Footer build link points at the fork** — the footer version link
   is an i18n string hard-coding the upstream repository, so a
   `v0.27.1-bob.2` build linked to a nonexistent upstream release tag.
   The locale strings now take a `{repo}` placeholder (all 32 locales;
   also normalising nine that were missing the `v` prefix), filled by
   `lib/build-version`: bob revisions link to this fork's tag page,
   plain upstream versions keep the upstream link. Note the fork has
   git tags but no GitHub Release objects; `/releases/tag/<tag>`
   resolves to the tag page. Same helper fixes the outdated-version
   modal: it compared the raw bob version (a semver prerelease of the
   pinned release) against upstream latest, so it always claimed an
   update existed; it now compares the upstream base version, and
   still links to upstream releases when a genuinely newer upstream
   exists. Landing-page GitHub/Mastodon/Discord links and the footer
   API-docs link stay upstream (attribution).

Cherry-picks from upstream (drop at rebase once released upstream):

- **PR #1917** — attachments report failed writes and avoid SQLite
  lock errors (uploads could return 201 while silently losing files).
  Cherry-picked with upstream authorship; one hunk referencing
  `checkThumbnailSourceDimensions`/`thumbnail.MaxPixels` was dropped
  as those do not exist on the v0.27.1 pin.

Plus fork plumbing: this file, a README notice, and
`.github/workflows/bob-fork-ci.yaml` (backend lint/build/tests via the
upstream reusable workflow; frontend lint and unit tests (upstream
v0.27.1 does not typecheck cleanly, so typecheck cannot gate the fork
yet); multi-arch rootless image to GHCR). One further commit satisfies
current golangci-lint on the pinned upstream (testifylint require-error,
otel/log/global deprecations); drop it once upstream fixes those.

## Rebasing onto a new upstream release

1. Fetch upstream tags. Create `v<new>-bob` from the new release tag
   and set `BOB_REVISION` to `1` (revision resets per pin).
2. First check whether upstream fixed any of the gaps in the new
   release (and whether cherry-picked PRs such as #1917 are in it);
   drop those patches instead of carrying them.
3. Cherry-pick the patch commits from the previous `v<old>-bob` branch in
   order (`git log --reverse v<old>..v<old>-bob`), resolving conflicts.
   For patch 2, the generated Swagger/OpenAPI copies and
   `data-contracts.ts` were hand-edited minimally (three properties on
   `repo.EntitySummary`): regenerating with a newer `swag` than upstream
   pinned produces thousands of lines of tool-version drift, so prefer
   the same minimal hand-edit unless upstream's own generated files
   changed shape.
4. Push the branch; CI must go green and publish
   `ghcr.io/bobtheskull-flameeyes/homebox:v<new>-bob.1` (plus the
   floating `v<new>-bob` alias). Tag the built commit `v<new>-bob.1`
   and push the tag. Add the revision-table row above.
5. Smoke-test the image against a throwaway data directory (rootless
   user `nonroot`; set `HBOX_AUTH_API_KEY_PEPPER` to a throwaway
   `openssl rand -base64 48` value or it panics on startup; check
   `/api/v1/status` reports the `v<new>-bob.1` build version and `/`
   serves), then deploy
   by swapping the image tag in Compose to the revision tag (back up
   the database first; rollback is pinning the previous revision tag —
   the patches make no schema changes, but upstream releases might).
6. Make the new branch the repository default. Keep the old pinned
   branch and its revision tags: they are the rollback target.

## Kill criteria

Stop and reassess (rather than drift into a hard fork) if any of these
happen: the patch stack grows past roughly a thousand lines of
non-test code; two consecutive upstream releases conflict badly on
rebase; a needed fix requires schema/migration divergence or auth
changes; or upstream fixes the gaps themselves, making patches
redundant (drop those patches first, happily).
