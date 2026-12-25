"use client";
import { useEffect, useState } from "react";
import { loadPacks } from "@/content/load";
import type { Persona, Scenario } from "@/content/schema";

export interface Practice { personas: Persona[]; scenarios: Scenario[]; personaOf: (s: Scenario) => Persona }
/** The practice clients and their scripted calls. `data` is null while loading. */
export function usePractice(): { data: Practice | null; error: boolean; retry: () => void } {
  const [data, setData] = useState<Practice | null>(null), [error, setError] = useState(false), [n, setN] = useState(0);
  useEffect(() => {
    let on = true;
    setError(false);
    loadPacks(["personas", "scenarios"] as const).then(({ personas, scenarios }) => {
      if (!on) return;
      const byId = new Map(personas.map((p) => [p.id, p]));
      setData({ personas, scenarios: scenarios.filter((s) => byId.has(s.persona)), personaOf: (s) => byId.get(s.persona)! });
    }, () => { if (on) setError(true); });
    return () => { on = false; };
  }, [n]);
  return { data, error, retry: () => setN((x) => x + 1) };
}
