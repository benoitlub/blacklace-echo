// The same optional preference and event allowlist is used by static scenes.
export function countTraffic(event: "rotas/view" | "max/view" | "max/radio-on" | "max/cocktail") {
  const url = new URL(import.meta.env.BASE_URL + "anonymous-traffic.js?v=visitor-counts-v1", window.location.origin).href;
  void import(/* @vite-ignore */ url).then(module => module.count(event)).catch(() => {});
}

