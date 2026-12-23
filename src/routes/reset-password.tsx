import { Link, createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";

const TITLE = "Ganti Kata Sandi — Jadwal Pelajaran Kelas";
const DESCRIPTION = "Buat kata sandi baru untuk akun guru.";

export const Route = createFileRoute("/reset-password")({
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
  component: ResetPassword,
});

function ResetPassword() {
  const navigate = useNavigate();
  const [recovery, setRecovery] = useState(false);
  const [checked, setChecked] = useState(false);
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (window.location.hash.includes("type=recovery")) setRecovery(true);
    const { data } = supabase.auth.onAuthStateChange((event) => {
      if (event === "PASSWORD_RECOVERY") setRecovery(true);
    });
    setChecked(true);
    return () => data.subscription.unsubscribe();
  }, []);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    const { error } = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (error) {
      setError("Kata sandi belum bisa diganti. Coba minta tautan baru.");
      return;
    }
    await navigate({ to: "/" });
  }

  return (
    <div className="grid min-h-screen place-items-center bg-background px-4 py-10">
      <main className="shadow-pop w-full max-w-sm rounded-3xl border-2 border-foreground bg-card p-6 text-card-foreground">
        <h1 className="font-display text-3xl font-extrabold">Kata sandi baru</h1>
        {!checked ? null : recovery ? (
          <form onSubmit={submit} className="mt-5 grid gap-4">
            <div className="grid gap-1.5">
              <Label htmlFor="sandi-baru">Kata sandi baru</Label>
              <Input
                id="sandi-baru"
                type="password"
                autoComplete="new-password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="h-11 border-2 border-foreground text-base"
              />
            </div>
            {error && (
              <p role="alert" className="text-sm font-semibold text-destructive">
                {error}
              </p>
            )}
            <Button type="submit" disabled={busy} className="h-11 border-2 border-foreground text-base font-bold">
              Simpan kata sandi
            </Button>
          </form>
        ) : (
          <p className="mt-3 text-sm text-muted-foreground">
            Buka halaman ini dari tautan di email ganti kata sandi.
          </p>
        )}
        <Link to="/" className="mt-5 block text-sm text-muted-foreground underline underline-offset-4">
          Kembali ke jadwal
        </Link>
      </main>
    </div>
  );
}
