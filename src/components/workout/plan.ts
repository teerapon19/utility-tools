export type ExerciseSet = [string, number, string];
export const ex: Record<string, string[]> ={
 bench:['Bench Press','Chest · Front delts · Triceps','Barbell_Bench_Press_-_Medium_Grip','Plant your feet, retract your shoulder blades and lower the bar toward your chest with control.','bench'],
 chest:['Standing Cable Chest Press','Chest · Front delts · Triceps','Standing_Cable_Chest_Press','Set the pulleys at chest height. Use a staggered stance, brace your core, press forward and return slowly.','chest'],
 lat:['Wide Grip Lat Pulldown','Back · Biceps','Wide-Grip_Lat_Pulldown','Pull the bar toward your upper chest. Avoid pulling behind your neck or swinging your torso.','lat'],
 row:['Narrow Grip Seated Row','Back · Biceps','Seated_Cable_Rows','Pull the handle toward your abdomen, keeping your elbows close and avoiding excessive torso movement.','row'],
 curl:['Barbell Curl','Biceps','Barbell_Curl','Keep your elbows close to your torso and avoid swinging your hips.','curl'],
 tri:['Triceps Pushdown','Triceps','Triceps_Pushdown','Keep your elbows by your sides and extend them downward with control.','tri'],
 rear:['Seated Dumbbell Rear Delt Raise','Rear delts','Seated_Bent-Over_Rear_Delt_Raise','Sit and hinge forward at the hips, keep a neutral back and raise your arms out to the sides.','rear'],
 lateral:['Dumbbell Lateral Raise','Side delts','Side_Lateral_Raise','Stand upright and raise your arms to shoulder height with a slight bend in your elbows.','lateral'],
 squat:['Barbell Squat','Quads · Glutes','Barbell_Squat','Brace your core and keep your knees tracking in the same direction as your toes.','squat'],
 rdl:['Romanian Deadlift','Hamstrings · Glutes','Romanian_Deadlift','Push your hips back with a slight knee bend and keep the bar close to your legs.','rdl'],
 legcurl:['Seated Leg Curl','Hamstrings','Seated_Leg_Curl','Keep your back against the seat and your thighs under the restraint. Curl the pad down and back, then return slowly.','legcurl'],
 calf:['Standing Dumbbell Calf Raise','Calves','Standing_Dumbbell_Calf_Raise','Hold dumbbells at your sides on a flat surface or stable platform. Raise your heels, hold for one second and lower slowly.','calf'],
 abs:['Leg Raises on Bench','Abs · Hip flexors','Flat_Bench_Lying_Leg_Raise','Keep your pelvis tucked, avoid arching your lower back and lower your legs only as far as you can control.','abs']};
export const demoVideos: Record<string, string> ={
  "bench": "https://www.muscleandstrength.com/exercises/barbell-bench-press.html",
  "chest": "https://www.youtube.com/watch?v=u74FbPhR8iE",
  "lat": "https://www.muscleandstrength.com/node/49064",
  "row": "https://cdn.muscleandstrength.com/exercises/seated-row.html",
  "curl": "https://www.muscleandstrength.com/node/3569",
  "tri": "https://www.muscleandstrength.com/exercises/tricep-extension.html",
  "rear": "https://www.youtube.com/watch?v=XO9Y7fyvALg",
  "lateral": "https://www.muscleandstrength.com/exercises/dumbbell-lateral-raise.html",
  "squat": "https://cdn.muscleandstrength.com/exercises/squat.html",
  "rdl": "https://www.muscleandstrength.com/exercises/romanian-deadlift",
  "legcurl": "https://www.muscleandstrength.com/exercises/seated-leg-curl.html",
  "calf": "https://www.youtube.com/watch?v=xzhX4SQEMvM",
  "abs": "https://www.muscleandstrength.com/exercises/lying-bench-leg-raise.html"
};
const A: ExerciseSet[] =[['bench',3,'8–12'],['chest',2,'10–12'],['lat',3,'10–12'],['curl',3,'10–12'],['tri',3,'10–12'],['rear',3,'12–15'],['lateral',3,'12–15']];
const B: ExerciseSet[] =[['bench',3,'8–12'],['row',4,'10–12'],['lat',2,'10–12'],['curl',3,'10–12'],['tri',3,'10–12'],['rear',3,'12–15'],['lateral',3,'12–15']];
const L: ExerciseSet[] =[['squat',4,'8–12'],['rdl',3,'8–12'],['legcurl',3,'10–12'],['calf',3,'12–20'],['abs',3,'12–15']];
export const days: [string, string, ExerciseSet[]][] =[['Mon','Rest',[]],['Tue','Rest',[]],['Wed','Upper A',A],['Thu','Lower',L],['Fri','Upper B',B],['Sat','Lower',L],['Sun','Upper A',A]];

export const weekdayNames = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
export type ScheduleChange = { week: string; restDays: number[] };
export function validRestDays(value: unknown): value is number[] {
  return Array.isArray(value) && value.length === 2 && new Set(value).size === 2 && value.every(n => Number.isInteger(n) && n >= 0 && n < 7);
}
export function restDaysForWeek(week: string, changes: ScheduleChange[]) {
  return [...changes].sort((a, b) => a.week.localeCompare(b.week)).filter(change => change.week <= week).at(-1)?.restDays || [0, 1];
}
export function planForWeek(week: string, changes: ScheduleChange[]): typeof days {
  const rest = restDaysForWeek(week, changes);
  const workouts: [string, ExerciseSet[]][] = [['Upper A', A], ['Lower', L], ['Upper B', B], ['Lower', L], ['Upper A', A]];
  let index = 0;
  return weekdayNames.map((day, i) => rest.includes(i) ? [day, 'Rest', []] : [day, ...workouts[index++]]);
}
