<script setup lang="ts">
  import { Dialog, DialogContent, DialogFooter, DialogTitle, DialogHeader } from "@/components/ui/dialog";
  import { Button } from "@/components/ui/button";
  import { Input } from "@/components/ui/input";
  import { Label } from "@/components/ui/label";
  import { useDialog } from "@/components/ui/dialog-provider";
  import { DialogID } from "~/components/ui/dialog-provider/utils";
  import type { EntityPatch, EntitySummary } from "~/lib/api/types/data-contracts";
  import LocationSelector from "~/components/Location/Selector.vue";
  import MdiLoading from "~icons/mdi/loading";
  import { Check, Minus } from "lucide-vue-next";
  import { toast } from "~/components/ui/sonner";
  import { useI18n } from "vue-i18n";
  import { useDirtyDialogGuard } from "~/composables/use-dirty-dialog-guard";
  import { applyBulkTagRows, bulkTagsDirty, cycleTagState, initialBulkTagRows, type BulkTagRow } from "./bulk-tags";

  const { closeDialog, registerOpenDialogCallback } = useDialog();

  const api = useUserApi();
  const { t } = useI18n();
  const tagStore = useTagStore();

  const allTags = computed(() => tagStore.tags);

  const items = ref<EntitySummary[]>([]);
  const saving = ref(false);

  const enabled = reactive({
    changeLocation: false,
    changeTags: false,
  });

  const newLocation = ref<EntitySummary | null>(null);
  const initialLocationId = ref<string | null>(null);
  const tagRows = ref<BulkTagRow[]>([]);
  const tagSearch = ref("");

  const tagById = computed(() => new Map(allTags.value.map(tag => [tag.id, tag])));

  const visibleTagRows = computed(() => {
    const query = tagSearch.value.trim().toLowerCase();
    return tagRows.value
      .filter(row => !query || (tagById.value.get(row.id)?.name ?? "").toLowerCase().includes(query))
      .slice()
      .sort((a, b) => {
        // Tags present on at least one selected item first, then by name.
        const aRank = a.initial === "none" ? 1 : 0;
        const bRank = b.initial === "none" ? 1 : 0;
        if (aRank !== bRank) return aRank - bRank;
        return (tagById.value.get(a.id)?.name ?? "").localeCompare(tagById.value.get(b.id)?.name ?? "");
      });
  });

  const isDirty = computed(
    () =>
      bulkTagsDirty(tagRows.value) ||
      (enabled.changeLocation && (newLocation.value?.id ?? null) !== initialLocationId.value)
  );
  const guardDirtyClose = useDirtyDialogGuard(
    () => isDirty.value,
    () => toast.error(t("components.form.unsaved_changes"))
  );

  const cycleRow = (row: BulkTagRow) => {
    row.current = cycleTagState(row);
  };

  onMounted(() => {
    const cleanup = registerOpenDialogCallback(DialogID.ItemChangeDetails, params => {
      items.value = params.items;
      enabled.changeLocation = params.changeLocation ?? false;
      enabled.changeTags = !!(params.addTags || params.removeTags);
      newLocation.value = null;
      initialLocationId.value = null;
      tagSearch.value = "";
      tagRows.value = enabled.changeTags
        ? initialBulkTagRows(
            params.items,
            allTags.value.map(tag => tag.id)
          )
        : [];

      if (params.changeLocation && params.items.length > 0) {
        // if all locations are the same then set the current location to said location
        if (
          params.items[0]!.location &&
          params.items.every(item => item.location?.id === params.items[0]!.location?.id)
        ) {
          newLocation.value = params.items[0]!.location;
          initialLocationId.value = params.items[0]!.location.id;
        }
      }
    });

    onUnmounted(cleanup);
  });

  const save = async () => {
    const location = newLocation.value;
    if (!items.value.length || (enabled.changeLocation && !location)) {
      return;
    }

    saving.value = true;
    let failures = 0;
    try {
      // Process items sequentially to avoid database locking issues with concurrent write transactions
      for (const item of items.value) {
        const patch: EntityPatch = {
          id: item.id,
        };

        if (enabled.changeLocation) {
          patch.parentId = location!.id;
        }

        if (enabled.changeTags) {
          patch.tagIds = applyBulkTagRows(
            item.tags.map(l => l.id),
            tagRows.value
          );
        }

        const { error, data } = await api.items.patch(item.id, patch);

        if (error) {
          console.error("failed to update item", item.id, data);
          failures++;
        }
      }
    } finally {
      saving.value = false;
    }

    if (failures > 0) {
      // Stay open so the selection and choices are not lost; re-saving is
      // idempotent for the items that already succeeded.
      toast.error(t("components.item.view.change_details.failed_to_update_item"));
      return;
    }

    closeDialog(DialogID.ItemChangeDetails, true);
    enabled.changeLocation = false;
    enabled.changeTags = false;
    items.value = [];
    tagRows.value = [];
    newLocation.value = null;
    initialLocationId.value = null;
  };
</script>

<template>
  <Dialog :dialog-id="DialogID.ItemChangeDetails">
    <DialogContent @interact-outside="guardDirtyClose" @escape-key-down="guardDirtyClose">
      <DialogHeader>
        <DialogTitle>{{ $t("components.item.view.change_details.title") }}</DialogTitle>
      </DialogHeader>
      <LocationSelector v-if="enabled.changeLocation" v-model="newLocation" />
      <div v-if="enabled.changeTags" class="flex flex-col gap-1">
        <Label class="px-1">{{ $t("components.item.view.change_details.tags") }}</Label>
        <p class="px-1 text-xs text-muted-foreground">
          {{ $t("components.item.view.change_details.tags_hint") }}
        </p>
        <Input
          v-model="tagSearch"
          :placeholder="$t('components.item.view.change_details.search_tags')"
          class="w-full"
        />
        <div class="max-h-64 overflow-y-auto rounded-md border">
          <button
            v-for="row in visibleTagRows"
            :key="row.id"
            type="button"
            class="flex w-full items-center gap-2 px-3 py-2 text-left text-sm hover:bg-accent"
            :aria-label="`${tagById.get(row.id)?.name ?? row.id}: ${$t(`components.item.view.change_details.state_${row.current}`)}`"
            @click="cycleRow(row)"
          >
            <span
              class="flex size-5 shrink-0 items-center justify-center rounded-sm border"
              :class="row.current !== 'none' ? 'bg-primary text-primary-foreground' : 'bg-background'"
            >
              <Check v-if="row.current === 'all'" class="size-4" />
              <Minus v-else-if="row.current === 'some'" class="size-4" />
            </span>
            <span
              v-if="tagById.get(row.id)?.color"
              class="size-4 shrink-0 rounded-full"
              :style="{ backgroundColor: tagById.get(row.id)?.color }"
            />
            <span class="grow truncate">{{ tagById.get(row.id)?.name ?? row.id }}</span>
            <span class="shrink-0 text-xs text-muted-foreground">{{ row.count }}/{{ items.length }}</span>
            <span class="w-12 shrink-0 text-right text-xs text-muted-foreground">
              {{ $t(`components.item.view.change_details.state_${row.current}`) }}
            </span>
          </button>
          <p v-if="visibleTagRows.length === 0" class="px-3 py-2 text-sm text-muted-foreground">
            {{ $t("components.tag.selector.no_tags_found") }}
          </p>
        </div>
      </div>
      <DialogFooter>
        <Button type="submit" :disabled="saving || (enabled.changeLocation && !newLocation)" @click="save">
          <span v-if="!saving">{{ $t("global.save") }}</span>
          <MdiLoading v-else class="animate-spin" />
        </Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>
</template>
