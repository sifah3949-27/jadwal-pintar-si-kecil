import { Link, useRouter, type ErrorComponentProps } from "@tanstack/react-router";

import { Button } from "@/components/ui/button";

export function RouteError({ reset }: ErrorComponentProps) {
  const router = useRouter();
  return (
    <div className="grid min-h-screen place-items-center bg-background px-4 text-center">
      <div>
        <h1 className="font-display text-2xl font-extrabold">Jadwal belum bisa dibuka</h1>
        <p className="mt-2 text-muted-foreground">Coba lagi sebentar, ya.</p>
        <Button
          className="mt-5 border-2 border-foreground font-bold"
          onClick={() => {
            void router.invalidate();
            reset();
          }}
        >
          Coba lagi
        </Button>
      </div>
    </div>
  );
}

export function RouteNotFound() {
  return (
    <div className="grid min-h-screen place-items-center bg-background px-4 text-center">
      <div>
        <h1 className="font-display text-2xl font-extrabold">Halaman tidak ditemukan</h1>
        <Button asChild className="mt-5 border-2 border-foreground font-bold">
          <Link to="/">Kembali ke jadwal</Link>
        </Button>
      </div>
    </div>
  );
}
