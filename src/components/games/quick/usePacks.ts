"use client";
import { useEffect, useState } from "react";
import type { PackItem, PackName } from "@/content/schema";
import { loadPacks } from "@/content/load";

export type Packs<P extends PackName> = { [K in P]: PackItem<K>[] };
/** Load content packs for one screen. `lib` is null while loading; `error` means offline or a failed download. */
export function usePacks<P extends PackName>(names: readonly P[]): { lib: Packs<P> | null; error: boolean; retry: () => void } {
  const [lib, setLib] = useState<Packs<P> | null>(null), [error, setError] = useState(false), [n, setN] = useState(0);
  const key = names.join();
  useEffect(() => {
    let on = true;
    setError(false);
    loadPacks(key.split(",") as P[]).then((l) => { if (on) setLib(l); }, () => { if (on) setError(true); });
    return () => { on = false; };
  }, [key, n]);
  return { lib, error, retry: () => setN((x) => x + 1) };
}
