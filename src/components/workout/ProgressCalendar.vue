<template>
  <section class="border border-white/25 p-3 sm:p-5 mb-6" aria-label="Workout progress calendar">
    <div class="flex items-center justify-between gap-3 mb-3">
      <h2 class="text-lg sm:text-2xl font-bold">Progress calendar</h2>
      <button :class="buttonClass" @click="goToday">Today</button>
    </div>
    <div class="grid grid-cols-3 divide-x divide-white/20 border-y border-white/20 py-3 mb-3" aria-live="polite">
      <div class="pr-2"><strong class="block text-xl sm:text-2xl tabular-nums">{{ monthSets }}</strong><span class="text-xs text-white/65">Monthly sets</span></div>
      <div class="px-3"><strong class="block text-xl sm:text-2xl tabular-nums">{{ completedDays }}</strong><span class="text-xs text-white/65">Workouts</span></div>
      <div class="pl-3"><strong class="block text-xl sm:text-2xl tabular-nums">{{ bestStreak }}<span class="text-xs font-normal text-white/65 ml-1">days</span></strong><span class="text-xs text-white/65">Best streak</span></div>
    </div>
    <nav class="flex items-center justify-between gap-3 mb-4" aria-label="Select calendar month">
      <button :class="buttonClass" aria-label="Previous month" @click="changeMonth(-1)">‹</button>
      <h3 class="font-bold" aria-live="polite">{{ monthLabel }}</h3>
      <button :class="buttonClass" aria-label="Next month" @click="changeMonth(1)">›</button>
    </nav>
    <div class="grid grid-cols-7 gap-1 sm:gap-2">
      <span v-for="day in weekdayNames" :key="day" class="text-center text-xs sm:text-sm mb-1">{{ day }}</span>
      <div v-for="n in padding" :key="`blank-${n}`" aria-hidden="true" />
      <button v-for="entry in entries" :key="entry.key" class="min-w-0 min-h-12 border p-1 sm:p-3 text-center cursor-pointer rounded-sm"
        :class="[entry.total && entry.done === entry.total ? 'bg-white text-black border-white' : entry.done ? 'bg-white/25 border-white' : 'border-white/30', entry.key === dateKey(selectedDate) ? 'outline-2 outline-white outline-offset-2' : '']"
        :aria-label="`${formatDate(entry.date)}: ${entry.total ? `${entry.done} of ${entry.total} sets` : 'Rest day'}`"
        :aria-pressed="entry.key === dateKey(selectedDate)" :aria-current="entry.key === todayKey ? 'date' : undefined"
        @click="emit('select', entry.date)">
        <span class="block text-sm sm:text-base" :class="entry.key === todayKey ? 'font-bold underline' : ''">{{ entry.date.getDate() }}</span>
        <span class="block text-[10px] sm:text-xs mt-1">{{ entry.total ? `${entry.done}/${entry.total}` : 'Rest' }}</span>
      </button>
    </div>
    <div class="flex flex-wrap gap-x-4 gap-y-2 text-xs text-white/65 mt-4" aria-label="Calendar legend">
      <span class="flex items-center gap-1.5"><i class="w-2.5 h-2.5 border border-white/30" aria-hidden="true" />No sets</span>
      <span class="flex items-center gap-1.5"><i class="w-2.5 h-2.5 bg-white/25 border border-white/50" aria-hidden="true" />In progress</span>
      <span class="flex items-center gap-1.5"><i class="w-2.5 h-2.5 bg-white" aria-hidden="true" />Complete</span>
    </div>
    <details class="text-xs text-white/65 mt-3">
      <summary class="cursor-pointer py-1">How progress works</summary>
      <p class="mt-2 leading-relaxed">Select a date to view its workout. Monthly totals show logged sets and fully completed workouts in the displayed month. Best streak counts consecutive completed training days across your history, through today. Rest days do not break it.</p>
    </details>
  </section>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { weekdayNames, planForWeek, type ScheduleChange } from './plan';
const props = defineProps<{
  weeks: Record<string, Record<string, { sets: number[]; weight: string }>>;
  selectedDate: Date;
  schedules: ScheduleChange[];
}>();
const emit = defineEmits<{ select: [date: Date] }>();
const buttonClass = 'cursor-pointer border border-white rounded-full min-h-11 min-w-11 px-3 text-sm hover:bg-white/10';
const today = new Date();
today.setHours(12, 0, 0, 0);
const month = ref(new Date(props.selectedDate.getFullYear(), props.selectedDate.getMonth(), 1, 12));
watch(() => props.selectedDate, date => { month.value = new Date(date.getFullYear(), date.getMonth(), 1, 12); });
function dateKey(date: Date) { return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`; }
const todayKey = dateKey(today);
const formatDate = (date: Date) => new Intl.DateTimeFormat('en-GB', { dateStyle: 'long' }).format(date);
const monthLabel = computed(() => new Intl.DateTimeFormat('en-GB', { month: 'long', year: 'numeric' }).format(month.value));
const padding = computed(() => (month.value.getDay() + 6) % 7);
function progress(date: Date) {
  const day = (date.getDay() + 6) % 7;
  const monday = new Date(date);
  monday.setDate(monday.getDate() - day);
  const week = props.weeks[`train-v1-${dateKey(monday)}`] || {};
  const days = planForWeek(dateKey(monday), props.schedules);
  const total = days[day][2].reduce((sum, [, count]) => sum + count, 0);
  const done = days[day][2].reduce((sum, [id]) => sum + (week[`${day}-${id}`]?.sets.length || 0), 0);
  return { date, key: dateKey(date), total, done };
}
const entries = computed(() => {
  const count = new Date(month.value.getFullYear(), month.value.getMonth() + 1, 0).getDate();
  return Array.from({ length: count }, (_, i) => progress(new Date(month.value.getFullYear(), month.value.getMonth(), i + 1, 12)));
});
const monthSets = computed(() => entries.value.reduce((sum, day) => sum + day.done, 0));
const completedDays = computed(() => entries.value.filter(day => day.total > 0 && day.done === day.total).length);
const bestStreak = computed(() => {
  // Visit only recorded completed days; missing scheduled days break a streak.
  const completed: Date[] = [];
  for (const key of Object.keys(props.weeks)) {
    const monday = new Date(`${key.slice(9)}T12:00:00`);
    if (!Number.isFinite(monday.getTime()) || monday.getDay() !== 1) continue;
    for (let day = 0; day < 7; day++) {
      const date = new Date(monday);
      date.setDate(date.getDate() + day);
      const entry = progress(date);
      if (date <= today && entry.total > 0 && entry.done === entry.total) completed.push(date);
    }
  }
  completed.sort((a, b) => a.getTime() - b.getTime());
  let best = 0, streak = 0, previous: Date | undefined;
  for (const date of completed) {
    const next = previous && new Date(previous);
    if (next) {
      do { next.setDate(next.getDate() + 1); } while (progress(next).total === 0);
    }
    streak = next && dateKey(next) === dateKey(date) ? streak + 1 : 1;
    best = Math.max(best, streak);
    previous = date;
  }
  return best;
});
function changeMonth(delta: number) { month.value = new Date(month.value.getFullYear(), month.value.getMonth() + delta, 1, 12); }
function goToday() { month.value = new Date(today.getFullYear(), today.getMonth(), 1, 12); emit('select', new Date(today)); }
</script>

<style scoped>
button:focus-visible { outline: 2px solid white; outline-offset: 3px; }
</style>
