// Works on the sound the voice makes: 24,000 numbers for each second.

export const SAMPLE_RATE = 24_000;
const FRAME = 480; // 20 thousandths of a second

function loudness(sound, start) {
  let sum = 0;
  for (let i = start; i < Math.min(start + FRAME, sound.length); i += 1) sum += sound[i] * sound[i];
  return sum;
}

// The quietest moment close to where one sentence is meant to end.
export function quietest(sound, near, from, to) {
  // Looking further than halfway would find a neighbouring sentence's silence.
  const reach = Math.min(SAMPLE_RATE * 0.25, (near - from) / 2, (to - near) / 2);
  let best = Math.round(near);
  let least = Infinity;
  for (let at = Math.max(from, near - reach); at + FRAME <= Math.min(to, near + reach); at += FRAME / 4) {
    const level = loudness(sound, Math.round(at));
    if (level < least) { least = level; best = Math.round(at + FRAME / 2); }
  }
  return best;
}

// Cuts one recording into its sentences. `ends` says where each should end.
export function cut(sound, ends) {
  let from = 0;
  return ends.map((end, i) => {
    const to = i === ends.length - 1 ? sound.length : quietest(sound, end, from, ends[i + 1]);
    const clip = trim(sound.slice(from, to));
    from = to;
    return clip;
  });
}

// Takes the silence off both ends, so the reader decides how long to pause.
export function trim(sound) {
  const heard = 0.01;
  let start = 0;
  let end = sound.length;
  while (start < end && Math.abs(sound[start]) < heard) start += 1;
  while (end > start && Math.abs(sound[end - 1]) < heard) end -= 1;
  if (start === end) return new Float32Array(0);
  const clip = sound.slice(Math.max(0, start - SAMPLE_RATE * 0.03), Math.min(sound.length, end + SAMPLE_RATE * 0.06));
  const fade = Math.min(120, clip.length >> 1);
  for (let i = 0; i < fade; i += 1) {
    clip[i] *= i / fade;
    clip[clip.length - 1 - i] *= i / fade;
  }
  return clip;
}

export function join(sounds) {
  const whole = new Float32Array(sounds.reduce((sum, s) => sum + s.length, 0));
  let at = 0;
  for (const sound of sounds) { whole.set(sound, at); at += sound.length; }
  return whole;
}
