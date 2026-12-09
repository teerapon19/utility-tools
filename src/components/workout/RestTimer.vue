<template>
  <button type="button" aria-haspopup="dialog" :aria-label="exercise + ' rest timer'"
    class="min-h-11 shrink-0 cursor-pointer rounded-full border border-white/40 px-4 text-sm hover:bg-white/10"
    @click="dialog?.showModal()">
    {{ running ? 'Resting · ' + displayTime : seconds === 0 ? 'Rest complete' : 'Rest timer' }}
  </button>
  <dialog ref="dialog" :aria-label="exercise + ' rest timer'"
    class="m-auto w-[calc(100%-2rem)] max-w-sm rounded-xl border border-white/30 bg-black p-5 text-white backdrop:bg-black/75">
    <div class="mb-5 flex items-start justify-between gap-3">
      <div>
        <h2 class="text-xl font-semibold">Rest timer</h2>
        <p class="text-sm text-white/70">{{ exercise }}</p>
      </div>
      <button type="button" class="min-h-11 cursor-pointer px-2 text-sm underline" @click="dialog?.close()">Close</button>
    </div>
    <div class="flex items-center justify-between gap-3">
      <span class="text-sm font-semibold" role="status">{{ running ? 'Resting' : seconds === 0 ? 'Rest complete' : 'Duration' }}</span>
      <span role="timer" class="font-mono text-3xl font-semibold tracking-tight tabular-nums">{{ displayTime }}</span>
    </div>
    <div aria-hidden="true" class="my-3 h-1 overflow-hidden rounded-full bg-white/15">
      <div class="h-full origin-left rounded-full bg-white/75 motion-safe:transition-transform"
        :style="{ transform: `scaleX(${remaining / (minutes * 60)})` }" />
    </div>
    <div class="flex flex-wrap items-center gap-2">
      <div class="flex flex-1 rounded-lg border border-white/25 p-0.5" role="group" aria-label="Rest duration">
        <button v-for="duration in [1, 2, 3]" :key="duration" type="button"
          class="min-h-11 min-w-11 flex-1 cursor-pointer whitespace-nowrap rounded-md px-1 text-sm disabled:cursor-default"
          :class="minutes === duration ? 'bg-white/20 font-semibold' : 'text-white/70 enabled:hover:bg-white/10'"
          :aria-pressed="minutes === duration" :disabled="running" @click="minutes = duration; seconds = null">{{ duration }} min</button>
      </div>
      <button type="button" class="min-h-11 grow cursor-pointer rounded-lg border px-4 text-sm font-semibold"
        :class="running ? 'border-white/40 hover:bg-white/10' : 'border-white bg-white text-black hover:bg-white/90'"
        @click="running ? cancel() : start()">{{ running ? 'Cancel rest' : 'Start rest' }}</button>
    </div>
  </dialog>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from 'vue';

defineProps<{ exercise: string }>();
const dialog = ref<HTMLDialogElement>();
const minutes = ref(3);
const seconds = ref<number | null>(null);
const running = computed(() => seconds.value !== null && seconds.value > 0);
const remaining = computed(() => seconds.value ?? minutes.value * 60);
const displayTime = computed(() => `${Math.floor(remaining.value / 60)}:${String(remaining.value % 60).padStart(2, '0')}`);
let interval: number | undefined;

function start() {
  seconds.value = minutes.value * 60;
  const deadline = Date.now() + seconds.value * 1000;
  interval = window.setInterval(() => {
    seconds.value = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
    if (seconds.value === 0) window.clearInterval(interval);
  }, 250);
}

function cancel() {
  window.clearInterval(interval);
  seconds.value = null;
}

onBeforeUnmount(cancel);
</script>
