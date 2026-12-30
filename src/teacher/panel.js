// The teacher's place on the screen: questions, answers and the lines of the
// book each answer came from.

import { megabytes } from '../shelf.js';
import { splitSentences } from '../text/sentences.js';
import { isKeeping } from '../storage.js';
import { isSaved, TOTAL } from './downloads.js';
import { KINDS } from './kinds.js';
import { Teacher } from './teacher.js';

const $ = (id) => document.getElementById(id);
const make = (tag, className, text = '') => Object.assign(document.createElement(tag), { className, textContent: text });

export class TeacherPanel {
  // `place` gives the page and the sentence the reader is at. `onPage` turns to
  // a page and lights a sentence on it.
  constructor({ place, onAsk, onPage, onToggle }) {
    Object.assign(this, { place, onAsk, onPage, onToggle });
    this.teacher = new Teacher();
    this.teacher.onLearning = (left) => {
      this.left = left;
      if (!this.asking) this.say(left ? 'Still reading the book. You can ask now, and answers get better as it goes.' : '');
    };
    $('kind').append(...KINDS.map(({ id, name }) => new Option(name, id)));
    $('kind').onchange = () => { this.chosen = true; };
    $('ask').onclick = () => this.show($('teacher').hidden);
    $('teacher-close').onclick = () => this.show(false);
    $('teacher-get').onclick = () => this.get();
    $('teacher').addEventListener('keydown', (event) => { if (event.key === 'Escape') this.show(false); });
    $('question-form').onsubmit = (event) => {
      event.preventDefault();
      if (this.asking) {
        this.teacher.stop();
        return;
      }
      const question = $('question').value.trim();
      if (!question) return;
      $('question').value = '';
      this.ask(question, question, { pageOnly: aboutThisPage(question) });
    };
    $('explain-page').onclick = () => this.ask(`Explain page ${this.place().page}`, 'Explain this page in simpler words.', { pageOnly: true });
    $('explain-sentence').onclick = () => {
      const { unit } = this.place();
      if (!unit) this.say('Click a sentence on the page first, then ask again.');
      else this.ask(`Explain “${unit.text}”`, `Explain what this sentence means here: “${unit.text}”`, { pageOnly: true, sentence: unit.text });
    };
  }

  async show(open) {
    $('teacher').hidden = !open;
    $('ask').setAttribute('aria-expanded', String(open));
    document.body.classList.toggle('with-teacher', open);
    this.onToggle?.();
    if (!open) {
      $('ask').focus();
      return;
    }
    if (this.teacher.ready) {
      $('question').focus();
      return;
    }
    $('teacher-about').textContent = `It works on your device, so your book and your questions stay with you. It downloads ${isKeeping() ? 'once' : 'each time you open Book Reader'} (${megabytes(TOTAL)}).`;
    if (await isSaved()) this.get();
    else $('teacher-get').focus();
  }

  async get() {
    if (this.getting) return;
    this.getting = true;
    $('teacher-get').disabled = true;
    try {
      await this.teacher.load((part) => this.say(part < 1 ? `Getting the teacher… ${Math.round(part * 100)}%. You can keep reading.` : 'Starting the teacher…'));
      $('teacher-start').hidden = true;
      $('question-form').hidden = false;
      this.say('');
      if (!$('teacher').hidden) $('question').focus();
    } catch (error) {
      console.warn(error);
      this.say('The teacher could not be started. Check your connection and that this device has 2 GB of memory free, then try again.');
    } finally {
      this.getting = false;
      $('teacher-get').disabled = false;
    }
  }

  async setBook(doc, page) {
    this.teacher.stop();
    this.teacher.setBook(doc, page);
    this.doc = doc;
    this.chosen = false;
    $('talk').querySelectorAll('.exchange').forEach((node) => node.remove());
    if (!doc) {
      $('teacher').hidden = true;
      document.body.classList.remove('with-teacher');
      $('ask').setAttribute('aria-expanded', 'false');
      return;
    }
    const kind = await this.teacher.guess().catch(() => 'other');
    if (doc === this.doc && !this.chosen) $('kind').value = kind;
  }

  setPlace(page) {
    this.teacher.setPlace(page);
  }

  rest(resting) {
    this.teacher.rest(resting);
  }

  say(message) {
    $('teacher-status').textContent = message;
    $('teacher-status').hidden = !message;
  }

  async ask(shown, question, options = {}) {
    if (this.asking || !this.doc) return;
    const { doc } = this;
    this.asking = true;
    this.onAsk();
    $('send').textContent = 'Stop';
    $('explain-page').disabled = $('explain-sentence').disabled = true;
    const exchange = make('div', 'exchange');
    const answer = make('p', 'answer waiting', this.left === undefined || this.left ? 'Reading the book…' : 'Looking in the book…');
    exchange.append(make('p', 'asked', shown), answer);
    $('talk').append(exchange);
    this.toEnd();
    let text = '';
    let passages = [];
    try {
      await this.teacher.ask(question, {
        kind: $('kind').value,
        ...options,
        onEvent: (event) => {
          if (doc !== this.doc) return;
          if (event.passages) {
            ({ passages } = event);
            if (passages.length) answer.textContent = 'Thinking…';
            if (passages.length && !options.pageOnly) exchange.append(this.quotes(passages, question));
          } else if (event.text) {
            text += event.text;
            answer.classList.remove('waiting');
            answer.textContent = text.trimStart();
          }
          this.toEnd();
        },
      });
      if (text && passages.length && goesBeyond(text, question, passages.map(([, content]) => content).join(' '))) {
        answer.after(make('p', 'doubt', 'Check this one. I can’t see all of it in the lines I read.'));
      }
      if (!text) {
        answer.textContent = options.pageOnly
          ? 'There is no text on this page to explain.'
          : `I couldn’t find that in the book${this.left ? ' yet, and I am still reading it' : ''}. Try the words the book uses, or open the page you mean and choose “Explain this page”.`;
      }
    } catch (error) {
      if (!error.stopped) {
        console.warn(error);
        answer.textContent = 'The teacher could not answer that. Try again, or ask it another way.';
      } else if (!text) answer.textContent = 'Stopped.';
    } finally {
      answer.classList.remove('waiting');
      this.asking = false;
      $('send').textContent = 'Ask';
      $('explain-page').disabled = $('explain-sentence').disabled = false;
      this.toEnd();
    }
  }

  quotes(passages, question) {
    const list = make('ul', 'quotes');
    list.setAttribute('aria-label', 'Lines from the book');
    for (const [page, content] of passages) {
      const line = closest(content, question);
      const go = make('button', '', `Page ${page}`);
      go.type = 'button';
      go.onclick = () => this.onPage(page, line);
      const item = make('li', '');
      item.append(go, make('q', '', line.length > 260 ? `${line.slice(0, 250).trimEnd()}…` : line));
      list.append(item);
    }
    return list;
  }

  toEnd() {
    $('talk').scrollTop = $('talk').scrollHeight;
  }
}

// "What does this poem mean?" is about what is on the screen, not a search.
export const aboutThisPage = (question) =>
  /\b(?:this|the) (?:page|poem|verse|stanza|scene|passage|paragraph|part|bit)\b|^(?:what(?:’|')?s|what is|what does|explain) (?:this|it|that)(?: mean| about| say)?\??$/i.test(question);

// Small models sometimes fill a gap with a guess. A short answer whose main word
// is nowhere in the passages is one sign, and a number or a name that is not
// there is another.
export function goesBeyond(answer, question, passages) {
  const known = `${question} ${passages}`.toLowerCase();
  const numbers = answer.match(/\d[\d.,]*\d|\d/g) ?? [];
  if (numbers.some((number) => !known.includes(number))) return true;
  if (/(?:do(?:es)?|did) not (?:say|mention|tell|state)/.test(answer)) return false;
  const names = [...answer.matchAll(/(?<=[\p{L},;] )\p{Lu}\p{Ll}{2,}/gu)].map(([name]) => name.toLowerCase());
  if (names.some((name) => !known.includes(name))) return true;
  const words = answer.toLowerCase().match(/\p{L}{4,}/gu) ?? [];
  return words.length <= 8 && !FILLER.test(words.at(-1)) && !known.includes(words.at(-1)?.slice(0, 5));
}
const FILLER = /^(?:that|this|them|they|there|here|book|page|well|more)$/;

// The sentence in a passage that has most to do with the question.
export function closest(passage, question) {
  const words = (text) => new Set((text.toLowerCase().match(/\p{L}{4,}/gu) ?? []).map((word) => word.slice(0, 6)));
  const wanted = words(question);
  let best = { score: -1, text: passage };
  for (const { text } of splitSentences(passage)) {
    const found = words(text);
    const score = [...wanted].filter((word) => found.has(word)).length + Math.min(found.size, 8) / 100;
    if (score > best.score) best = { score, text };
  }
  return best.text;
}
