<template>
  <main class="px-5 sm:px-15 pt-5 pb-10">
    <h1 class="text-3xl sm:text-5xl mb-5 font-bold">Workout Plan &amp; Tracker</h1>
    <div class="flex flex-wrap items-center gap-x-3 gap-y-1 mb-5">
      <p>Muscle-building plan · Rest {{ days.filter(day => !day[2].length).map(day => day[0]).join(" / ") }}</p>
      <button class="underline text-sm cursor-pointer min-h-11" aria-haspopup="dialog" @click="openSettings">Settings</button>
      <a class="underline text-sm inline-flex items-center min-h-11" href="/workout/exercises">All exercises</a>
    </div>

    <section class="border-y border-white/25 py-3 mb-6" aria-label="Weekly summary">
      <div class="flex items-center justify-between gap-3 text-sm">
        <span class="text-white/65">5 days / week · {{ weeklyTotal }} sets</span>
        <span class="shrink-0"><strong>{{ weeklyPercent }}%</strong> this week</span>
      </div>
      <progress class="w-full h-1 mt-2 block" :value="weeklyPercent" max="100" aria-label="Weekly progress" />
    </section>

    <dialog ref="settingsDialog" aria-labelledby="workout-settings-title" class="m-auto w-[calc(100%-2rem)] max-w-lg max-h-[90dvh] overflow-y-auto border border-white/30 bg-black text-white p-5 backdrop:bg-black/80" @click="closeSettingsBackdrop">
      <div class="flex items-center justify-between gap-3">
        <h2 id="workout-settings-title" class="text-xl font-bold">Workout settings</h2>
        <button :class="[buttonClass, 'min-h-11']" @click="settingsDialog?.close()">Close</button>
      </div>
      <h3 class="mt-4 font-semibold">Rest days</h3>
      <p class="text-sm text-white/65 mt-2">Choose two rest days. The five workouts fill the other days in order, Monday to Sunday. Changes start next week ({{ nextWeek }}); earlier weeks keep their schedule.</p>
      <fieldset class="flex flex-wrap gap-2 my-3">
        <legend class="sr-only">Choose two rest days</legend>
        <label v-for="(day, i) in weekdayNames" :key="day" class="flex items-center gap-2 border border-white/30 px-3 min-h-11 cursor-pointer">
          <input v-model="draftRestDays" type="checkbox" :value="i" />{{ day }}
        </label>
      </fieldset>
      <div class="flex flex-wrap gap-3 items-center">
        <button :class="buttonClass" :disabled="!validRestDays(draftRestDays)" @click="saveRestDays">Save rest days</button>
        <button :class="buttonClass" @click="draftRestDays = [0, 1]">Monday &amp; Tuesday</button>
        <span class="text-sm text-white/65" role="status">{{ settingsStatus || `${draftRestDays.length}/2 rest days selected` }}</span>
      </div>
      <section class="mt-5 border-t border-white/25 pt-4 text-sm">
        <h3 class="text-base font-semibold">Workout history CSV</h3>
        <p class="my-2 text-white/70">Export all weeks or import a previous export. Imported entries replace the sets and weight for matching exercises on the same day.</p>
        <div class="flex flex-wrap gap-2">
          <button :class="buttonClass" @click="downloadHistory">Export CSV</button>
          <button :class="buttonClass" :disabled="importing" @click="csvInput?.click()">Import CSV</button>
          <input ref="csvInput" type="file" accept=".csv,text/csv" hidden @change="readHistory" />
        </div>
        <p role="status" class="mt-2">{{ csvStatus }}</p>
      </section>
    </dialog>

    <ProgressCalendar :schedules="schedules" :weeks="history" :selected-date="selectedDate" @select="selectDate" />

    <nav class="flex items-center justify-between gap-3 mb-5" aria-label="Select week">
      <button :class="buttonClass" aria-label="Previous week" @click="changeWeek(-1)">‹</button>
      <span class="text-center text-sm sm:text-base">{{ weekLabel }}</span>
      <button :class="buttonClass" aria-label="Next week" @click="changeWeek(1)">›</button>
    </nav>
    <nav class="grid grid-cols-7 gap-1 sm:gap-3 mb-5" aria-label="Select training day">
      <button v-for="([day, plan], i) in days" :key="day"
        class="border border-white py-3 cursor-pointer min-w-0"
        :class="selected === i ? 'bg-white text-black' : 'hover:bg-white/10'"
        :aria-pressed="selected === i" @click="selected = i">
        <strong class="block text-sm sm:text-base">{{ day }}</strong>
        <span class="block text-[10px] sm:text-sm">{{ plan }}</span>
        <span class="block text-xs mt-1">{{ total(i) ? `${done(i)}/${total(i)}` : '—' }}</span>
      </button>
    </nav>

    <p v-if="!storageOK" class="mb-5 text-yellow-300" role="status">Browser storage is unavailable. Logs will last only for this visit.</p>

    <section v-if="!items.length" class="border border-white p-5">
      <h2 class="text-3xl mb-3">Rest and recover</h2>
      <p>{{ days[selected][0] }} · Enjoy a light walk or gentle stretching, eat enough protein and get 7–9 hours of sleep.</p>
    </section>
    <section v-else>
      <div class="flex justify-between items-end gap-3 mb-3">
        <div><p class="text-sm">{{ days[selected][0] }} · {{ items.length }} exercises</p><h2 class="text-3xl font-bold">{{ days[selected][1] }}</h2></div>
        <span aria-live="polite">{{ done(selected) }} / {{ total(selected) }} sets</span>
      </div>
      <progress class="w-full h-2 mb-5" :value="done(selected)" :max="total(selected)" aria-label="Daily completed sets" />
      <div class="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <article v-for="([id, count, reps], index) in items" :key="`${selected}-${id}`" class="border border-white">
          <div class="grid grid-cols-2 gap-px border-b border-white">
            <div v-for="position in [0, 1]" :key="position" class="relative aspect-[1.5] bg-white/5">
              <button v-if="attempt(id, position) < 3" class="w-full h-full cursor-zoom-in" :aria-label="`Enlarge ${ex[id][0]}, position ${position + 1}`" @click="openPhoto(id, position)">
                <img class="w-full h-full object-contain" :src="photoURL(id, position)" :alt="`${ex[id][0]} — position ${position + 1}`" referrerpolicy="no-referrer" loading="lazy" @error="photoAttempts[`${id}-${position}`] = attempt(id, position) + 1" />
              </button>
              <div v-else class="h-full flex flex-col items-center justify-center p-3 text-center text-sm">
                <span>Photo could not load.</span><a class="underline" :href="photoURLs(id, position)[0]" target="_blank" rel="noopener noreferrer">Open photo ↗</a>
              </div>
              <span class="absolute bottom-2 left-2 bg-black text-white px-2 text-xs pointer-events-none">0{{ position + 1 }}</span>
            </div>
          </div>
          <div class="p-5">
            <div class="flex justify-between gap-3 text-sm mb-2"><span>Exercise {{ index + 1 }}</span><span>{{ ex[id][1] }}</span></div>
            <h3 class="text-2xl font-bold">{{ ex[id][0] }}</h3>
            <p class="my-3"><strong class="text-xl">{{ count }} × {{ reps }}</strong> <span class="text-sm">Sets × reps</span></p>
            <p class="mb-3">{{ ex[id][3] }}</p>
            <a class="underline" :href="demoVideos[id]" target="_blank" rel="noopener noreferrer">Watch demo video ↗</a>
            <div class="flex flex-wrap gap-2 my-4">
              <button v-for="n in count" :key="n" :class="[buttonClass, record(selected, id).sets.includes(n - 1) ? 'bg-white text-black' : '']"
                :aria-label="`${ex[id][0]} set ${n}`" :aria-pressed="record(selected, id).sets.includes(n - 1)" @click="toggleSet(id, n - 1)">{{ record(selected, id).sets.includes(n - 1) ? '✓' : n }}</button>
              <button :class="buttonClass" @click="toggleAll(id, count)">{{ record(selected, id).sets.length === count ? 'Uncheck all' : 'Complete all' }}</button>
            </div>
            <div class="flex items-center justify-between gap-2">
              <label class="flex min-w-0 items-center gap-2">Weight (kg)
                <input class="border border-white bg-black text-white px-2 py-1 w-24 min-w-12 shrink" type="number" min="0" max="999" step="0.25" inputmode="decimal" placeholder="—" :value="record(selected, id).weight" @input="setWeight(id, $event)" />
              </label>
              <RestTimer :key="storageKey" :exercise="ex[id][0]" />
            </div>
          </div>
        </article>
      </div>
    </section>
    <div class="flex justify-end mt-5"><button :class="buttonClass" @click="resetWeek">Reset this week</button></div>
    <aside class="border border-white p-5 mt-10">
      <h2 class="text-3xl text-center mb-3">Training guidelines</h2>
      <p class="mb-3">Warm up for 5–10 minutes and gradually increase the load before your working sets. Rest 2–3 minutes for compound exercises and 60–90 seconds for isolation exercises. Leave 2–3 reps in reserve (RIR 2–3). Increase the weight once you reach the top of the rep range on every set with good form.</p>
      <p class="mb-3">If you are new to this program or struggling to recover, start with one fewer set per exercise. You do not need to force yourself to complete every planned set.</p>
      <p>If you experience chest pain, unusual shortness of breath or dizziness, stop exercising and seek medical evaluation before resuming strenuous training.</p>
    </aside>
    <footer class="text-sm mt-5">Photos: <a class="underline" href="https://github.com/yuhonas/free-exercise-db" target="_blank" rel="noopener noreferrer">Free Exercise DB</a> · Video demos from Muscle &amp; Strength and YouTube require internet access. Workout logs are saved in this browser.</footer>
    <dialog ref="dialog" class="m-auto max-w-[94vw] max-h-[94vh] border border-white bg-black text-white p-5 backdrop:bg-black/80" @click="closeBackdrop">
      <button :class="[buttonClass, 'block ml-auto mb-3']" @click="dialog?.close()">Close ✕</button>
      <img v-if="largePhoto" :src="largePhoto.src" :alt="largePhoto.alt" class="max-w-[80vw] max-h-[70vh] object-contain" />
      <p class="mt-3">{{ largePhoto?.alt }}</p>
    </dialog>
  </main>
</template>

<script setup lang="ts">
import RestTimer from './RestTimer.vue';
import { computed, ref } from 'vue';
import { ex, demoVideos, weekdayNames, planForWeek, restDaysForWeek, validRestDays, type ScheduleChange } from './plan';
import { exportHistory, importHistory, type Log, type Week } from './historyCsv';
import ProgressCalendar from './ProgressCalendar.vue';

const buttonClass = 'cursor-pointer border border-white rounded-full px-4 py-1 transition-all duration-300 ease-in-out disabled:opacity-40 disabled:cursor-not-allowed';

const selected = ref((new Date().getDay() + 6) % 7);
const offset = ref(0);
const storageOK = ref(true);
const memory: Record<string, Week> = {};
const data = ref<Week>({});
const history = ref<Record<string, Week>>({});
const schedules = ref<ScheduleChange[]>([]);
try {
  const stored = JSON.parse(localStorage.getItem('train-schedules-v1') || '[]');
  if (Array.isArray(stored)) schedules.value = stored.filter(change => change && typeof change.week === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(change.week) && validRestDays(change.restDays));
} catch { /* Use the default Monday/Tuesday schedule. */ }
const nextWeek = (() => {
  const date = new Date();
  date.setDate(date.getDate() - (date.getDay() + 6) % 7 + 7);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
})();
const draftRestDays = ref([...restDaysForWeek(nextWeek, schedules.value)]);
const settingsStatus = ref('');
const settingsDialog = ref<HTMLDialogElement>();
function openSettings() {
  draftRestDays.value = [...restDaysForWeek(nextWeek, schedules.value)];
  settingsStatus.value = '';
  settingsDialog.value?.showModal();
}
function closeSettingsBackdrop(event: MouseEvent) {
  if (event.target !== settingsDialog.value) return;
  const bounds = settingsDialog.value.getBoundingClientRect();
  if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) settingsDialog.value.close();
}
function saveRestDays() {
  if (!validRestDays(draftRestDays.value)) return;
  schedules.value = [...schedules.value.filter(change => change.week !== nextWeek), { week: nextWeek, restDays: [...draftRestDays.value].sort() }];
  try {
    localStorage.setItem('train-schedules-v1', JSON.stringify(schedules.value));
    settingsStatus.value = `Saved. Starts ${nextWeek}.`;
  } catch { settingsStatus.value = 'Applied for this visit only; browser storage is unavailable.'; }
}

const start = computed(() => {
  const date = new Date();
  date.setHours(12, 0, 0, 0);
  date.setDate(date.getDate() - (date.getDay() + 6) % 7 + offset.value * 7);
  return date;
});
const storageKey = computed(() => {
  const d = start.value;
  return `train-v1-${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
});
const days = computed(() => planForWeek(storageKey.value.slice(9), schedules.value));
const weekLabel = computed(() => {
  const end = new Date(start.value);
  end.setDate(end.getDate() + 6);
  const fmt = (d: Date) => new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }).format(d);
  return `${fmt(start.value)} – ${fmt(end)}`;
});
function load() {
  let raw: any = memory[storageKey.value] || history.value[storageKey.value] || {};
  if (storageOK.value) {
    try { raw = JSON.parse(localStorage.getItem(storageKey.value) || '{}'); }
    catch { storageOK.value = false; }
  }
  data.value = normalizeWeek(raw, storageKey.value);
  history.value[storageKey.value] = data.value;
}
function normalizeWeek(raw: any, key: string): Week {
  const clean: Week = {};
  planForWeek(key.slice(9), schedules.value).forEach(([, , exercises], day) => exercises.forEach(([id, count]) => {
    const value = raw?.[`${day}-${id}`];
    if (!value || !Array.isArray(value.sets)) return;
    clean[`${day}-${id}`] = {
      sets: [...new Set<number>(value.sets.filter((n: unknown) => typeof n === 'number' && Number.isInteger(n) && n >= 0 && n < count))],
      weight: value.weight !== '' && Number.isFinite(Number(value.weight)) && Number(value.weight) >= 0 && Number(value.weight) <= 999 ? String(value.weight) : '',
    };
  }));
  return clean;
}
const csvInput = ref<HTMLInputElement>();
const csvStatus = ref('');
const importing = ref(false);
function downloadHistory() {
  const url = URL.createObjectURL(new Blob([exportHistory(history.value)], { type: 'text/csv;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = 'workout-history.csv';
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
async function readHistory(event: Event) {
  const input = event.target as HTMLInputElement;
  const file = input.files?.[0];
  if (!file) return;
  importing.value = true;
  try {
    const weeks = importHistory(await file.text(), schedules.value);
    const mergedWeeks: Record<string, Week> = {};
    let count = 0;
    for (const [key, entries] of Object.entries(weeks)) {
      let existing = history.value[key] || {};
      if (storageOK.value) {
        const stored = localStorage.getItem(key);
        if (stored) existing = normalizeWeek(JSON.parse(stored), key);
      }
      mergedWeeks[key] = { ...existing, ...entries };
      count += Object.keys(entries).length;
    }
    for (const [key, merged] of Object.entries(mergedWeeks)) {
      if (storageOK.value) {
        try { localStorage.setItem(key, JSON.stringify(merged)); }
        catch { storageOK.value = false; }
      }
      history.value[key] = memory[key] = merged;
      if (key === storageKey.value) data.value = merged;
    }
    csvStatus.value = `Imported ${count} exercise entries.` + (storageOK.value ? '' : ' Browser storage is unavailable. Keep your CSV for future visits.');
  } catch (error) {
    csvStatus.value = error instanceof Error ? error.message : 'Could not read the CSV file.';
  } finally {
    importing.value = false;
    input.value = '';
  }
}
function save() {
  history.value[storageKey.value] = data.value;
  memory[storageKey.value] = structuredClone(JSON.parse(JSON.stringify(data.value)));
  try { if (storageOK.value) localStorage.setItem(storageKey.value, JSON.stringify(data.value)); }
  catch { storageOK.value = false; }
}
try {
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i)!;
    if (!/^train-v1-\d{4}-\d{2}-\d{2}$/.test(key)) continue;
    try { history.value[key] = normalizeWeek(JSON.parse(localStorage.getItem(key) || '{}'), key); }
    catch { /* Ignore a damaged week while preserving other history. */ }
  }
} catch { storageOK.value = false; }
load();
const selectedDate = computed(() => {
  const date = new Date(start.value);
  date.setDate(date.getDate() + selected.value);
  return date;
});
function selectDate(date: Date) {
  const base = new Date();
  base.setHours(12, 0, 0, 0);
  base.setDate(base.getDate() - (base.getDay() + 6) % 7);
  selected.value = (date.getDay() + 6) % 7;
  // Calendar-day arithmetic avoids daylight-saving offsets between weeks.
  const utc = (d: Date) => Date.UTC(d.getFullYear(), d.getMonth(), d.getDate());
  offset.value = Math.round((utc(date) - utc(base) - selected.value * 86400000) / 604800000);
  load();
}
const items = computed(() => days.value[selected.value][2]);
const record = (day: number, id: string): Log => data.value[`${day}-${id}`] || { sets: [], weight: '' };
const total = (day: number) => days.value[day][2].reduce((sum, [, count]) => sum + count, 0);
const done = (day: number) => days.value[day][2].reduce((sum, [id]) => sum + record(day, id).sets.length, 0);
const weeklyTotal = computed(() => days.value.reduce((sum, _, day) => sum + total(day), 0));
const weeklyPercent = computed(() => Math.round(days.value.reduce((sum, _, day) => sum + done(day), 0) / weeklyTotal.value * 100));
function update(id: string, log: Log) { data.value[`${selected.value}-${id}`] = log; save(); }
function toggleSet(id: string, n: number) {
  const log = record(selected.value, id);
  update(id, { ...log, sets: log.sets.includes(n) ? log.sets.filter(s => s !== n) : [...log.sets, n] });
}
function toggleAll(id: string, count: number) {
  const log = record(selected.value, id);
  update(id, { ...log, sets: log.sets.length === count ? [] : Array.from({ length: count }, (_, i) => i) });
}
function setWeight(id: string, event: Event) {
  const input = event.target as HTMLInputElement;
  if (input.validity.valid) update(id, { ...record(selected.value, id), weight: input.value });
}
function changeWeek(delta: number) { offset.value += delta; load(); }
function resetWeek() { if (confirm('Reset all saved weights and completed sets for this week?')) { data.value = {}; save(); } }

const photoAttempts = ref<Record<string, number>>({});
const attempt = (id: string, p: number) => photoAttempts.value[`${id}-${p}`] || 0;
function photoURLs(id: string, p: number) {
  const path = `${encodeURIComponent(ex[id][2])}/${p}.jpg`;
  return [`https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/exercises/${path}`, `https://cdn.jsdelivr.net/gh/yuhonas/free-exercise-db@main/exercises/${path}`, `https://github.com/yuhonas/free-exercise-db/blob/main/exercises/${path}?raw=true`];
}
const photoURL = (id: string, p: number) => photoURLs(id, p)[attempt(id, p)];
const dialog = ref<HTMLDialogElement>();
const largePhoto = ref<{ src: string; alt: string }>();
function openPhoto(id: string, p: number) {
  largePhoto.value = { src: photoURL(id, p), alt: `${ex[id][0]} — position ${p + 1}` };
  dialog.value?.showModal();
}
function closeBackdrop(event: MouseEvent) { if (event.target === dialog.value) dialog.value?.close(); }
</script>

<style scoped>
progress { accent-color: white; }
button:focus-visible, a:focus-visible, input:focus-visible { outline: 2px solid white; outline-offset: 3px; }
</style>
