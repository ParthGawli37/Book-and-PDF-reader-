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
    else this.getReady();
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
    else this.getReady();
  }

  setVoice(voice) {
    this.voice = voice;
    if (this.playing) this.start();
    else this.getReady();
  }

  setPlaying(playing) {
    if (this.playing === playing) return;
    this.playing = playing;
    this.onState?.(playing);
  }

  // This sentence and those after it, on to the next page, so that a voice can
  // get them ready early.
  async ahead(units) {
    const here = units.slice(this.index);
    if (!this.voice?.story || here.length > 12 || this.page >= this.doc.pageCount) return here;
    const next = await this.doc.getPage(this.page + 1).catch(() => ({ units: [] }));
    return [...here, ...next.units.slice(0, 12)];
  }

  // Called when a page is shown, or the voice changes, but nobody is reading.
  async getReady() {
    if (!this.doc || this.playing || !this.voice?.story) return;
    const { run } = this;
    const { units } = await this.doc.getPage(this.page);
    const ahead = await this.ahead(units);
    if (run === this.run && !this.playing) this.engine.prepare(ahead, { voice: this.voice, rate: this.rate });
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
        const ahead = await this.ahead(units);
        if (!current()) return;
        const spoken = await this.engine.speak(ahead, { voice: this.voice, rate: this.rate });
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
