import { describe, expect, it } from "vitest";
import { dayFromDate, groupByDay, sortLessons, validateLessonTime, type Lesson } from "@/lib/schedule";

const lesson = (start: string, end: string): Lesson => ({
  id: start,
  subjectId: "matematika",
  customName: "",
  start,
  end,
});

describe("jadwal", () => {
  it("menolak jam selesai yang tidak setelah jam mulai", () => {
    expect(validateLessonTime("08:00", "08:00", [])).not.toBeNull();
    expect(validateLessonTime("09:00", "08:00", [])).not.toBeNull();
    expect(validateLessonTime("08:00", "09:00", [])).toBeNull();
  });

  it("menolak jam yang bentrok, tapi boleh berurutan", () => {
    const others = [lesson("08:00", "09:00")];
    expect(validateLessonTime("08:30", "09:30", others)).not.toBeNull();
    expect(validateLessonTime("09:00", "10:00", others)).toBeNull();
    expect(validateLessonTime("07:00", "08:00", others)).toBeNull();
  });

  it("mengurutkan pelajaran dari jam paling pagi", () => {
    const sorted = sortLessons([lesson("10:00", "11:00"), lesson("07:00", "08:00")]);
    expect(sorted.map((l) => l.start)).toEqual(["07:00", "10:00"]);
  });

  it("mengenali hari, Minggu tidak punya jadwal", () => {
    expect(dayFromDate(new Date(2026, 11, 23))).toBe("rabu");
    expect(dayFromDate(new Date(2026, 11, 27))).toBeNull();
  });

  it("mengelompokkan pelajaran per hari", () => {
    const grouped = groupByDay([
      { ...lesson("09:00", "10:00"), day: "rabu" },
      { ...lesson("07:00", "08:00"), day: "rabu" },
      { ...lesson("07:00", "08:00"), day: "senin" },
    ]);
    expect(grouped.rabu.map((l) => l.start)).toEqual(["07:00", "09:00"]);
    expect(grouped.senin).toHaveLength(1);
    expect(grouped.sabtu).toEqual([]);
  });
});
