<template>
  <main class="px-5 sm:px-15 pt-5 pb-10">
    <a class="inline-block underline py-3 mb-3" href="/workout">← Workout tracker</a>
    <h1 class="text-3xl sm:text-5xl font-bold mb-3">Exercise library</h1>
    <p class="text-white/65 mb-6">Browse all {{ exercises.length }} exercises in your workout plan.</p>

    <div class="flex flex-col sm:flex-row gap-3 mb-4">
      <label class="flex-1">
        <span class="block text-sm mb-2">Search exercises</span>
        <input v-model="search" type="search" placeholder="Exercise or muscle…" class="w-full border border-white/40 bg-black text-white p-3" />
      </label>
      <label>
        <span class="block text-sm mb-2">Muscle group</span>
        <select v-model="muscle" class="w-full sm:w-52 min-h-12 border border-white/40 bg-black text-white p-3">
          <option value="">All muscles</option>
          <option v-for="group in muscles" :key="group" :value="group">{{ group }}</option>
        </select>
      </label>
    </div>
    <p class="text-sm text-white/65 mb-5" role="status">{{ filtered.length }} of {{ exercises.length }} exercises</p>
    <div v-if="!filtered.length" class="border border-white/25 p-5">
      <p class="mb-3">No exercises match your search.</p>
      <button class="border border-white rounded-full px-4 min-h-11 cursor-pointer" @click="search = ''; muscle = ''">Clear filters</button>
    </div>
    <div class="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-5">
      <article v-for="exercise in filtered" :key="exercise.id" class="border border-white/30 min-w-0">
        <div class="grid grid-cols-2 gap-px border-b border-white/30">
          <div v-for="position in [0, 1]" :key="position" class="relative aspect-[1.5] bg-white/5">
            <a v-if="attempt(exercise.id, position) < 3" :href="urls(exercise.db, position)[attempt(exercise.id, position)]" target="_blank" rel="noopener noreferrer" :aria-label="`Enlarge ${exercise.name}, position ${position + 1} (opens in new tab)`" class="block w-full h-full">
              <img :src="urls(exercise.db, position)[attempt(exercise.id, position)]" :alt="`${exercise.name} — position ${position + 1}`" loading="lazy" referrerpolicy="no-referrer" class="w-full h-full object-contain" @error="attempts[`${exercise.id}-${position}`] = attempt(exercise.id, position) + 1" />
            </a>
            <div v-else class="flex flex-col items-center justify-center h-full p-3 text-sm text-center">
              <span>Photo unavailable.</span>
              <a :href="urls(exercise.db, position)[0]" target="_blank" rel="noopener noreferrer" class="underline">Open photo ↗</a>
            </div>
            <span class="absolute bottom-2 left-2 bg-black px-2 text-xs pointer-events-none">0{{ position + 1 }}</span>
          </div>
        </div>
        <div class="p-5">
          <p class="text-sm text-white/65 mb-2">{{ exercise.muscles }}</p>
          <h2 class="text-2xl font-bold mb-3">{{ exercise.name }}</h2>
          <p class="mb-3">{{ exercise.cue }}</p>
          <a :href="demoVideos[exercise.id]" target="_blank" rel="noopener noreferrer" class="inline-block underline py-2" :aria-label="`Watch ${exercise.name} demo (opens in new tab)`">Watch demo video ↗</a>
          <div class="mt-4"><RestTimer :exercise="exercise.name" /></div>
        </div>
      </article>
    </div>
    <footer class="text-sm text-white/65 mt-6">Photos: <a class="underline" href="https://github.com/yuhonas/free-exercise-db" target="_blank" rel="noopener noreferrer">Free Exercise DB</a> · Video demos from Muscle &amp; Strength and YouTube.</footer>
  </main>
</template>

<script setup lang="ts">
import RestTimer from './RestTimer.vue';
import { computed, ref } from 'vue';
import { ex, demoVideos } from './plan';
const exercises = Object.entries(ex).map(([id, [name, muscles, db, cue]]) => ({ id, name, muscles, db, cue }));
const muscles = [...new Set(exercises.flatMap(exercise => exercise.muscles.split(' · ')))].sort();
const search = ref('');
const muscle = ref('');
const filtered = computed(() => exercises.filter(exercise =>
  `${exercise.name} ${exercise.muscles}`.toLowerCase().includes(search.value.trim().toLowerCase()) &&
  (!muscle.value || exercise.muscles.split(' · ').includes(muscle.value)),
));
const attempts = ref<Record<string, number>>({});
const attempt = (id: string, position: number) => attempts.value[`${id}-${position}`] || 0;
function urls(db: string, position: number) {
  const path = `${encodeURIComponent(db)}/${position}.jpg`;
  return [`https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/exercises/${path}`, `https://cdn.jsdelivr.net/gh/yuhonas/free-exercise-db@main/exercises/${path}`, `https://github.com/yuhonas/free-exercise-db/blob/main/exercises/${path}?raw=true`];
}
</script>

<style scoped>
a:focus-visible, button:focus-visible, input:focus-visible, select:focus-visible { outline: 2px solid white; outline-offset: 3px; }
</style>
