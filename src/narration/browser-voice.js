// Speaks with the voices built into the browser. A voice engine needs only
// speak(), cancel() and voices(), so better voices can be added beside this one.

export class VoiceError extends Error {}

export class BrowserVoice {
  constructor(synth = globalThis.speechSynthesis) {
    this.synth = synth;
    this.finish = null;
  }

  get available() {
    return Boolean(this.synth);
  }

  voices() {
    return this.synth ? this.synth.getVoices() : [];
  }

  onVoicesChanged(callback) {
    if (this.synth) this.synth.onvoiceschanged = callback;
  }

  // Resolves true when the text was spoken and false when it was cancelled.
  async speak(text, { voice, rate = 1 } = {}) {
    if (!this.synth) throw new VoiceError('This browser has no built-in voice.');
    this.cancel();
    for (const part of splitForVoice(text, voice)) {
      if (!(await this.speakPart(part, voice, rate))) return false;
    }
    return true;
  }

  speakPart(text, voice, rate) {
    return new Promise((resolve, reject) => {
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = rate;
      if (voice) {
        utterance.voice = voice;
        utterance.lang = voice.lang;
      }
      const settle = (action, value) => {
        if (this.finish !== cancelled) return;
        this.finish = null;
        action(value);
      };
      const cancelled = () => resolve(false);
      this.finish = cancelled;
      // Holding a reference stops the browser discarding it before it ends.
      this.utterance = utterance;
      utterance.onend = () => settle(resolve, true);
      utterance.onerror = (event) => {
        if (event.error === 'canceled' || event.error === 'interrupted') settle(resolve, false);
        else settle(reject, new VoiceError(`The voice stopped (${event.error || 'unknown error'}).`));
      };
      this.synth.speak(utterance);
    });
  }

  cancel() {
    const finish = this.finish;
    this.finish = null;
    if (this.synth && (finish || this.synth.speaking || this.synth.pending)) this.synth.cancel();
    finish?.();
  }
}

// Online voices in Chrome go silent after about 15 seconds, so long sentences
// are handed over in parts, split where a person would take a breath.
export function splitForVoice(text, voice, limit = 180) {
  if (!voice || voice.localService !== false || text.length <= limit) return [text];
  const parts = [];
  let rest = text;
  while (rest.length > limit) {
    const head = rest.slice(0, limit);
    const breath = Math.max(head.lastIndexOf(', '), head.lastIndexOf('; '), head.lastIndexOf(': '), head.lastIndexOf('— '));
    const cut = breath > limit * 0.4 ? breath + 1 : Math.max(head.lastIndexOf(' '), 0) || limit;
    parts.push(rest.slice(0, cut).trim());
    rest = rest.slice(cut).trim();
  }
  if (rest) parts.push(rest);
  return parts;
}
