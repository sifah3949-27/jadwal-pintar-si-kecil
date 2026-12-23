import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { Link, createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Plus, Trash2 } from "lucide-react";

import { RouteError, RouteNotFound } from "@/components/route-states";
import { useGuru } from "@/hooks/use-guru";
import { supabase } from "@/integrations/supabase/client";
import { classSettingsQuery, lessonsQuery } from "@/lib/schedule-queries";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  DAYS,
  SUBJECTS,
  dayFromDate,
  formatTime,
  getSubject,
  groupByDay,
  lessonName,
  validateLessonTime,
  type DayId,
  type Lesson,
  type SubjectId,
} from "@/lib/schedule";
import { cn } from "@/lib/utils";

const TITLE = "Jadwal Pelajaran Kelas — Jadwal Mata Pelajaran SD";
const DESCRIPTION =
  "Jadwal mata pelajaran kelas SD dari Senin sampai Sabtu. Warna-warni dan mudah dibaca murid serta orang tua.";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  loader: async ({ context }) => {
    await Promise.all([
      context.queryClient.ensureQueryData(lessonsQuery),
      context.queryClient.ensureQueryData(classSettingsQuery),
    ]);
  },
  component: Index,
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
});

type Editing = { day: DayId; lesson: Lesson | null };

function Index() {
  const queryClient = useQueryClient();
  const { data: lessons } = useSuspenseQuery(lessonsQuery);
  const { data: settings } = useSuspenseQuery(classSettingsQuery);
  const { ready, signedIn, isGuru } = useGuru();
  const schedule = groupByDay(lessons);

  const [selected, setSelected] = useState<DayId>("senin");
  const [today, setToday] = useState<DayId | null>(null);
  const [editing, setEditing] = useState<Editing | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);

  useEffect(() => {
    const now = dayFromDate(new Date());
    setToday(now);
    if (now) setSelected(now);
  }, []);

  const saveLesson = useMutation({
    mutationFn: async ({ day, lesson, isNew }: { day: DayId; lesson: Lesson; isNew: boolean }) => {
      const values = {
        day,
        subject_id: lesson.subjectId,
        custom_name: lesson.customName,
        start_time: lesson.start,
        end_time: lesson.end,
      };
      const { error } = isNew
        ? await supabase.from("lessons").insert(values)
        : await supabase.from("lessons").update(values).eq("id", lesson.id);
      if (error) throw new Error(error.message);
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: lessonsQuery.queryKey });
      setEditing(null);
    },
    onError: () => setSaveError("Belum tersimpan. Coba lagi, ya."),
  });

  const deleteLesson = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("lessons").delete().eq("id", id);
      if (error) throw new Error(error.message);
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: lessonsQuery.queryKey });
      setEditing(null);
    },
    onError: () => setSaveError("Belum terhapus. Coba lagi, ya."),
  });

  function openEditor(next: Editing) {
    setSaveError(null);
    setEditing(next);
  }

  return (
    <div className="min-h-screen bg-background pb-16">
      <header className="border-b-2 border-foreground bg-primary text-primary-foreground">
        <div className="mx-auto max-w-6xl px-4 pt-8 pb-6">
          <p className="font-display text-sm font-semibold tracking-wide uppercase opacity-90">
            🎒 Jadwal Pelajaran
          </p>
          <h1 className="font-display mt-1 text-4xl leading-none font-extrabold sm:text-5xl">
            Jadwal Kelas Kita
          </h1>
          {isGuru ? (
            <ClassSettingsForm key={`${settings.className}|${settings.schoolName}`} settings={settings} />
          ) : (
            <p className="font-display mt-2 text-xl font-bold">
              {[settings.className, settings.schoolName].filter(Boolean).join(" · ")}
            </p>
          )}
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 pt-5">
        <nav aria-label="Pilih hari" className="grid grid-cols-6 gap-1.5 lg:hidden">
          {DAYS.map((day) => {
            const active = day.id === selected;
            return (
              <button
                key={day.id}
                type="button"
                aria-pressed={active}
                aria-label={day.name}
                onClick={() => setSelected(day.id)}
                className={cn(
                  "font-display relative rounded-xl border-2 border-foreground py-2.5 text-sm font-bold transition-transform",
                  active
                    ? "shadow-pop-sm -translate-y-0.5 bg-accent text-accent-foreground"
                    : "bg-card text-card-foreground",
                )}
              >
                {day.short}
                {day.id === today && (
                  <span className="absolute -top-1.5 -right-1.5 size-3.5 rounded-full border-2 border-foreground bg-destructive" />
                )}
              </button>
            );
          })}
        </nav>

        <div className="mt-5 grid gap-5 lg:mt-2 lg:grid-cols-3">
          {DAYS.map((day) => (
            <section
              key={day.id}
              aria-label={day.name}
              className={cn(
                "shadow-pop rounded-3xl border-2 border-foreground bg-card p-4 text-card-foreground",
                day.id !== selected && "hidden lg:block",
              )}
            >
              <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2">
                <div className="flex min-w-0 items-center gap-2">
                  <h2 className="font-display truncate text-2xl font-extrabold">{day.name}</h2>
                  {day.id === today && (
                    <span className="shrink-0 rounded-full border-2 border-foreground bg-accent px-2 py-0.5 text-xs font-bold text-accent-foreground">
                      Hari ini
                    </span>
                  )}
                </div>
                {isGuru && (
                  <Button
                    size="sm"
                    onClick={() => openEditor({ day: day.id, lesson: null })}
                    aria-label={`Tambah pelajaran hari ${day.name}`}
                    className="shrink-0 border-2 border-foreground font-bold"
                  >
                    <Plus /> Tambah
                  </Button>
                )}
              </div>

              {schedule[day.id].length === 0 ? (
                <p className="mt-4 rounded-2xl border-2 border-dashed border-border px-4 py-8 text-center text-muted-foreground">
                  Belum ada pelajaran di hari ini. 🎉
                </p>
              ) : (
                <ol className="mt-4 space-y-2.5">
                  {schedule[day.id].map((lesson) => {
                    const subject = getSubject(lesson.subjectId);
                    return (
                      <li key={lesson.id}>
                        {isGuru ? (
                          <button
                            type="button"
                            onClick={() => openEditor({ day: day.id, lesson })}
                            aria-label={`Ubah ${lessonName(lesson)}`}
                            className={cn(ROW, "transition-transform active:translate-y-0.5", subject.color)}
                          >
                            <LessonRow lesson={lesson} />
                          </button>
                        ) : (
                          <div className={cn(ROW, subject.color)}>
                            <LessonRow lesson={lesson} />
                          </div>
                        )}
                      </li>
                    );
                  })}
                </ol>
              )}
            </section>
          ))}
        </div>

        <footer className="mt-8 text-center text-sm text-muted-foreground">
          {!ready ? null : isGuru ? (
            <p>
              Ketuk pelajaran untuk mengubah atau menghapusnya.{" "}
              <SignOutButton />
            </p>
          ) : signedIn ? (
            <p>
              Akun ini bukan akun guru, jadi hanya bisa melihat. <SignOutButton />
            </p>
          ) : (
            <Link to="/masuk" className="font-semibold underline underline-offset-4">
              Masuk sebagai guru
            </Link>
          )}
        </footer>
      </main>

      {editing && (
        <LessonDialog
          key={editing.lesson?.id ?? `baru-${editing.day}`}
          editing={editing}
          others={schedule[editing.day].filter((l) => l.id !== editing.lesson?.id)}
          saving={saveLesson.isPending || deleteLesson.isPending}
          saveError={saveError}
          onClose={() => setEditing(null)}
          onSave={(lesson) => {
            setSaveError(null);
            saveLesson.mutate({ day: editing.day, lesson, isNew: editing.lesson === null });
          }}
          onDelete={(id) => {
            setSaveError(null);
            deleteLesson.mutate(id);
          }}
        />
      )}
    </div>
  );
}

const ROW =
  "grid w-full grid-cols-[auto_minmax(0,1fr)] items-center gap-3 rounded-2xl border-2 border-foreground px-3 py-2.5 text-left text-foreground";

function LessonRow({ lesson }: { lesson: Lesson }) {
  const subject = getSubject(lesson.subjectId);
  return (
    <>
      <span
        aria-hidden
        className="grid size-11 shrink-0 place-items-center rounded-full border-2 border-foreground bg-card text-2xl"
      >
        {subject.emoji}
      </span>
      <span className="min-w-0">
        <span className="font-display block truncate text-lg leading-tight font-bold">
          {lessonName(lesson)}
        </span>
        <span className="block text-sm font-semibold tabular-nums opacity-80">
          {formatTime(lesson.start)} – {formatTime(lesson.end)}
        </span>
      </span>
    </>
  );
}

function SignOutButton() {
  return (
    <button
      type="button"
      onClick={() => void supabase.auth.signOut()}
      className="font-semibold underline underline-offset-4"
    >
      Keluar
    </button>
  );
}

function ClassSettingsForm({ settings }: { settings: { className: string; schoolName: string } }) {
  const queryClient = useQueryClient();
  const [className, setClassName] = useState(settings.className);
  const [schoolName, setSchoolName] = useState(settings.schoolName);
  const changed = className !== settings.className || schoolName !== settings.schoolName;

  const save = useMutation({
    mutationFn: async () => {
      const { error } = await supabase
        .from("class_settings")
        .update({ class_name: className.trim(), school_name: schoolName.trim() })
        .eq("id", true);
      if (error) throw new Error(error.message);
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: classSettingsQuery.queryKey }),
  });

  const field = "mt-1 h-11 border-2 border-foreground bg-card text-base text-card-foreground";
  return (
    <form
      className="mt-5 grid gap-3 sm:max-w-lg sm:grid-cols-[8rem_minmax(0,1fr)_auto] sm:items-end"
      onSubmit={(e) => {
        e.preventDefault();
        save.mutate();
      }}
    >
      <div>
        <Label htmlFor="kelas" className="text-primary-foreground">
          Kelas
        </Label>
        <Input
          id="kelas"
          value={className}
          onChange={(e) => setClassName(e.target.value)}
          placeholder="mis. Kelas 3A"
          maxLength={20}
          className={field}
        />
      </div>
      <div className="min-w-0">
        <Label htmlFor="sekolah" className="text-primary-foreground">
          Nama sekolah
        </Label>
        <Input
          id="sekolah"
          value={schoolName}
          onChange={(e) => setSchoolName(e.target.value)}
          placeholder="mis. SDN 1 Sukamaju"
          maxLength={60}
          className={field}
        />
      </div>
      {changed && (
        <Button
          type="submit"
          variant="secondary"
          disabled={save.isPending}
          className="h-11 border-2 border-foreground font-bold"
        >
          Simpan
        </Button>
      )}
      {save.isError && (
        <p role="alert" className="text-sm font-semibold sm:col-span-3">
          Belum tersimpan. Coba lagi, ya.
        </p>
      )}
    </form>
  );
}

function LessonDialog({
  editing,
  others,
  saving,
  saveError,
  onClose,
  onSave,
  onDelete,
}: {
  editing: Editing;
  others: Lesson[];
  saving: boolean;
  saveError: string | null;
  onClose: () => void;
  onSave: (lesson: Lesson) => void;
  onDelete: (id: string) => void;
}) {
  const { lesson, day } = editing;
  const lastEnd = others[others.length - 1]?.end ?? "07:00";
  const [subjectId, setSubjectId] = useState<SubjectId>(lesson?.subjectId ?? "matematika");
  const [customName, setCustomName] = useState(lesson?.customName ?? "");
  const [start, setStart] = useState(lesson?.start ?? lastEnd);
  const [end, setEnd] = useState(lesson?.end ?? "");
  const [error, setError] = useState<string | null>(null);
  const dayName = DAYS.find((d) => d.id === day)?.name ?? "";

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (subjectId === "lainnya" && !customName.trim()) {
      setError("Tulis nama pelajarannya dulu, ya.");
      return;
    }
    setError(null);
    const problem = validateLessonTime(start, end, others);
    if (problem) {
      setError(problem);
      return;
    }
    onSave({
      id: lesson?.id ?? crypto.randomUUID(),
      subjectId,
      customName: subjectId === "lainnya" ? customName.trim() : "",
      start,
      end,
    });
  }

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="rounded-3xl border-2 border-foreground sm:max-w-md">
        <form onSubmit={submit} className="grid gap-4">
          <DialogHeader>
            <DialogTitle className="font-display text-2xl font-extrabold">
              {lesson ? "Ubah pelajaran" : "Tambah pelajaran"}
            </DialogTitle>
            <DialogDescription>Hari {dayName}</DialogDescription>
          </DialogHeader>

          <div className="grid gap-1.5">
            <Label htmlFor="mapel">Mata pelajaran</Label>
            <Select value={subjectId} onValueChange={(v) => setSubjectId(v as SubjectId)}>
              <SelectTrigger id="mapel" className="h-11 w-full border-2 border-foreground text-base">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="border-2 border-foreground">
                {SUBJECTS.map((s) => (
                  <SelectItem key={s.id} value={s.id} className="text-base">
                    {s.emoji} {s.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {subjectId === "lainnya" && (
            <div className="grid gap-1.5">
              <Label htmlFor="nama-mapel">Nama pelajaran</Label>
              <Input
                id="nama-mapel"
                value={customName}
                onChange={(e) => setCustomName(e.target.value)}
                placeholder="mis. Pramuka"
                maxLength={30}
                className="h-11 border-2 border-foreground text-base"
              />
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div className="grid gap-1.5">
              <Label htmlFor="mulai">Jam mulai</Label>
              <Input
                id="mulai"
                type="time"
                value={start}
                onChange={(e) => setStart(e.target.value)}
                className="h-11 border-2 border-foreground text-base"
              />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="selesai">Jam selesai</Label>
              <Input
                id="selesai"
                type="time"
                value={end}
                onChange={(e) => setEnd(e.target.value)}
                className="h-11 border-2 border-foreground text-base"
              />
            </div>
          </div>

          {(error ?? saveError) && (
            <p role="alert" className="text-sm font-semibold text-destructive">
              {error ?? saveError}
            </p>
          )}

          <DialogFooter className="gap-2">
            {lesson && (
              <Button
                type="button"
                variant="outline"
                disabled={saving}
                onClick={() => onDelete(lesson.id)}
                className="border-2 border-foreground font-bold text-destructive sm:mr-auto"
              >
                <Trash2 /> Hapus
              </Button>
            )}
            <Button type="submit" disabled={saving} className="border-2 border-foreground font-bold">
              Simpan
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
