<template>
  <div class="textarea-with-lines bg-gray-700 border border-white">
    <div ref="lineNumber" class="line-numbers bg-gray-900 text-gray-400">
      <div
        v-for="line in lineCount"
        :key="line"
        :class="{ 'bg-red-500 text-white': line === errorLine }"
      >
        {{ line }}
      </div>
    </div>
    <textarea
      :value="modelValue"
      :readonly="readonly"
      :placeholder="placeholder"
      :aria-label="label"
      wrap="off"
      spellcheck="false"
      autocomplete="off"
      autocapitalize="off"
      @input="onInput"
      @scroll="syncScroll"
      @keydown.tab.exact.prevent="insertTab"
    ></textarea>
  </div>
</template>

<script lang="ts" setup>
import { computed, ref } from "vue";

const props = defineProps<{
  modelValue: string;
  readonly?: boolean;
  placeholder?: string;
  label?: string;
  errorLine?: number | null;
}>();

const emit = defineEmits<{
  (e: "update:modelValue", value: string): void;
}>();

const lineNumber = ref<HTMLDivElement>();

const lineCount = computed(() => props.modelValue.split("\n").length);

const onInput = (e: Event) => {
  emit("update:modelValue", (e.target as HTMLTextAreaElement).value);
};

const syncScroll = (e: Event) => {
  if (!lineNumber.value) return;
  lineNumber.value.scrollTop = (e.target as HTMLTextAreaElement).scrollTop;
};

const insertTab = (e: KeyboardEvent) => {
  if (props.readonly) return;
  const el = e.target as HTMLTextAreaElement;
  // setRangeText keeps the caret in place, unlike re-assigning the value
  el.setRangeText("  ", el.selectionStart, el.selectionEnd, "end");
  emit("update:modelValue", el.value);
};
</script>

<style scoped>
.textarea-with-lines {
  display: flex;
  height: 60vh;
  min-height: 300px;
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-size: 14px;
  line-height: 20px;
}
.line-numbers {
  flex-shrink: 0;
  min-width: 40px;
  text-align: right;
  padding: 8px 0;
  overflow: hidden;
  user-select: none;
}
.line-numbers > div {
  padding: 0 6px;
}
textarea {
  flex-grow: 1;
  min-width: 0;
  padding: 8px;
  resize: none;
  outline: none;
  white-space: pre;
  overflow: auto;
  tab-size: 2;
}
</style>
