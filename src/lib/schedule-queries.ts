import { queryOptions } from "@tanstack/react-query";

import { supabase } from "@/integrations/supabase/client";
import { getSubject, isDayId, type DayLesson } from "@/lib/schedule";

export const lessonsQuery = queryOptions({
  queryKey: ["lessons"],
  queryFn: async (): Promise<DayLesson[]> => {
    const { data, error } = await supabase
      .from("lessons")
      .select("id, day, subject_id, custom_name, start_time, end_time")
      .order("start_time")
      .order("id");
    if (error) throw new Error(error.message);
    const lessons: DayLesson[] = [];
    for (const row of data) {
      if (!isDayId(row.day)) continue;
      lessons.push({
        id: row.id,
        day: row.day,
        subjectId: getSubject(row.subject_id).id,
        customName: row.custom_name,
        start: row.start_time,
        end: row.end_time,
      });
    }
    return lessons;
  },
});

export const classSettingsQuery = queryOptions({
  queryKey: ["class-settings"],
  queryFn: async () => {
    const { data, error } = await supabase
      .from("class_settings")
      .select("class_name, school_name")
      .maybeSingle();
    if (error) throw new Error(error.message);
    return { className: data?.class_name ?? "", schoolName: data?.school_name ?? "" };
  },
});

export const guruExistsQuery = queryOptions({
  queryKey: ["guru-exists"],
  queryFn: async () => {
    const { data, error } = await supabase.rpc("guru_exists");
    if (error) throw new Error(error.message);
    return data === true;
  },
});
