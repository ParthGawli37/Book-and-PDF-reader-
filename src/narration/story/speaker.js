// Says a few sentences in one breath, so the tone carries from one to the
// next, then hands back a separate recording of each.

import { cut, join } from './audio.js';
import { tokens, toSounds } from './phonemes.js';

const MOST_TOKENS = 500;

export class Speaker {
  constructor({ ort, session, phonemize }) {
    Object.assign(this, { ort, session, phonemize });
  }

  async say(sentences, { style, british, speed }) {
    const parts = await Promise.all(sentences.map(async (text) => tokens(await toSounds(text, british, this.phonemize))));
    const total = parts.reduce((sum, part) => sum + part.length + 1, 0);
    if (total <= MOST_TOKENS) return this.record(parts, style, speed);
    const clips = [];
    for (const part of parts) {
      const pieces = [];
      for (const piece of split(part)) pieces.push((await this.record([piece], style, speed))[0]);
      clips.push(join(pieces));
    }
    return clips;
  }

  async record(parts, style, speed) {
    const ids = [];
    const lasts = parts.map((part, i) => {
      if (i) ids.push(SPACE);
      ids.push(...part);
      return ids.length;
    });
    if (!ids.length) return parts.map(() => new Float32Array(0));
    const { Tensor } = this.ort;
    const { waveform, durations } = await this.session.run({
      input_ids: new Tensor('int64', BigInt64Array.from([0, ...ids, 0], BigInt), [1, ids.length + 2]),
      style: new Tensor('float32', style.slice(256 * ids.length, 256 * (ids.length + 1)), [1, 256]),
      speed: new Tensor('float32', [speed], [1]),
    });
    const lengths = Array.from(durations.data, Number);
    const scale = waveform.data.length / lengths.reduce((a, b) => a + b, 0);
    let time = 0;
    const until = lengths.map((length) => { time += length; return time * scale; });
    return cut(waveform.data, lasts.map((last) => until[last]));
  }
}

const SPACE = 16;

// A very long sentence is said in parts, split at a comma or else at a space.
export function split(part) {
  const pieces = [];
  let rest = part;
  while (rest.length > MOST_TOKENS) {
    const head = rest.slice(0, MOST_TOKENS);
    const comma = Math.max(...[1, 2, 3, 9].map((mark) => head.lastIndexOf(mark)));
    const at = comma > MOST_TOKENS / 3 ? comma + 1 : head.lastIndexOf(SPACE) + 1 || MOST_TOKENS;
    pieces.push(rest.slice(0, at));
    rest = rest.slice(at);
  }
  return [...pieces, rest];
}
