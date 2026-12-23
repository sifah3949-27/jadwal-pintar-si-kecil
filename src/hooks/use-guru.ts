import { useEffect, useState } from "react";

import { supabase } from "@/integrations/supabase/client";

/** Siapa yang sedang masuk, dan apakah ia guru (dicek ke server, bukan disimpan di perangkat). */
export function useGuru() {
  const [userId, setUserId] = useState<string | null>(null);
  const [sessionReady, setSessionReady] = useState(false);
  const [role, setRole] = useState<{ userId: string; isGuru: boolean } | null>(null);

  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      setUserId(session?.user.id ?? null);
      setSessionReady(true);
    });
    void supabase.auth.getSession().then(({ data: { session } }) => {
      setUserId(session?.user.id ?? null);
      setSessionReady(true);
    });
    return () => data.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!userId) return;
    let cancelled = false;
    void supabase.rpc("has_role", { _user_id: userId, _role: "guru" }).then(({ data }) => {
      if (!cancelled) setRole({ userId, isGuru: data === true });
    });
    return () => {
      cancelled = true;
    };
  }, [userId]);

  const roleKnown = !userId || role?.userId === userId;
  return {
    ready: sessionReady && roleKnown,
    signedIn: userId !== null,
    isGuru: userId !== null && role?.userId === userId && role.isGuru,
  };
}
