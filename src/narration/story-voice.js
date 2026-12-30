// The storyteller voice (Kokoro). It runs on the reader's own device, makes
// speech ahead of time, and keeps it ready so there are no gaps.

import { VoiceError } from './browser-voice.js';
import { SAMPLE_RATE } from './story/audio.js';
import { fetchModel, fetchStyle, isSaved } from './story/downloads.js';
import { effortFor, nextTake } from './story/takes.js';

const AHEAD = 45; // seconds of finished speech to keep waiting
const AHEAD_IDLE = 12; // the same, before anyone has pressed play
const KEEP = 80; // sentences to remember, so going back is instant

// Alphabetical. The first is used until the reader chooses another.
const VOICES = [
  ['af_heart', 'Heart', 'American woman'], ['af_bella', 'Bella', 'American woman'], ['af_nicole', 'Nicole', 'American woman, soft'],
  ['am_michael', 'Michael', 'American man'], ['am_fenrir', 'Fenrir', 'American man'],
  ['bf_emma', 'Emma', 'British woman'], ['bm_george', 'George', 'British man'], ['bm_fable', 'Fable', 'British man'],
].map(([id, name, about]) => ({ id, voiceURI: `story:${id}`, name, about, lang: id[0] === 'b' ? 'en-GB' : 'en-US', story: true }))
  .sort((a, b) => a.name.localeCompare(b.name, 'en'));

// A heading, a line of a poem or a row of a table is given a little more room.
const PACE = { heading: 0.93, verse: 0.92, direction: 0.95, row: 0.95 };

export class StoryVoice {
  constructor({ makeWorker = () => new Worker(new URL('./story/worker.js', import.meta.url), { type: 'module' }) } = {}) {
    this.makeWorker = makeWorker;
    this.state = 'off'; // off, loading, ready
    this.clips = new Map();
    this.styles = new Map();
    this.waiting = new Map();
    this.effort = 0.6;
    this.upcoming = null;
    this.playing = null;
    this.turn = 0;
  }

  voices() {
    return VOICES;
  }

  isSaved() {
    return isSaved();
  }

  // Downloads the voice the first time, and opens it. Safe to call again.
  load(onProgress) {
    this.onProgress = onProgress ?? this.onProgress;
    this.loading ??= this.start().catch((error) => {
      this.state = 'off';
      this.loading = null;
      this.worker?.terminate();
      this.worker = null;
      throw error;
    });
    return this.loading;
  }

  async start() {
    this.state = 'loading';
    const model = await fetchModel((part) => this.onProgress?.(part));
    this.worker = this.makeWorker();
    this.worker.onmessage = ({ data }) => {
      const answer = this.waiting.get(data.id);
      this.waiting.delete(data.id);
      if (data.error) answer?.reject(new Error(data.error));
      else answer?.resolve(data.clips);
    };
    this.worker.onerror = (event) => {
      event.preventDefault?.();
      for (const { reject } of this.waiting.values()) reject(new Error(event.message || 'The voice could not start'));
      this.waiting.clear();
    };
    await this.ask({ model }, [model]);
    this.state = 'ready';
  }

  ask(message, transfer = []) {
    this.count = (this.count ?? 0) + 1;
    const id = this.count;
    return new Promise((resolve, reject) => {
      this.waiting.set(id, { resolve, reject });
      this.worker.postMessage({ ...message, id }, transfer);
    });
  }

  // `units` are this sentence and the ones after it.
  async speak(units, { voice, rate = 1 }) {
    const { flowing } = this; // straight on from the sentence before
    this.cancel();
    const turn = this.turn;
    // Sound may only start from a press of a button, so this comes first.
    this.audio ??= new AudioContext();
    const awake = this.audio.resume();
    const slow = setTimeout(() => this.onWaiting?.(true), 400);
    const onReady = () => {
      clearTimeout(slow);
      this.onWaiting?.(false);
    };
    try {
      return await this.sayFirst(units, { voice, rate, turn, awake, onReady, flowing });
    } finally {
      onReady();
    }
  }

  async sayFirst(units, { voice, rate, turn, awake, onReady, flowing }) {
    const key = clipKey(units[0], voice, rate);
    this.upcoming = { units, voice, rate };
    this.fill();
    while (!(flowing ? this.clips.has(key) : this.canStart(units, voice, rate))) {
      if (this.failure) {
        const { failure } = this;
        this.failure = null;
        throw failure;
      }
      await new Promise((resolve) => { this.wake = resolve; });
      if (turn !== this.turn) return false;
    }
    await awake;
    if (turn !== this.turn) return false;
    onReady();
    return this.play(this.clips.get(key));
  }

  // Starting is worth a short wait if it avoids a gap after the first sentence.
  canStart(units, voice, rate) {
    const { has, ready } = this.stock(units, voice, rate);
    if (!has(units[0])) return false;
    return effortFor(nextTake(units, has, ready, this.effort), this.effort * 1.2) <= ready;
  }

  // Gets the start of a page ready before play is pressed.
  prepare(units, { voice, rate }) {
    if (this.state !== 'ready' || !units.length) return;
    this.upcoming = { units, voice, rate, idle: true };
    this.fill();
  }

  stock(units, voice, rate) {
    const has = (unit) => this.clips.has(clipKey(unit, voice, rate));
    const missing = units.findIndex((unit) => !has(unit));
    const ready = units.slice(0, missing < 0 ? units.length : missing)
      .reduce((sum, unit) => sum + this.clips.get(clipKey(unit, voice, rate)).length / SAMPLE_RATE + unit.pause / 1000, 0);
    return { has, ready };
  }

  play(clip) {
    if (!clip.length) {
      this.flowing = true;
      return true;
    }
    return new Promise((resolve) => {
      const buffer = this.audio.createBuffer(1, clip.length, SAMPLE_RATE);
      buffer.copyToChannel(clip, 0);
      const source = this.audio.createBufferSource();
      source.buffer = buffer;
      source.connect(this.audio.destination);
      const finish = (heard) => {
        if (this.playing?.source !== source) return;
        this.playing = null;
        this.flowing = heard;
        resolve(heard);
      };
      this.playing = { source, finish };
      source.onended = () => finish(true);
      source.start();
    });
  }

  cancel() {
    this.turn += 1;
    this.flowing = false;
    this.upcoming = null;
    this.failure = null;
    const { playing } = this;
    if (playing) {
      playing.finish(false);
      playing.source.stop();
    }
    this.wake?.();
  }

  // Makes speech ahead, one stretch at a time, until enough is waiting.
  async fill() {
    if (this.filling) return;
    this.filling = true;
    try {
      while (this.upcoming) {
        const { units, voice, rate, idle } = this.upcoming;
        const { has, ready } = this.stock(units, voice, rate);
        const take = ready > (idle ? AHEAD_IDLE : AHEAD) ? [] : nextTake(units, has, ready, this.effort);
        if (!take.length) break;
        await this.make(take, voice, rate);
        this.wake?.();
      }
    } catch (error) {
      console.error(error);
      this.failure = new VoiceError('The storyteller voice stopped.');
      this.wake?.();
    } finally {
      this.filling = false;
    }
  }

  async make(take, voice, rate) {
    await this.load();
    if (!this.styles.has(voice.id)) this.styles.set(voice.id, await fetchStyle(voice.id));
    const began = performance.now();
    const clips = await this.ask({
      sentences: take.map((unit) => unit.speech),
      style: this.styles.get(voice.id),
      british: voice.lang === 'en-GB',
      speed: rate * (PACE[take[0].type] ?? 1),
    });
    const spoken = clips.reduce((sum, clip) => sum + clip.length, 0) / SAMPLE_RATE;
    if (spoken > 1) this.effort = (this.effort + (performance.now() - began) / 1000 / spoken) / 2;
    take.forEach((unit, i) => this.clips.set(clipKey(unit, voice, rate), clips[i]));
    for (const key of this.clips.keys()) {
      if (this.clips.size <= KEEP) break;
      this.clips.delete(key);
    }
  }
}

const clipKey = (unit, voice, rate) => `${voice.id}|${rate}|${unit.type}|${unit.speech}`;
