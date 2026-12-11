import { useEffect, useState } from "react";

const KEY = "blacklace-local-cocktail";
const DURATION = 25_000;
type Intensity = "normal" | "soft" | "off";
type Effect = { until: number; intensity: Exclude<Intensity, "off"> };
let local: Effect | null = null;

export function decodeCocktail(value: string | null, now: number): Effect | null {
  try {
    const data = value ? JSON.parse(value) : null;
    return data && Number.isFinite(data.until) && data.until > now &&
      data.until <= now + DURATION &&
      (data.intensity === "normal" || data.intensity === "soft") ? data : null;
  } catch { return null; }
}

export function setCocktailPerception(intensity: Intensity, until = Date.now() + DURATION) {
  local = intensity === "off" || until <= Date.now() ? null : { until, intensity };
  try {
    if (local) sessionStorage.setItem(KEY, JSON.stringify(local));
    else sessionStorage.removeItem(KEY);
  } catch { /* Same-page effects still work if storage is unavailable. */ }
}

function readEffect(): Effect | null {
  const now = Date.now();
  try { return decodeCocktail(sessionStorage.getItem(KEY), now); }
  catch { return local && local.until > now ? local : null; }
}

export function useCocktailPerception(): Intensity {
  const [effect, setEffect] = useState(readEffect);
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    function refresh() {
      clearTimeout(timer);
      const next = readEffect();
      setEffect(next);
      if (next) timer = setTimeout(refresh, Math.max(1, next.until - Date.now() + 10));
    }
    refresh();
    window.addEventListener("storage", refresh);
    window.addEventListener("pageshow", refresh);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("storage", refresh);
      window.removeEventListener("pageshow", refresh);
    };
  }, []);
  return effect?.intensity ?? "off";
}
