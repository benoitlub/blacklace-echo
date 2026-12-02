// One resolution rule for a scene's light, living decor and soundscape.
export function resolveIslandAmbience(payload, hour = new Date().getHours()) {
  const phases = ['phase-signal', 'phase-feuch', 'phase-reboot', 'phase-sator'];
  const phase = phases.includes(payload?.phase) ? payload.phase : 'phase-signal';
  const localNight = hour < 7 || hour >= 19;
  const night = phase !== 'phase-signal' && typeof payload?.night === 'boolean' ? payload.night : localNight;
  return { phase, night };
}
