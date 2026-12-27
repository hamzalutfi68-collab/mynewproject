// اليوم نص "YYYY-MM-DD" بتوقيت الحساب الإعلاني، متل ما بترجّعه ميتا. هيك ما بيتغيّر مع توقيت السيرفر.
export type Day = string;
export type DayRange = { from: Day; to: Day };

export function addDays(day: Day, count: number): Day {
  const date = new Date(`${day}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + count);
  return date.toISOString().slice(0, 10);
}

/** 0 = الأحد. */
export const weekday = (day: Day): number => new Date(`${day}T00:00:00Z`).getUTCDay();

export function dayIn(timeZone: string, now: Date): Day {
  const parts = new Intl.DateTimeFormat("en", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(now);
  const part = (type: string) => parts.find((p) => p.type === type)!.value;
  return `${part("year")}-${part("month")}-${part("day")}`;
}

/** الأسبوع اللي فيه هاليوم، من الأحد للسبت. */
export function weekOf(day: Day): DayRange {
  const from = addDays(day, -weekday(day));
  return { from, to: addDays(from, 6) };
}

/** آخر أسبوع خلص. الأسبوع الحالي ما منعرضه لأن أرقامه ناقصة. */
export const lastFullWeek = (today: Day): DayRange => weekOf(addDays(today, -7));

export function formatDay(day: Day): string {
  return new Intl.DateTimeFormat("ar-SY-u-nu-latn", { day: "numeric", month: "long", timeZone: "UTC" }).format(new Date(`${day}T00:00:00Z`));
}
