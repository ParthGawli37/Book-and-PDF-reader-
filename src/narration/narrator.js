// Walks through a document one unit at a time. It knows nothing about the
// page on screen or the kind of file: it asks for units and says them.

const wait = (ms) => new Promise((resolve) => { setTimeout(resolve, ms); });

export class Narrator {
  constructor({ engine, onUnit, onPage, onState, onError }) {
    Object.assign(this, { engine, onUnit, onPage, onState, onError });
    this.rate = 1;
    this.voice = null;
    this.run = 0;
    this.playing = false;
    this.load(null);
  }

  load(doc) {
    this.pause();
    this.doc = doc;
    this.page = 1;
    this.index = 0;
  }

  // Moves to a page or sentence, and keeps reading from there if it was reading.
  async moveTo(page, index = 0) {
    this.page = page;
    this.index = index;
    if (this.playing) this.start();
  }

  play() {
    if (this.doc && !this.playing) this.start();
  }

  pause() {
    this.run += 1;
    this.engine.cancel();
    this.setPlaying(false);
  }

  setRate(rate) {
    this.rate = rate;
    if (this.playing) this.start();
  }

  setVoice(voice) {
    this.voice = voice;
    if (this.playing) this.start();
  }

  setPlaying(playing) {
    if (this.playing === playing) return;
    this.playing = playing;
    this.onState?.(playing);
  }

  async start() {
    const run = ++this.run;
    const current = () => run === this.run;
    this.engine.cancel();
    this.setPlaying(true);
    try {
      while (current()) {
        const { units } = await this.doc.getPage(this.page);
        if (!current()) return;
        if (this.index >= units.length) {
          // Pages without text, such as pictures, are passed over.
          if (this.page >= this.doc.pageCount) break;
          this.page += 1;
          this.index = 0;
          await this.onPage?.(this.page);
          continue;
        }
        const unit = units[this.index];
        this.onUnit?.(this.page, unit);
        const spoken = await this.engine.speak(unit.speech, { voice: this.voice, rate: this.rate });
        if (!current()) return;
        if (!spoken) break; // something outside the app stopped the voice
        await wait(unit.pause / this.rate);
        if (!current()) return;
        this.index += 1;
      }
      if (!current()) return;
      const { units } = await this.doc.getPage(this.page);
      if (!current()) return;
      if (this.page >= this.doc.pageCount && this.index >= units.length) {
        this.index = 0;
        this.onUnit?.(this.page, null);
      }
      this.setPlaying(false);
    } catch (error) {
      if (!current()) return;
      this.setPlaying(false);
      this.onError?.(error);
    }
  }
}
