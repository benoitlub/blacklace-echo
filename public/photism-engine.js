// Shared audiovisual envelope, no microphone, no external dependencies.
const clamp = (n) => Number.isFinite(n) ? Math.max(0, Math.min(1,n)) : 0;
export function photismFrame(bands = {}, intensity = 0, previous = {bass:0,mid:0,treble:0}, dt = 1/30) {
 const k=1-Math.exp(-Math.max(0,Math.min(.1,dt))*7);
 const bass=clamp(previous.bass)+(clamp(bands.bass)-clamp(previous.bass))*k;
 const mid=clamp(previous.mid)+(clamp(bands.mid)-clamp(previous.mid))*k;
 const treble=clamp(previous.treble)+(clamp(bands.treble)-clamp(previous.treble))*k;
 const level=clamp(intensity);
 return {bass,mid,treble,level,warp:level*(.30+.55*bass+.15*mid),curl:level*(.25+.75*mid),spark:level*treble};
}
