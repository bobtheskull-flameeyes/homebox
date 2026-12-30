<template>
  <div v-if="!inline" class="flex w-full flex-col gap-1.5">
    <Label :for="fieldId" class="flex w-full px-1"> {{ label }} </Label>
    <div class="flex w-full items-center gap-1">
      <Input
        :id="fieldId"
        v-model="selected"
        type="date"
        class="w-full"
        :style="{ colorScheme: isDark ? 'dark' : 'light' }"
      />
      <Button
        v-if="selected"
        type="button"
        variant="ghost"
        size="icon"
        class="shrink-0"
        :aria-label="$t('components.form.date_picker.clear')"
        :title="$t('components.form.date_picker.clear')"
        @click="selected = ''"
      >
        <X class="size-4" />
      </Button>
    </div>
  </div>
  <div v-else class="sm:grid sm:grid-cols-4 sm:items-start sm:gap-4">
    <Label :for="fieldId" class="flex w-full px-1 py-2"> {{ label }} </Label>
    <div class="col-span-3 mt-2 flex w-full items-center gap-1 sm:mt-0">
      <Input
        :id="fieldId"
        v-model="selected"
        type="date"
        class="w-full"
        :style="{ colorScheme: isDark ? 'dark' : 'light' }"
      />
      <Button
        v-if="selected"
        type="button"
        variant="ghost"
        size="icon"
        class="shrink-0"
        :aria-label="$t('components.form.date_picker.clear')"
        :title="$t('components.form.date_picker.clear')"
        @click="selected = ''"
      >
        <X class="size-4" />
      </Button>
    </div>
  </div>
</template>

<script setup lang="ts">
  import { X } from "lucide-vue-next";
  import { isDateOnlyString, parseDateOnly, toDateOnlyString } from "~/lib/datelib/dateOnly";
  import { Label } from "@/components/ui/label";
  import { Input } from "~/components/ui/input";
  import { Button } from "~/components/ui/button";
  import { darkThemes } from "~/lib/data/themes";

  // Native <input type="date"> instead of @vuepic/vue-datepicker: the
  // third-party widget jumped around when its popup flipped above the field,
  // changed height between months, and required a separate "Select" click
  // after picking a day. The native control is standard, keyboard-editable,
  // and commits on selection. Its display format follows the browser
  // locale, not the app locale setting.
  const emit = defineEmits(["update:modelValue", "update:text"]);

  const props = defineProps({
    modelValue: {
      type: [Date, String] as unknown as () => Date | string | null,
      required: false,
      default: null,
    },
    inline: {
      type: Boolean,
      default: false,
    },
    label: {
      type: String,
      default: "Date",
    },
  });

  const isDark = useIsThemeInList(darkThemes);
  const fieldId = useId();

  const selected = computed<string>({
    get() {
      // Normalise to a YYYY-MM-DD string for the native input. Impossible
      // calendar dates (e.g. "2026-02-30") collapse to empty rather than
      // being rolled over by the Date constructor and re-emitted.
      if (typeof props.modelValue === "string" && isDateOnlyString(props.modelValue)) {
        return parseDateOnly(props.modelValue) ? props.modelValue : "";
      }
      return toDateOnlyString(props.modelValue);
    },
    set(value: string) {
      // Always emit a YYYY-MM-DD string (or "" when cleared). Emitting a
      // Date would let JSON.stringify serialize it as a UTC instant, which
      // lands on the previous day for every user west of Greenwich. Every
      // field this picker drives is a calendar date (types.Date on the
      // backend), so there is no case where a Date object is right.
      emit("update:modelValue", value && parseDateOnly(value) ? value : "");
    },
  });
</script>
