<template>
  <Dialog :dialog-id="DialogID.EditMaintenance">
    <DialogContent @interact-outside="guardDirtyClose" @escape-key-down="guardDirtyClose">
      <DialogHeader>
        <DialogTitle>
          {{ entry.id ? $t("maintenance.modal.edit_title") : $t("maintenance.modal.new_title") }}
        </DialogTitle>
      </DialogHeader>

      <form class="flex flex-col gap-2" @submit.prevent="dispatchFormSubmit">
        <FormTextField v-model="entry.name" autofocus :label="$t('maintenance.modal.entry_name')" />
        <DatePicker v-model="entry.completedDate" :label="$t('maintenance.modal.completed_date')" />
        <DatePicker v-model="entry.scheduledDate" :label="$t('maintenance.modal.scheduled_date')" />
        <FormTextArea v-model="entry.description" :label="$t('maintenance.modal.notes')" />
        <FormTextField v-model="entry.cost" :label="$t('maintenance.modal.cost')" />

        <p v-if="validationError" class="text-sm text-destructive" role="alert">
          {{ $t(`maintenance.validation.${validationError}`) }}
        </p>

        <DialogFooter>
          <Button type="submit" :disabled="saving">
            <MdiPost />
            {{ entry.id ? $t("maintenance.modal.edit_action") : $t("maintenance.modal.new_action") }}
          </Button>
        </DialogFooter>
      </form>
    </DialogContent>
  </Dialog>
</template>

<script setup lang="ts">
  import { useI18n } from "vue-i18n";
  import { DialogID } from "@/components/ui/dialog-provider/utils";
  import { toast } from "@/components/ui/sonner";
  import MdiPost from "~icons/mdi/post";
  import DatePicker from "~~/components/Form/DatePicker.vue";
  import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
  import { useDialog } from "@/components/ui/dialog-provider";
  import { useDirtyDialogGuard } from "~/composables/use-dirty-dialog-guard";
  import { validateMaintenanceEntry, type MaintenanceValidationError } from "./validation";
  import FormTextField from "~/components/Form/TextField.vue";
  import FormTextArea from "~/components/Form/TextArea.vue";
  import Button from "@/components/ui/button/Button.vue";

  const { closeDialog, registerOpenDialogCallback } = useDialog();

  const { t } = useI18n();
  const api = useUserApi();

  const entry = reactive({
    id: null as string | null,
    name: "",
    completedDate: "",
    scheduledDate: "",
    description: "",
    cost: "",
    itemIds: null as string[] | null,
  });

  const saving = ref(false);
  const validationError = ref<MaintenanceValidationError>(null);

  // Snapshot of the form as opened, for the dirty-close guard.
  const snapshot = ref("");
  const takeSnapshot = () => {
    snapshot.value = JSON.stringify({
      name: entry.name,
      completedDate: entry.completedDate,
      scheduledDate: entry.scheduledDate,
      description: entry.description,
      cost: entry.cost,
    });
  };
  const isDirty = computed(
    () =>
      snapshot.value !==
      JSON.stringify({
        name: entry.name,
        completedDate: entry.completedDate,
        scheduledDate: entry.scheduledDate,
        description: entry.description,
        cost: entry.cost,
      })
  );
  const guardDirtyClose = useDirtyDialogGuard(
    () => isDirty.value,
    () => toast.error(t("components.form.unsaved_changes"))
  );

  async function dispatchFormSubmit() {
    validationError.value = validateMaintenanceEntry(entry);
    if (validationError.value) {
      // Keep the dialog open with its content intact; the inline message
      // says what is missing.
      return;
    }

    saving.value = true;
    try {
      if (entry.id) {
        await editEntry();
      } else {
        await createEntry();
      }
    } finally {
      saving.value = false;
    }
  }

  async function createEntry() {
    if (!entry.itemIds?.length) {
      return;
    }

    const results = await Promise.allSettled(
      entry.itemIds.map(async itemId => {
        const { error } = await api.items.maintenance.create(itemId, {
          name: entry.name,
          completedDate: entry.completedDate,
          scheduledDate: entry.scheduledDate,
          description: entry.description,
          cost: parseFloat(entry.cost) ? entry.cost : "0",
        });
        return { itemId, error };
      })
    );

    const failedIds = entry.itemIds.filter((_, i) => {
      const r = results[i]!;
      return r.status === "rejected" || !!r.value.error;
    });

    if (failedIds.length > 0) {
      // Stay open with the typed content preserved. Drop the items that
      // succeeded so a retry does not create duplicates for them.
      entry.itemIds = failedIds;
      toast.error(t("maintenance.toast.failed_to_create"));
      return;
    }

    takeSnapshot();
    closeDialog(DialogID.EditMaintenance, true);
  }

  async function editEntry() {
    if (!entry.id) {
      return;
    }

    const { error } = await api.maintenance.update(entry.id, {
      name: entry.name,
      completedDate: entry.completedDate,
      scheduledDate: entry.scheduledDate,
      description: entry.description,
      cost: parseFloat(entry.cost) ? entry.cost : "0",
    });

    if (error) {
      toast.error(t("maintenance.toast.failed_to_update"));
      return;
    }

    takeSnapshot();
    closeDialog(DialogID.EditMaintenance, true);
  }

  onMounted(() => {
    const cleanup = registerOpenDialogCallback(DialogID.EditMaintenance, params => {
      validationError.value = null;
      switch (params.type) {
        case "create":
          entry.id = null;
          entry.name = "";
          entry.completedDate = "";
          entry.scheduledDate = "";
          entry.description = "";
          entry.cost = "";
          entry.itemIds = typeof params.itemId === "string" ? [params.itemId] : params.itemId;
          break;
        case "update":
          entry.id = params.maintenanceEntry.id;
          entry.name = params.maintenanceEntry.name;
          // Backend already returns YYYY-MM-DD via types.Date — keep as string
          // so JSON.stringify never converts to a UTC instant.
          entry.completedDate = (params.maintenanceEntry.completedDate as string) ?? "";
          entry.scheduledDate = (params.maintenanceEntry.scheduledDate as string) ?? "";
          entry.description = params.maintenanceEntry.description;
          entry.cost = params.maintenanceEntry.cost;
          entry.itemIds = null;
          break;
        case "duplicate":
          entry.id = null;
          entry.name = params.maintenanceEntry.name;
          entry.completedDate = "";
          entry.scheduledDate = "";
          entry.description = params.maintenanceEntry.description;
          entry.cost = params.maintenanceEntry.cost;
          entry.itemIds = [params.itemId];
          break;
      }
      takeSnapshot();
    });

    onUnmounted(cleanup);
  });
</script>
