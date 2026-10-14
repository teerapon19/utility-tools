<template>
  <main class="px-5 sm:px-15 pt-5 pb-10">
    <h1 class="text-3xl sm:text-5xl mb-10 font-bold">
      Online JSON Formatter &amp; Validator
    </h1>

    <div class="flex flex-row flex-wrap items-center gap-3 mb-5">
      <div class="border border-white w-fit">
        <select v-model="indent" class="outline-none px-2" name="indent">
          <option v-for="item in INDENT" :key="item" :value="item">
            {{ item === INDENT.minify ? item : `Indent: ${item}` }}
          </option>
        </select>
      </div>
      <label class="flex items-center gap-2 cursor-pointer">
        <input v-model="sortKeys" type="checkbox" />
        Sort keys
      </label>
      <button :class="buttonClass" @click="loadSample">Sample</button>
      <button :class="buttonClass" :disabled="!input" @click="input = ''">
        Clear
      </button>
      <button
        :class="[buttonClass, 'active:bg-green-200']"
        :disabled="!output"
        @click="copyOutput"
      >
        Copy
      </button>
    </div>

    <div class="grid grid-cols-1 lg:grid-cols-2 gap-5">
      <div class="min-w-0">
        <h2 class="mb-2 font-bold">Input</h2>
        <TextPanel
          v-model="input"
          label="JSON input"
          placeholder="Paste your JSON here..."
          :error-line="error?.line"
        />
      </div>
      <div class="min-w-0">
        <h2 class="mb-2 font-bold">Output</h2>
        <TextPanel :model-value="output" label="JSON output" readonly />
      </div>
    </div>

    <div class="mt-3 min-h-6" role="status">
      <span v-if="error" class="text-red-400">
        ✗ Invalid JSON<template v-if="error.line">
          (line {{ error.line }}, column {{ error.column }})</template
        >: {{ error.message }}
      </span>
      <span v-else-if="output" class="text-green-400">
        ✓ Valid JSON · {{ byteSize(input) }} → {{ byteSize(output) }}
      </span>
    </div>

    <div class="border border-white p-5 mt-10">
      <h2 class="text-center text-3xl mb-3">JSON formatting and validation</h2>
      <p class="mb-5">
        JSON (JavaScript Object Notation) is a lightweight, text-based data
        interchange format. This tool parses your input, reports the first
        syntax error with its line and column, and re-prints valid documents
        with the indentation you choose. Everything runs in your browser, so
        your data is never sent to a server.
      </p>
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-5">
        <div>
          <h3 class="font-bold">Format (beautify)</h3>
          <p>
            Adds line breaks and consistent indentation so nested objects and
            arrays are easy to read, review and diff.
          </p>
        </div>
        <div>
          <h3 class="font-bold">Minify</h3>
          <p>
            Removes all insignificant whitespace to produce the smallest
            equivalent document, useful for payloads and config values.
          </p>
        </div>
      </div>
      <div class="mt-5">
        Reference:
        <a
          class="underline"
          href="https://datatracker.ietf.org/doc/html/rfc8259"
          target="_blank"
          >RFC-8259</a
        >
      </div>
    </div>

    <div
      v-if="showCopyToast"
      class="fixed left-1/2 -translate-x-1/2 bottom-15 bg-green-500 border border-white px-5 py-5 w-[350px] max-w-[90vw] text-center"
    >
      🎉 JSON copied to clipboard
    </div>
  </main>
</template>

<script lang="ts" setup>
import { computed, ref } from "vue";
import TextPanel from "./TextPanel.vue";
import {
  INDENT,
  copyToClipboard,
  transformJson,
  type IndentOption,
} from "./jsonUtils";

const buttonClass =
  "cursor-pointer border border-white rounded-full px-4 transition-all duration-300 ease-in-out disabled:opacity-40 disabled:cursor-not-allowed";

const SAMPLE = `{"name":"utility-tools","version":1,"tags":["json","uuid"],"nested":{"enabled":true,"value":null}}`;

const input = ref("");
const indent = ref<IndentOption>(INDENT.two);
const sortKeys = ref(false);
const showCopyToast = ref(false);

const result = computed(() =>
  input.value.trim() === ""
    ? null
    : transformJson(input.value, indent.value, sortKeys.value),
);
const output = computed(() => (result.value?.ok ? result.value.output : ""));
const error = computed(() =>
  result.value && !result.value.ok ? result.value.error : null,
);

const byteSize = (text: string) => {
  const bytes = new TextEncoder().encode(text).length;
  return bytes < 1024 ? `${bytes} B` : `${(bytes / 1024).toFixed(1)} KB`;
};

const loadSample = () => {
  input.value = SAMPLE;
};

let toastTimer: ReturnType<typeof setTimeout> | undefined;
const copyOutput = async () => {
  const success = await copyToClipboard(output.value);
  if (!success) return;
  showCopyToast.value = true;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => (showCopyToast.value = false), 1500);
};
</script>
