// Usage: node scripts/render-rotas-village.mjs | ffmpeg -i pipe:0 -c:a libvorbis -q:a 3 -f ogg public/assets/audio/rotas-village.ogg
// Original procedural soundscape: no recordings, speech, or external requests.
const LOOP_SECONDS = 24;
const SAMPLE_RATE = 24000;
const TAU = 2 * Math.PI;
const STEPS = [2.4, 2.92, 3.43, 7.85, 8.31, 8.78, 12.62, 13.11, 17.76, 18.21, 21.51, 22.00];
const CLINKS = [4.06, 9.46, 16.20, 20.35];
const NOTES = [[5.2, 293.66], [5.82, 349.23], [6.43, 440], [7.05, 392],
               [14.2, 293.66], [14.89, 349.23], [15.54, 392], [16.12, 293.66]];
const VOICES = [[107, .47, .31], [138, .61, .52], [168, .35, .29], [191, .73, .13]];

function createRotasVillageBuffer(context) {
  const size = SAMPLE_RATE * LOOP_SECONDS;
  const blend = SAMPLE_RATE / 10;
  const data = new Float32Array(size + blend);
  let seed = 0x67f2a94, fountain = 0, spray = 0, ground = 0;
  let step = 0, clink = 0, note = 0;
  for (let i = 0; i < data.length; i++) {
    const t = i / SAMPLE_RATE;
    seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5;
    const white = (seed >>> 0) / 2147483648 - 1;
    fountain += .11 * (white - fountain);
    spray += .018 * (white - spray);
    ground += .045 * (white - ground);
    let sound = (.36 + .05 * Math.sin(TAU * t / 4)) * (fountain - .78 * spray);
    // Muffled overlapping rhythms suggest a square in use, without recorded voices.
    for (const [pitch, rhythm, delay] of VOICES) {
      const phrase = .5 + .5 * Math.sin(TAU * (t * rhythm + delay));
      const syllable = .5 + .5 * Math.sin(TAU * (t * (2.1 + delay) + delay * 3));
      const f = TAU * pitch * t + 3 * Math.sin(TAU * t * rhythm);
      sound += .022 * phrase ** 2 * syllable * (Math.sin(f * 2) + .55 * Math.sin(f * 3) + ground);
    }
    while (step + 1 < STEPS.length && t >= STEPS[step + 1]) step++;
    while (clink + 1 < CLINKS.length && t >= CLINKS[clink + 1]) clink++;
    while (note + 1 < NOTES.length && t >= NOTES[note + 1][0]) note++;
    const foot = t - STEPS[step], cup = t - CLINKS[clink], pluck = t - NOTES[note][0];
    if (foot >= 0 && foot < .23) {
      sound += .44 * Math.min(1, foot * 180) * Math.exp(-foot * 25)
        * (.48 * ground + .24 * white + .13 * Math.sin(TAU * 86 * foot));
    }
    if (cup >= 0 && cup < .4) {
      sound += .062 * Math.min(1, cup * 420) * Math.exp(-cup * 17)
        * (Math.sin(TAU * 950 * cup) + .4 * Math.sin(TAU * 1460 * cup));
    }
    if (pluck >= 0 && pluck < .55) {
      const tone = TAU * NOTES[note][1] * pluck;
      sound += .078 * Math.min(1, pluck * 250) * Math.exp(-pluck * 7.5)
        * (Math.sin(tone) + .35 * Math.sin(2 * tone) + .16 * Math.sin(3 * tone));
    }
    data[i] = Math.tanh(sound);
  }
  // Fade from the extra tail into the head; includes the sample after the seam.
  for (let i = 0; i < blend; i++) data[i] = data[size + i] * (1 - i/blend) + data[i] * (i/blend);
  const buffer = context.createBuffer(1, size, SAMPLE_RATE);
  buffer.getChannelData(0).set(data.subarray(0, size));
  return buffer;
}

const buffer = createRotasVillageBuffer({
  createBuffer(_channels, size, rate) {
    const pcm = new Float32Array(size);
    return { pcm, rate, getChannelData: () => pcm };
  },
});
const wav = Buffer.alloc(44 + buffer.pcm.length * 2);
wav.write('RIFF', 0); wav.writeUInt32LE(wav.length - 8, 4); wav.write('WAVEfmt ', 8);
wav.writeUInt32LE(16, 16); wav.writeUInt16LE(1, 20); wav.writeUInt16LE(1, 22);
wav.writeUInt32LE(buffer.rate, 24); wav.writeUInt32LE(buffer.rate * 2, 28);
wav.writeUInt16LE(2, 32); wav.writeUInt16LE(16, 34); wav.write('data', 36);
wav.writeUInt32LE(buffer.pcm.length * 2, 40);
buffer.pcm.forEach((value, i) => wav.writeInt16LE(Math.round(value * 32767), 44 + 2 * i));
process.stdout.write(wav);
