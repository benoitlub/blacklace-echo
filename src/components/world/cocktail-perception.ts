import { useEffect, useState } from "react";
import { COCKTAIL_DURATION, DEFAULT_VISION, isCocktailVision, type CocktailIntensity, type CocktailVision } from "./cocktail-visions";

const KEY = "blacklace-local-cocktail";
const CHANGE = "blacklace:cocktail-change";
type Effect = { until: number; intensity: Exclude<CocktailIntensity, "off">; vision: CocktailVision };
let local: Effect | null = null;

export function decodeCocktail(value: string | null, now: number): Effect | null {
  try {
    const data = value ? JSON.parse(value) : null;
    if (!data || !Number.isFinite(data.until) || data.until <= now || data.until > now + COCKTAIL_DURATION ||
      (data.intensity !== "normal" && data.intensity !== "soft")) return null;
    const vision = data.vision === undefined ? DEFAULT_VISION : data.vision;
    return isCocktailVision(vision) ? { until: data.until, intensity: data.intensity, vision } : null;
  } catch { return null; }
}

export function setCocktailPerception(intensity: CocktailIntensity, until = Date.now() + COCKTAIL_DURATION, vision: CocktailVision = DEFAULT_VISION) {
  local = intensity === "off" || until <= Date.now() ? null : { until, intensity, vision };
  try {
    if (local) sessionStorage.setItem(KEY, JSON.stringify(local));
    else sessionStorage.removeItem(KEY);
  } catch { /* Same-page effects still work if storage is unavailable. */ }
  window.dispatchEvent(new Event(CHANGE));
}

function readEffect(): Effect | null {
  const now = Date.now();
  try { return decodeCocktail(sessionStorage.getItem(KEY), now); }
  catch { return local && local.until > now ? local : null; }
}

export function useCocktailPerception(): Effect | null {
  const [effect, setEffect] = useState(readEffect);
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    function refresh() {
      clearTimeout(timer);
      const next = readEffect();
      setEffect(next);
      if (next) timer = setTimeout(refresh, Math.max(1, next.until - Date.now()));
    }
    refresh();
    window.addEventListener(CHANGE, refresh);
    window.addEventListener("storage", refresh);
    window.addEventListener("pageshow", refresh);
    return () => {
      clearTimeout(timer);
      window.removeEventListener(CHANGE, refresh);
      window.removeEventListener("storage", refresh);
      window.removeEventListener("pageshow", refresh);
    };
  }, []);
  return effect;
}
