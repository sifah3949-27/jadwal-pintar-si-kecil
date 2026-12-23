export const DAYS = [
  { id: "senin", name: "Senin", short: "Sen" },
  { id: "selasa", name: "Selasa", short: "Sel" },
  { id: "rabu", name: "Rabu", short: "Rab" },
  { id: "kamis", name: "Kamis", short: "Kam" },
  { id: "jumat", name: "Jumat", short: "Jum" },
  { id: "sabtu", name: "Sabtu", short: "Sab" },
] as const;

export type DayId = (typeof DAYS)[number]["id"];

export const SUBJECTS = [
  { id: "matematika", name: "Matematika", emoji: "🔢", color: "bg-subject-blue" },
  { id: "bindo", name: "Bahasa Indonesia", emoji: "📖", color: "bg-subject-red" },
  { id: "ipas", name: "IPAS", emoji: "🔬", color: "bg-subject-green" },
  { id: "pancasila", name: "Pendidikan Pancasila", emoji: "🦅", color: "bg-subject-orange" },
  { id: "agama", name: "Pendidikan Agama", emoji: "🕊️", color: "bg-subject-teal" },
  { id: "pjok", name: "PJOK (Olahraga)", emoji: "⚽", color: "bg-subject-lime" },
  { id: "seni", name: "Seni Budaya", emoji: "🎨", color: "bg-subject-pink" },
  { id: "inggris", name: "Bahasa Inggris", emoji: "🔤", color: "bg-subject-purple" },
  { id: "mulok", name: "Muatan Lokal", emoji: "🏡", color: "bg-subject-yellow" },
  { id: "upacara", name: "Upacara", emoji: "🚩", color: "bg-subject-red" },
  { id: "istirahat", name: "Istirahat", emoji: "🍱", color: "bg-subject-gray" },
  { id: "lainnya", name: "Lainnya", emoji: "⭐", color: "bg-subject-yellow" },
] as const;

export type SubjectId = (typeof SUBJECTS)[number]["id"];

export type Lesson = {
  id: string;
  subjectId: SubjectId;
  /** Nama sendiri, dipakai saat mata pelajaran "Lainnya". */
  customName: string;
  start: string; // "HH:MM"
  end: string; // "HH:MM"
};

export type Schedule = Record<DayId, Lesson[]>;

const FALLBACK_SUBJECT = SUBJECTS[SUBJECTS.length - 1] ?? SUBJECTS[0];

export function getSubject(id: string) {
  return SUBJECTS.find((s) => s.id === id) ?? FALLBACK_SUBJECT;
}

export function lessonName(lesson: Lesson) {
  const custom = lesson.customName.trim();
  if (lesson.subjectId === "lainnya" && custom) return custom;
  return getSubject(lesson.subjectId).name;
}

export function toMinutes(time: string) {
  const [h, m] = time.split(":");
  return Number(h) * 60 + Number(m);
}

export function formatTime(time: string) {
  return time.replace(":", ".");
}

export function sortLessons(lessons: Lesson[]) {
  return [...lessons].sort((a, b) => toMinutes(a.start) - toMinutes(b.start));
}

/** Mengembalikan pesan kesalahan, atau null kalau jamnya boleh dipakai. */
export function validateLessonTime(
  start: string,
  end: string,
  others: Pick<Lesson, "start" | "end">[],
): string | null {
  if (!start || !end) return "Isi jam mulai dan jam selesai dulu, ya.";
  const s = toMinutes(start);
  const e = toMinutes(end);
  if (e <= s) return "Jam selesai harus setelah jam mulai.";
  const clash = others.some((o) => s < toMinutes(o.end) && toMinutes(o.start) < e);
  if (clash) return "Jamnya bentrok dengan pelajaran lain di hari ini.";
  return null;
}

/** Hari ini sebagai DayId; Minggu mengembalikan null. */
export function dayFromDate(date: Date): DayId | null {
  const index = date.getDay() - 1; // Senin = 0
  return DAYS[index]?.id ?? null;
}

export type DayLesson = Lesson & { day: DayId };

export function isDayId(value: string): value is DayId {
  return DAYS.some((d) => d.id === value);
}

/** Mengelompokkan pelajaran per hari, tiap hari urut dari jam paling pagi. */
export function groupByDay(lessons: DayLesson[]): Schedule {
  const schedule: Schedule = { senin: [], selasa: [], rabu: [], kamis: [], jumat: [], sabtu: [] };
  for (const lesson of lessons) schedule[lesson.day].push(lesson);
  for (const day of DAYS) schedule[day.id] = sortLessons(schedule[day.id]);
  return schedule;
}
