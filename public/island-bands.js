// Expose only frequencies from the island's own playback buses.
export function createIslandBands(context, bus) {
  const analyser = context.createAnalyser();
  analyser.fftSize = 1024;
  analyser.smoothingTimeConstant = .7;
  bus.connect(analyser);
  const buffer = new Uint8Array(analyser.frequencyBinCount);
  return () => {
    if (context.state !== 'running') return { bass: 0, mid: 0, treble: 0, energy: 0 };
    analyser.getByteFrequencyData(buffer);
    const average = (low, high) => {
      const binWidth = context.sampleRate / analyser.fftSize;
      const first = Math.max(1, Math.ceil(low / binWidth));
      const last = Math.min(buffer.length, Math.ceil(high / binWidth));
      let sum = 0;
      for (let bin = first; bin < last; bin++) sum += buffer[bin];
      return last > first ? sum / (255 * (last - first)) : 0;
    };
    const bass = average(30, 180), mid = average(180, 2500), treble = average(2500, 10000);
    return { bass, mid, treble, energy: (bass + mid + treble) / 3 };
  };
}
