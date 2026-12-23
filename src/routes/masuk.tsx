import { useSuspenseQuery } from "@tanstack/react-query";
import { Link, createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";

import { RouteError, RouteNotFound } from "@/components/route-states";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { guruExistsQuery } from "@/lib/schedule-queries";

const TITLE = "Masuk Guru — Jadwal Pelajaran Kelas";
const DESCRIPTION = "Halaman masuk untuk guru yang mengisi dan mengubah jadwal pelajaran kelas.";

export const Route = createFileRoute("/masuk")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(guruExistsQuery),
  component: Masuk,
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
});

type Mode = "masuk" | "daftar" | "lupa";

function Masuk() {
  const navigate = useNavigate();
  const { data: guruExists } = useSuspenseQuery(guruExistsQuery);
  const [mode, setMode] = useState<Mode>(guruExists ? "masuk" : "daftar");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  function switchMode(next: Mode) {
    setMode(next);
    setError(null);
    setNotice(null);
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setNotice(null);
    setBusy(true);
    try {
      if (mode === "masuk") {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) {
          setError("Email atau kata sandi salah, atau email belum dikonfirmasi.");
          return;
        }
        await navigate({ to: "/" });
      } else if (mode === "daftar") {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: { emailRedirectTo: window.location.origin },
        });
        if (error) {
          setError("Akun belum bisa dibuat. Periksa email dan kata sandi (minimal 6 huruf).");
          return;
        }
        if (data.session) {
          await navigate({ to: "/" });
        } else {
          setNotice("Cek email Anda dan klik tautan konfirmasi, lalu masuk di sini.");
          setMode("masuk");
        }
      } else {
        const { error } = await supabase.auth.resetPasswordForEmail(email, {
          redirectTo: `${window.location.origin}/reset-password`,
        });
        if (error) {
          setError("Email belum bisa dikirim. Coba lagi sebentar.");
          return;
        }
        setNotice("Kalau email itu terdaftar, tautan untuk mengganti kata sandi sudah dikirim.");
      }
    } finally {
      setBusy(false);
    }
  }

  const heading =
    mode === "masuk" ? "Masuk sebagai guru" : mode === "daftar" ? "Buat akun guru" : "Lupa kata sandi";
  const field = "h-11 border-2 border-foreground text-base";

  return (
    <div className="grid min-h-screen place-items-center bg-background px-4 py-10">
      <main className="shadow-pop w-full max-w-sm rounded-3xl border-2 border-foreground bg-card p-6 text-card-foreground">
        <h1 className="font-display text-3xl font-extrabold">{heading}</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {mode === "daftar"
            ? "Belum ada akun guru. Akun pertama yang dibuat menjadi akun guru kelas ini."
            : mode === "lupa"
              ? "Tulis email akun guru, kami kirim tautan untuk mengganti kata sandi."
              : "Hanya guru yang perlu masuk. Murid dan orang tua bisa langsung melihat jadwal."}
        </p>

        <form onSubmit={submit} className="mt-5 grid gap-4">
          <div className="grid gap-1.5">
            <Label htmlFor="email">Email</Label>
            <Input
              id="email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className={field}
            />
          </div>
          {mode !== "lupa" && (
            <div className="grid gap-1.5">
              <Label htmlFor="sandi">Kata sandi</Label>
              <Input
                id="sandi"
                type="password"
                autoComplete={mode === "daftar" ? "new-password" : "current-password"}
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className={field}
              />
            </div>
          )}

          {error && (
            <p role="alert" className="text-sm font-semibold text-destructive">
              {error}
            </p>
          )}
          {notice && (
            <p role="status" className="rounded-xl bg-accent px-3 py-2 text-sm font-semibold text-accent-foreground">
              {notice}
            </p>
          )}

          <Button type="submit" disabled={busy} className="h-11 border-2 border-foreground text-base font-bold">
            {mode === "masuk" ? "Masuk" : mode === "daftar" ? "Buat akun" : "Kirim tautan"}
          </Button>
        </form>

        <div className="mt-5 grid gap-2 text-sm">
          {mode === "masuk" && (
            <button type="button" onClick={() => switchMode("lupa")} className="text-left font-semibold underline underline-offset-4">
              Lupa kata sandi?
            </button>
          )}
          {mode !== "masuk" && (
            <button type="button" onClick={() => switchMode("masuk")} className="text-left font-semibold underline underline-offset-4">
              Sudah punya akun? Masuk
            </button>
          )}
          {mode === "masuk" && !guruExists && (
            <button type="button" onClick={() => switchMode("daftar")} className="text-left font-semibold underline underline-offset-4">
              Buat akun guru
            </button>
          )}
          <Link to="/" className="text-muted-foreground underline underline-offset-4">
            Kembali ke jadwal
          </Link>
        </div>
      </main>
    </div>
  );
}
