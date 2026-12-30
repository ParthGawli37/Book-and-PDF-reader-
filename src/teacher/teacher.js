// The page's side of the teacher: gives it the book and passes on questions.

import { fetchModels } from './downloads.js';
import { guessKind, styleFor } from './kinds.js';

// "Why?" and "Can you give an example?" only make sense with the question before.
const EMPTY = /^(?:what|when|where|which|does|that|this|then|they|explain|more|mean|means|again|about|tell|example|give|simpler|simple|words|could|would|please|happens|next|with|have)$/;
export const needsMore = (question) => (question.toLowerCase().match(/\p{L}{4,}/gu) ?? []).every((word) => EMPTY.test(word));

// How long the first question waits for a very long book to be read. After that it is
// answered from the pages read so far, which start where the reader is.
const PATIENCE = 15_000;

export class Teacher {
  constructor({ makeWorker = () => new Worker(new URL('./worker.js', import.meta.url), { type: 'module' }) } = {}) {
    this.makeWorker = makeWorker;
    this.waiting = new Map();
    this.count = 0;
    this.ready = false;
    this.doc = null;
    this.last = null;
  }

  // Downloads the models the first time. Safe to call again.
  load(onProgress) {
    this.onProgress = onProgress ?? this.onProgress;
    this.loading ??= this.start().catch((error) => {
      this.worker?.terminate();
      this.worker = this.loading = null;
      throw error;
    });
    return this.loading;
  }

  async start() {
    const models = await fetchModels((part) => this.onProgress?.(part));
    this.worker = this.makeWorker();
    this.worker.onmessage = ({ data }) => {
      if (data.left !== undefined) { this.onLearning?.(data.left); return; }
      const asked = this.waiting.get(data.id);
      if (!asked) return;
      if (data.done || data.error) this.waiting.delete(data.id);
      if (data.error) asked.reject(Object.assign(new Error(data.error), { stopped: data.stopped }));
      else if (data.done) asked.resolve();
      else asked.onEvent?.(data);
    };
    this.worker.onerror = (event) => {
      event.preventDefault?.();
      for (const { reject } of this.waiting.values()) reject(new Error(event.message || 'The teacher could not start'));
      this.waiting.clear();
    };
    await this.tell('start', { models, files: new URL('teacher/', document.baseURI).href }, [models.answers, models.meanings]);
    this.ready = true;
    this.setPlace(this.page);
    if (this.doc) this.handedOver = this.giveBook();
  }

  tell(job, message = {}, transfer = [], onEvent = null) {
    const id = (this.count += 1);
    return new Promise((resolve, reject) => {
      this.waiting.set(id, { resolve, reject, onEvent });
      this.worker.postMessage({ ...message, job, id }, transfer);
    });
  }

  setBook(doc, page = 1) {
    this.doc = doc;
    this.last = null;
    this.given = new Map();
    this.patience = null;
    this.setPlace(page);
    if (this.ready) this.handedOver = this.giveBook();
  }

  setPlace(page) {
    this.page = page;
    this.worker?.postMessage({ job: 'place', page });
  }

  // Leaves the processor to the storyteller.
  rest(resting) {
    this.worker?.postMessage({ job: 'rest', resting });
  }

  // Hands over the book a few pages at a time, starting where the reader is.
  async giveBook() {
    const { doc } = this;
    try {
      await this.tell('open');
      while (doc && doc === this.doc) {
        const near = [];
        for (let step = 0; near.length < 12 && step < doc.pageCount; step += 1) {
          for (const number of step ? [this.page + step, this.page - step] : [this.page]) {
            if (number >= 1 && number <= doc.pageCount && !this.given.has(number)) near.push(number);
          }
        }
        if (!near.length) break;
        await this.give(near);
        await new Promise((resolve) => { setTimeout(resolve); });
      }
    } catch (error) {
      if (doc === this.doc) console.warn('The teacher could not read the whole book.', error);
    }
  }

  async give(numbers) {
    const { given } = this;
    const fresh = numbers.filter((number) => !given.has(number));
    const handing = this.hand(fresh);
    for (const number of fresh) given.set(number, handing);
    await Promise.all(numbers.map((number) => given.get(number)));
  }

  async hand(numbers) {
    const { doc } = this;
    const pages = [];
    for (const number of numbers) {
      const text = pageText(await doc.getUnits(number));
      if (doc !== this.doc) return;
      if (text) pages.push([number, text]);
    }
    if (pages.length) await this.tell('add', { pages });
  }

  // What kind of book it is, from pages taken from across it.
  async guess() {
    const { doc } = this;
    const steps = Math.min(12, doc.pageCount);
    const numbers = [...new Set([this.page, ...Array.from({ length: steps }, (_, i) => 1 + Math.floor(((i + 0.5) / steps) * doc.pageCount))])];
    const pages = await Promise.all(numbers.map((n) => doc.getUnits(n).catch(() => [])));
    return guessKind(pages);
  }

  // `onEvent` gets { passages } first and then { text } piece by piece.
  async ask(question, { kind, pageOnly = false, sentence = '', onEvent }) {
    const { page } = this;
    if (pageOnly) await this.give([page]);
    else await (this.patience ??= Promise.race([this.handedOver, new Promise((resolve) => { setTimeout(resolve, PATIENCE); })]));
    const follows = this.last && !pageOnly && needsMore(question);
    let answer = '';
    await this.tell('ask', {
      question: pageOnly ? question : `Question: ${question}`,
      search: pageOnly ? sentence : follows ? `${this.last.question} ${question}` : question,
      style: styleFor(kind),
      before: follows ? [{ role: 'user', content: this.last.question }, { role: 'assistant', content: this.last.answer }] : [],
      count: sentence ? 1 : 3,
      page,
      pageOnly,
    }, [], (event) => {
      if (event.text) answer += event.text;
      onEvent(event);
    });
    this.last = { question, answer };
  }

  stop() {
    this.worker?.postMessage({ job: 'stop' });
  }
}

// Poems keep their lines, and a play keeps each name with what is said.
export function pageText(units) {
  let text = '';
  let last = null;
  for (const unit of units) {
    if (last) text += last.type === 'speaker' ? ': ' : unit.blockIndex !== last.blockIndex ? '\n\n' : unit.type === 'verse' ? '\n' : ' ';
    text += unit.text;
    last = unit;
  }
  return text;
}
