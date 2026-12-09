import { planForWeek, weekdayNames, type ScheduleChange } from './plan';

export type Log = { sets: number[]; weight: string };
export type Week = Record<string, Log>;
type History = Record<string, Week>;

const header = ['week_start', 'day', 'exercise_id', 'completed_sets', 'weight_kg'];

export function exportHistory(history: History) {
  const rows = [header];
  for (const key of Object.keys(history).sort()) {
    for (const [entry, log] of Object.entries(history[key]).sort(([a], [b]) => a.localeCompare(b))) {
      if (!log.sets.length && log.weight === '') continue;
      const [day, id] = entry.split('-');
      const sets = [...log.sets].sort((a, b) => a - b).map(n => n + 1).join(' ');
      rows.push([key.slice(9), weekdayNames[Number(day)], id, sets, log.weight]);
    }
  }
  return rows.map(row => row.join(',')).join('\r\n') + '\r\n';
}

export function importHistory(csv: string, schedules: ScheduleChange[]): History {
  const lines = csv.replace(/^\uFEFF/, '').trimEnd().split(/\r\n|\n|\r/);
  // Each supported field is a single-line value without embedded commas or quotes.
  const fields = (line: string) => line.split(',').map(value => value.trim().replace(/^"([^"]*)"$/, '$1').trim());
  if (fields(lines[0]).join(',') !== header.join(',')) throw new Error('Expected the header from a workout history export.');
  const result: History = {};
  for (const [index, line] of lines.slice(1).entries()) {
    if (!line.trim()) continue;
    const row = fields(line);
    const [week, weekday, id, completed, weight] = row;
    const fail = (reason: string): never => { throw new Error(`Row ${index + 2}: ${reason}`); };
    if (row.length !== header.length) fail('Expected five columns.');
    const date = new Date(week + 'T00:00:00Z');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(week) || date.getUTCDay() !== 1 || !date.toISOString().startsWith(week)) fail('Week start must be a valid Monday.');
    const day = weekdayNames.indexOf(weekday);
    const exercise = planForWeek(week, schedules)[day]?.[2].find(([exerciseId]) => exerciseId === id);
    if (!exercise) throw new Error(`Row ${index + 2}: Exercise does not match the workout schedule for this day.`);
    const sets = completed ? completed.split(/\s+/).map(Number) : [];
    if (sets.some(n => !Number.isInteger(n) || n < 1 || n > exercise[1]) || new Set(sets).size !== sets.length) fail('Invalid completed sets.');
    if (weight && (!Number.isFinite(Number(weight)) || Number(weight) < 0 || Number(weight) > 999)) fail('Weight must be between 0 and 999 kg.');
    const entries = result['train-v1-' + week] ??= {};
    const entry = day + '-' + id;
    if (entry in entries) fail('Duplicate exercise for this day.');
    entries[entry] = { sets: sets.map(n => n - 1), weight: weight ? String(Number(weight)) : '' };
  }
  return result;
}
